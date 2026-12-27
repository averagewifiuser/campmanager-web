import { AxiosError } from "axios"
import { describe, expect, it, vi } from "vitest"
import { DROPPED, Refusal, server } from "@/test/server"
import { api, camperSession, errorCode, errorStatus, errorText, publicApi, staffTokens, whenSignedOut } from "./api"

const problem = (promise: Promise<unknown>) => promise.then(() => { throw new Error("It should have been refused") }, (error: unknown) => error)

describe("requests", () => {
  it("wraps what it sends and unwraps what comes back", async () => {
    for (const verb of ["POST", "PUT", "PATCH"]) server.on(`${verb} /x`, { id: 1 })
    expect([await api.post("/x", { a: 1 }), await api.put("/x", { b: 2 }), await api.patch("/x")]).toEqual([{ id: 1 }, { id: 1 }, { id: 1 }])
    expect(server.asked.map((one) => one.body)).toEqual([{ a: 1 }, { b: 2 }, {}])
    server.on("GET /x", [1])
    server.on("DELETE /x", null)
    expect([await api.get("/x", { q: "a" }), await api.remove("/x", { reason: "r" })]).toEqual([[1], null])
    expect(server.asked.slice(-2).map((one) => one.params)).toEqual([{ q: "a" }, { reason: "r" }])
  })
  it("keeps the staff sign-in and the camper's session apart", async () => {
    staffTokens.save("staff")
    camperSession.save({ id: "p1", token: "camper" })
    server.on("GET /x", null)
    await api.get("/x")
    await publicApi.get("/x")
    camperSession.clear()
    await publicApi.get("/x")
    expect(server.asked.map((one) => one.token)).toEqual(["staff", "camper", undefined])
    expect(camperSession.read()).toBeNull()
  })
})

describe("when the staff token runs out", () => {
  const expired = (asked: { token?: string }) => (asked.token === "new" ? "fine" : new Refusal(401))
  it("gets one new token for several requests and tries them again", async () => {
    staffTokens.save("old", "refresh")
    server.on("GET /a", expired)
    server.on("GET /b", expired)
    server.on("POST /auth/refresh", { access_token: "new" })
    expect(await Promise.all([api.get("/a"), api.get("/b")])).toEqual(["fine", "fine"])
    expect(server.count("POST /auth/refresh")).toBe(1)
    expect([staffTokens.access(), staffTokens.refresh()]).toEqual(["new", "refresh"])
  })
  it("signs out when the refresh is refused", async () => {
    const signedOut = vi.fn()
    whenSignedOut(signedOut)
    staffTokens.save("old", "refresh")
    server.on("GET /a", expired)
    server.on("POST /auth/refresh", new Refusal(401))
    expect(errorStatus(await problem(api.get("/a")))).toBe(401)
    expect([signedOut.mock.calls.length, staffTokens.access()]).toEqual([1, null])
  })
  it("does not sign anyone out because the connection dropped", async () => {
    const signedOut = vi.fn()
    whenSignedOut(signedOut)
    staffTokens.save("old", "refresh")
    server.on("GET /a", expired)
    server.on("POST /auth/refresh", DROPPED)
    await problem(api.get("/a"))
    expect([signedOut.mock.calls.length, staffTokens.access()]).toEqual([0, "old"])
  })
  it("does not go round for ever when the new token is refused too", async () => {
    staffTokens.save("old", "refresh")
    server.on("GET /a", new Refusal(401))
    server.on("POST /auth/refresh", { access_token: "new" })
    expect(errorStatus(await problem(api.get("/a")))).toBe(401)
    expect(server.count("GET /a")).toBe(2)
  })
})

describe("what people are told", () => {
  const told = async (refusal: unknown) => {
    server.on("GET /x", refusal)
    return errorText(await problem(api.get("/x")))
  }
  it("uses the server's own words", async () => {
    expect(await told(new Refusal(409, "The camp is full"))).toBe("The camp is full")
  })
  it("names the field that is wrong, however deep it is", async () => {
    expect(await told(new Refusal(422, "Invalid", "V", { json: { data: { people: { 0: { phone_number: ["Enter a full number"] } } } } }))).toBe("Phone number: Enter a full number")
    expect(await told(new Refusal(422, "Invalid", "V", { _schema: ["Pick one"] }))).toBe("Pick one")
    expect(await told(new Refusal(422, "Invalid", "V", {}))).toBe("Invalid")
  })
  it("says when the server cannot be reached", async () => {
    expect(await told(DROPPED)).toMatch("Check your connection")
  })
  it("never shows a blank or technical message", () => {
    expect([errorText(new AxiosError("x", "y", undefined, null, { data: "<html>", status: 502 } as never)), errorText("?"), errorText(new Error("Line 2 is wrong"))])
      .toEqual(["Something went wrong. Try again.", "Something went wrong. Try again.", "Line 2 is wrong"])
  })
  it("gives the code and status of a refusal, and nothing for other errors", async () => {
    server.on("GET /x", new Refusal(409, "Full", "CAMP_FULL"))
    const error = await problem(api.get("/x"))
    expect([errorCode(error), errorStatus(error), errorCode(new Error()), errorStatus(null)]).toEqual(["CAMP_FULL", 409, undefined, undefined])
  })
})
