import { expect, it, vi } from "vitest"
import { act, renderHook } from "@testing-library/react"
import { camper, churches, signUpForm } from "@/test/data"
import { pageOf, server } from "@/test/server"
import { allCampers, answerText, places, sexAndAge, sheetRow } from "./campers"
import { copyText, readAsDataUrl, readSheet, saveSheet } from "./files"
import { useToasts } from "./toast"

const book = vi.hoisted(() => ({ writeFile: vi.fn() }))
vi.mock("xlsx", async (load) => ({ ...(await load<typeof import("xlsx")>()), writeFile: book.writeFile }))

it("reads a CSV without turning 007 into 7, and tidies the headings", async () => {
  const file = new File(["Hostel , Room_Number\nA,007\n B ,12\n"], "Rooms.CSV")
  expect(await readSheet(file)).toEqual([{ hostel: "A", "room number": "007" }, { hostel: "B", "room number": "12" }])
})

it("reads an Excel file", async () => {
  const { utils, write } = await import("xlsx")
  const made = utils.book_new()
  utils.book_append_sheet(made, utils.json_to_sheet([{ Name: "Bethel", Area: 4 }]), "S")
  const file = new File([write(made, { type: "array" })], "churches.xlsx")
  expect(await readSheet(file)).toEqual([{ name: "Bethel", area: "4" }])
})

it("saves rows under the name it is given", async () => {
  await saveSheet("Campers", [{ Code: "ABC123" }])
  const [made, name] = book.writeFile.mock.calls[0]
  expect([made.Sheets.Sheet1.A2.v, name]).toEqual(["ABC123", "Campers.xlsx"])
})

it("reads a picture as text the server takes", async () => {
  expect(await readAsDataUrl(new File(["x"], "logo.png", { type: "image/png" }))).toBe("data:image/png;base64,eA==")
})

it("copies, or shows the text when the browser refuses", async () => {
  const { result } = renderHook(() => useToasts())
  const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("no"))
  vi.stubGlobal("navigator", { clipboard: { writeText } })
  await act(() => copyText("link"))
  expect(result.current).toMatchObject([{ text: "Copied" }])
  await act(() => copyText("link"))
  expect(result.current).toMatchObject([{ text: "link", isError: true }])
  vi.unstubAllGlobals()
})

it("collects campers from every page", async () => {
  server.on("GET /camps/c1/registrations", ({ params }: { params: Record<string, unknown> }) => pageOf([camper({ id: `p${params.page}` })], 3))
  expect((await allCampers("/camps/c1", { sex: "male" })).map((one) => one.id)).toEqual(["p1", "p2", "p3"])
  expect(server.asked[2].params).toEqual({ sex: "male", page: 3, per_page: 200 })
})

it("stops when campers are removed while it reads", async () => {
  server.on("GET /camps/c1/registrations", ({ params }: { params: Record<string, unknown> }) => pageOf(params.page === 1 ? [camper()] : [], 5))
  expect(await allCampers("/camps/c1", {})).toHaveLength(1)
})

it("puts a camper on one row with a column for each question", () => {
  const row = sheetRow(camper({ outstanding_balance: -20, custom_field_responses: { q1: "M", q2: ["Music", "Media"] } }), churches, signUpForm.questions)
  expect(row).toMatchObject({ Code: "ABC123", Name: "Ama Mensah", District: "Tema", "Owes (GHS)": 0, Arrived: "No", "T-shirt size": "M", Workshops: "Music, Media" })
})

it("writes any kind of answer, places and details in words", () => {
  expect([null, undefined, true, false, 3, ["a", "b"], "x"].map((one) => answerText(one))).toEqual(["", "", "Yes", "No", "3", "a, b", "x"])
  expect([places(0), places(-2), places(1), sexAndAge({ sex: "female", age: 16 })]).toEqual(["No places left", "No places left", "1 place left", "Female, 16"])
})
