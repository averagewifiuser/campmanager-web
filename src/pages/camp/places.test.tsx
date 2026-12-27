/** Rooms, meals and the program. */
import { screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import type { ProgramSession } from "@/lib/types"
import { dialog, open, press, rowOf } from "@/test/app"
import { CAMP, camp, camper, manager, rice, room, volunteer } from "@/test/data"
import { Refusal, pageOf, server } from "@/test/server"

beforeEach(() => server.on(`GET ${CAMP}`, camp))

describe("rooms", () => {
  beforeEach(() => {
    server.on(`GET ${CAMP}/rooms`, [room(), room({ id: "r2", room_number: "2", is_damaged: true, current_occupancy: 0 }), room({ id: "r3", room_number: "3", room_gender: "male", is_full: true, current_occupancy: 4 })])
    server.on(`GET ${CAMP}/room-allocations`, [{ id: "a1", room_id: "r1", registration_id: "p1", is_active: true, registration: { surname: "Ama", last_name: "Mensah", camper_code: "ABC123", sex: "female" } }])
  })
  it("counts only beds people can use", async () => {
    open(`${CAMP}/rooms`, manager)
    expect((await screen.findByText("beds")).parentElement).toHaveTextContent("8")
    expect((await rowOf("Hostel A, Room 2")).getByText("Out of use")).toBeVisible()
    expect((await rowOf("Hostel A, Room 1")).getByText("1 free")).toBeVisible()
  })
  it("shows who is in a room and frees a bed", async () => {
    server.on("DELETE /camps/room-allocations/a1", null)
    const { user } = open(`${CAMP}/rooms`, manager)
    await press(user, "Open Hostel A, Room 1")
    await press(user, "Take Ama Mensah out of this room")
    expect(await screen.findByText("The bed is free again")).toBeVisible()
  })
  it("edits a room, and says why one with people cannot be deleted", async () => {
    server.on("PUT /camps/rooms/r1", null)
    server.on("DELETE /camps/rooms/r1", new Refusal(409, "3 campers are in this room"))
    const { user } = open(`${CAMP}/rooms`, manager)
    await press(user, "Open Hostel A, Room 1")
    await press(user, "Edit room")
    await press(user, "Delete")
    await press(user, "Delete room")
    expect(await screen.findByText("3 campers are in this room")).toBeVisible()
    await press(user, "Go back")
    await user.click(await screen.findByLabelText(/Out of use/))
    await press(user, "Save room")
    await waitFor(() => expect(server.sent("PUT /camps/rooms/r1")).toEqual([{ hostel_name: "Hostel A", block: "", room_number: "1", room_gender: "female", room_capacity: 4, extra_beds: 0, is_damaged: true, is_special_room: false, misc_info: "" }]))
  })
  it("shows many rooms before it adds them", async () => {
    server.on(`POST ${CAMP}/rooms/batch`, ({ body }: { body: unknown }) => {
      const { rooms } = body as { rooms: object[] }
      return { new: rooms.slice(1), repeated: rooms.slice(0, 1), beds: 8 }
    })
    const { user } = open(`${CAMP}/rooms`, manager)
    await press(user, "Add many")
    const box = await dialog()
    for (const [label, text] of [["Hostel", "Hostel B"], ["First room", "3"], ["Last room", "1"]]) await user.type(box.getByLabelText(label), text)
    await user.click(box.getByRole("button", { name: "See the rooms first" }))
    expect(await box.findByRole("alert")).toHaveTextContent("must come after")
    await user.clear(box.getByLabelText("First room"))
    await user.type(box.getByLabelText("First room"), "1")
    await user.clear(box.getByLabelText("Last room"))
    await user.type(box.getByLabelText("Last room"), "3")
    await user.click(box.getByRole("button", { name: "See the rooms first" }))
    expect(await box.findByText("2 new rooms with 8 beds")).toBeVisible()
    expect(box.getByText("1 room already on your list will be skipped")).toBeVisible()
    await user.click(box.getByRole("button", { name: "Add 2 rooms" }))
    expect(await screen.findByText("2 rooms added")).toBeVisible()
    expect(server.sent(`POST ${CAMP}/rooms/batch`).map((one) => (one as { preview: boolean }).preview)).toEqual([true, false])
  })
  it("reads rooms from a spreadsheet and names a wrong line", async () => {
    const { user } = open(`${CAMP}/rooms`, manager)
    await press(user, "Add many")
    await user.upload((await dialog()).getByLabelText("Choose a room list"), new File(["hostel,block,room,for,beds\nA,,1,Women,x"], "rooms.csv", { type: "text/csv" }))
    expect(await screen.findByText(/Line 2 needs a number of beds/)).toBeVisible()
  })
  it("puts campers in a room, never more than fit, and never checks them in", async () => {
    server.on(`GET ${CAMP}/registrations`, pageOf([camper(), camper({ id: "p2", surname: "Esi" })]))
    server.on(`POST ${CAMP}/room-allocations`, null)
    const { user } = open(`${CAMP}/rooms/assign?camper=p1`, manager)
    expect(await screen.findByLabelText(/Ama Mensah/)).toBeChecked()
    expect(screen.queryByRole("button", { name: /Room 3/ })).toBeNull()
    await press(user, /Hostel A, Room 1/)
    await user.click(screen.getByLabelText(/Esi Mensah/))
    expect(screen.getByText("Only 1 bed is free there.")).toBeVisible()
    expect(screen.getByRole("button", { name: /Put 2 campers/ })).toBeDisabled()
    await user.click(screen.getByLabelText(/Esi Mensah/))
    await press(user, "Put 1 camper in Hostel A, Room 1")
    expect(await screen.findByText("1 camper now in Hostel A, Room 1")).toBeVisible()
    expect(server.sent(`POST ${CAMP}/room-allocations`)).toEqual([{ room_id: "r1", registration_ids: ["p1"] }])
    expect(server.asked.some((one) => one.path.includes("checkin"))).toBe(false)
  })
  it("starts again when changing from women to men", async () => {
    server.on(`GET ${CAMP}/registrations`, pageOf([camper()]))
    const { user } = open(`${CAMP}/rooms/assign?camper=p1`, manager)
    await press(user, /Hostel A, Room 1/)
    await press(user, "Men")
    expect(await screen.findByText("No room has space")).toBeVisible()
    expect(screen.getByRole("button", { name: "Choose campers and a room" })).toBeDisabled()
  })
})

describe("meals", () => {
  beforeEach(() => server.on(`GET ${CAMP}/meals`, [rice, { ...rice, id: "m2", name: "Kenkey", date: "2026-12-28", served: 0, left: 0 }]))
  it("shows one day at a time", async () => {
    const { user } = open(`${CAMP}/meals`, manager)
    await press(user, "Mon 28 Dec")
    expect(await screen.findByText("Kenkey")).toBeVisible()
    expect(screen.getByText("None left")).toBeVisible()
    await press(user, "Tue 29 Dec")
    expect(screen.getByText("No meals on this day yet")).toBeVisible()
  })
  it("deletes a meal only before anyone is served", async () => {
    server.on("DELETE /camps/foods/m2", null)
    server.on("PUT /camps/foods/m1", null)
    const { user } = open(`${CAMP}/meals`, manager)
    await press(user, "Sun 27 Dec")
    await press(user, "Edit Jollof rice")
    const box = await dialog()
    expect(box.queryByRole("button", { name: "Delete" })).toBeNull()
    await user.clear(box.getByLabelText("Plates prepared"))
    await user.type(box.getByLabelText("Plates prepared"), "90")
    await user.click(box.getByRole("button", { name: "Save meal" }))
    await waitFor(() => expect(server.sent("PUT /camps/foods/m1")).toEqual([{ name: "Jollof rice", category: "lunch", vendor: "Auntie Akos", date: "2026-12-27T00:00:00", quantity: 90 }]))
    await press(user, "Mon 28 Dec")
    await press(user, "Edit Kenkey")
    await press(user, "Delete")
    expect(await screen.findByText("Meal deleted")).toBeVisible()
  })
  it("lets servers serve but not change meals", async () => {
    open(`${CAMP}/meals`, volunteer("food_allocations"))
    expect((await screen.findAllByRole("link", { name: "Serve" })).length).toBeGreaterThan(0)
    expect(screen.queryByRole("button", { name: /Edit|Add meal/ })).toBeNull()
  })
  it.each([
    ["served", "Serve", "Ama Mensah, code ABC123"], ["already_served", "Already served", "Ama Mensah, code ABC123"],
    ["none_left", "No plates left", "Ama Mensah, code ABC123"], ["unknown", "Not found", "No camper here has that code"],
  ])("answers %s in big words and is ready for the next person", async (result, title, detail) => {
    server.on(`GET ${CAMP}/meals/m1/served`, [])
    server.on(`POST ${CAMP}/meals/serve`, { result, camper: result === "unknown" ? null : camper(), served: 21, left: 49 })
    const { user } = open(`${CAMP}/meals/m1/serve`, manager)
    const box = await screen.findByLabelText("Camper code")
    await user.type(box, "abc123{Enter}")
    expect(await screen.findByText(detail)).toBeVisible()
    expect(screen.getAllByText(title)[0]).toBeVisible()
    expect(box).toHaveValue("")
    expect(server.sent(`POST ${CAMP}/meals/serve`)).toEqual([{ food_id: "m1", text: "abc123" }])
  })
  it("takes back a plate", async () => {
    server.on(`GET ${CAMP}/meals/m1/served`, [{ id: "pl1", camper_name: "Ama Mensah", camper_code: "ABC123", served_at: "2026-12-27T12:30:00" }])
    server.on("DELETE /camps/food-allocations/pl1", null)
    const { user } = open(`${CAMP}/meals/m1/serve`, manager)
    await press(user, "Undo Ama Mensah")
    expect(await screen.findByText("That plate no longer counts")).toBeVisible()
  })
})

describe("the program", () => {
  const session: ProgramSession = { id: "s1", title: "Night prayer", kind: "service", venue: null, audience: null, notes: null, starts_at: "2026-12-27T22:00:00", ends_at: "2026-12-28T00:30:00" }
  it("adds, edits and deletes sessions", async () => {
    server.on(`GET ${CAMP}/program`, [session])
    server.on(`PUT ${CAMP}/program/s1`, null)
    server.on(`POST ${CAMP}/program`, null)
    server.on(`DELETE ${CAMP}/program/s1`, null)
    const { user } = open(`${CAMP}/program`, manager)
    expect(await screen.findByText("22:00 to 00:30 next day")).toBeVisible()
    await press(user, "Edit Night prayer")
    await user.type(await screen.findByLabelText("Where (optional)"), "Chapel")
    await press(user, "Save session")
    await waitFor(() => expect(server.sent(`PUT ${CAMP}/program/s1`)).toEqual([{ title: "Night prayer", kind: "service", venue: "Chapel", audience: null, notes: null, starts_at: "2026-12-27T22:00:00", ends_at: "2026-12-28T00:30:00" }]))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await press(user, "Add session")
    await press(user, "Add session")
    expect((await screen.findAllByText("Fill this in")).length).toBe(3)
    await user.keyboard("{Escape}")
    await press(user, "Edit Night prayer")
    await press(user, "Delete")
    expect(await screen.findByText("Session deleted")).toBeVisible()
  })
  it("only shows it to volunteers", async () => {
    server.on(`GET ${CAMP}/program`, [])
    open(`${CAMP}/program`, volunteer("check_in"))
    expect(await screen.findByText("A manager has not added any sessions yet.")).toBeVisible()
    expect(screen.queryByRole("button", { name: "Add session" })).toBeNull()
  })
})
