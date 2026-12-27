/** Overview, people, the desk, groups, the waitlist and one camper. */
import { screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { CamperDetail, WaitlistEntry } from "@/lib/types"
import { at, dialog, open, press } from "@/test/app"
import { CAMP, camp, camper, categories, churches, manager, overview, payment, rice, signUpForm, volunteer } from "@/test/data"
import { Refusal, pageOf, server } from "@/test/server"

const sheet = vi.hoisted(() => ({ saveSheet: vi.fn() }))
vi.mock("@/lib/files", async (load) => ({ ...(await load<object>()), saveSheet: sheet.saveSheet }))
const cards = vi.hoisted(() => ({ saveCardsPdf: vi.fn(), emailCard: vi.fn() }))
vi.mock("@/lib/cards", async (load) => ({ ...(await load<object>()), ...cards }))

const CAMPER = "/camps/registrations/p1"

beforeEach(() => {
  sheet.saveSheet.mockReset().mockResolvedValue(undefined)
  cards.saveCardsPdf.mockReset().mockResolvedValue(undefined)
  cards.emailCard.mockReset().mockResolvedValue(undefined)
  server.on(`GET ${CAMP}`, camp)
  server.on(`GET ${CAMP}/overview`, overview)
  server.on(`GET ${CAMP}/registrations`, pageOf([camper()], 60))
  server.on(`GET ${CAMP}/churches`, churches)
  server.on(`GET ${CAMP}/categories`, categories)
  server.on(`GET ${CAMP}/custom-fields`, signUpForm.questions)
})

describe("the overview", () => {
  it("shows the numbers and what needs doing, with a way to each", async () => {
    server.on(`GET ${CAMP}/overview`, { ...overview, meals: [rice], sessions: [{ id: "s", title: "Bible study", kind: "teaching", venue: "Hall", audience: null, notes: null, starts_at: "2026-12-27T09:00:00", ends_at: "2026-12-27T10:00:00" }] })
    open(CAMP, manager)
    expect(await screen.findByText("GHS 12,000")).toBeVisible()
    expect(screen.getByText("free of 80 beds").parentElement).toHaveTextContent("20")
    for (const text of ["25 campers still owe money", "2 waiting for approval", "5 campers without a room", "3 on the waitlist", "Bible study", "20 served, 50 left"]) expect(screen.getByText(text)).toBeVisible()
    expect(screen.getByRole("link", { name: "See list" })).toHaveAttribute("href", `${CAMP}/people?payment=owing`)
  })
  it("shows a volunteer only what their job covers, and no money", async () => {
    server.on(`GET ${CAMP}/overview`, { ...overview, money: null })
    open(CAMP, volunteer("room_allocations"))
    expect(await screen.findByText("5 campers without a room")).toBeVisible()
    for (const text of ["2 waiting for approval", "Newest registrations", "collected", "Quick actions", "Share registration link"]) expect(screen.queryByText(text)).toBeNull()
  })
  it("shares the general form and every link that is on", async () => {
    server.on(`GET ${CAMP}/registration-links`, [{ id: "l1", name: "Workers", link_token: "tok", is_active: true, usage_count: 3 }, { id: "l2", name: "Old", link_token: "old", is_active: false, usage_count: 0 }])
    const { user } = open(CAMP, manager)
    await press(user, "Share registration link")
    const box = await dialog()
    await user.click(await box.findByRole("button", { name: "Copy Workers" }))
    expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/register/tok`)
    expect(box.queryByText("Old")).toBeNull()
  })
})

describe("the list of people", () => {
  const asked = () => server.last(`GET ${CAMP}/registrations`)?.params
  it("filters from the address, and goes back to page 1 when a filter changes", async () => {
    const { user } = open(`${CAMP}/people?payment=owing&page=2`, manager)
    await screen.findByText("Ama Mensah")
    expect(asked()).toEqual({ payment: "owing", page: "2", per_page: 25 })
    await user.selectOptions(screen.getByLabelText("Church"), await screen.findByRole("option", { name: "Bethel" }))
    await waitFor(() => expect(asked()).toEqual({ payment: "owing", church_id: "ch1", page: "1", per_page: 25 }))
    await user.type(screen.getByLabelText("Search"), "ama")
    await waitFor(() => expect(at()).toContain("q=ama"))
    await press(user, /Next/)
    await waitFor(() => expect(asked()).toMatchObject({ q: "ama", page: "2" }))
  })
  it("exports everyone the filters match, not only this page", async () => {
    server.on(`GET ${CAMP}/registrations`, ({ params }: { params: Record<string, unknown> }) => pageOf([camper({ id: `p${params.page}` })], params.per_page === 200 ? 2 : 60))
    const { user } = open(`${CAMP}/people?sex=female`, manager)
    await screen.findByText("Ama Mensah")
    await press(user, "Export")
    await waitFor(() => expect(sheet.saveSheet).toHaveBeenCalled())
    const [name, rows] = sheet.saveSheet.mock.calls[0]
    expect([name, rows.length, rows[0]["T-shirt size"]]).toEqual(["Sample Camp registrations", 2, "M"])
  })
  it("keeps people ticked across pages and filters until they are cleared", async () => {
    server.on(`GET ${CAMP}/registrations`, ({ params }: { params: Record<string, unknown> }) => pageOf([camper({ id: `p${params.page}`, surname: `Ama${params.page}` })], 60, Number(params.page)))
    const { user } = open(`${CAMP}/people`, manager)
    await user.click(await screen.findByLabelText("Choose Ama1 Mensah"))
    await user.selectOptions(screen.getByLabelText("Page"), "3")
    await user.click(await screen.findByLabelText("Choose Ama3 Mensah"))
    const bar = within(screen.getByRole("region", { name: "Chosen campers" }))
    expect(bar.getByText("2 chosen")).toBeVisible()
    await user.selectOptions(screen.getByLabelText("Payment"), "owing")
    expect(bar.getByText("2 chosen")).toBeVisible()
    await user.click(bar.getByRole("button", { name: "Print cards" }))
    await user.click((await dialog()).getByRole("button", { name: "Print cards (PDF)" }))
    await waitFor(() => expect(cards.saveCardsPdf.mock.calls[0]?.[1].map((one: CamperDetail) => one.id)).toEqual(["p1", "p3"]))
    await press(user, "Close")
    await user.click(bar.getByRole("button", { name: "Clear" }))
    expect(screen.queryByRole("region", { name: "Chosen campers" })).toBeNull()
  })
  it("says how many filters are on, clears them, and shows more at a time", async () => {
    const { user } = open(`${CAMP}/people?payment=owing&has_room=false&q=ama`, manager)
    expect(await screen.findByRole("button", { name: "Filters (2)" })).toBeVisible()
    await press(user, "Clear filters")
    await waitFor(() => expect(asked()).toEqual({ q: "ama", page: "1", per_page: 25 }))
    await user.selectOptions(screen.getByLabelText("How many to show"), "100")
    await user.selectOptions(screen.getByLabelText("Order"), "By church")
    await waitFor(() => expect(asked()).toEqual({ q: "ama", page: "1", per_page: "100", sort: "church" }))
  })
  it("prints cards a church at a time, and says who an email did not reach", async () => {
    server.on(`GET ${CAMP}/registrations`, pageOf([camper({ email: "a@example.com" }), camper({ id: "p2", surname: "Kofi", email: "k@example.com" }), camper({ id: "p3" })]))
    cards.emailCard.mockImplementation((_, one: CamperDetail) => (one.id === "p2" ? Promise.reject(new Error()) : Promise.resolve()))
    const { user } = open(`${CAMP}/people`, manager)
    await screen.findAllByText("Ama Mensah")
    await press(user, "Cards")
    const box = await dialog()
    await user.click(box.getByRole("button", { name: "Print cards (PDF)" }))
    await waitFor(() => expect(cards.saveCardsPdf.mock.calls[0]?.[1]).toHaveLength(3))
    expect(server.asked.some((one) => one.params.sort === "church" && one.params.per_page === 200)).toBe(true)
    await user.click(await box.findByRole("button", { name: /Email cards/ }))
    expect(await box.findByText("1 card sent. Could not send to Kofi Mensah.")).toBeVisible()
  })
})

describe("the check-in desk", () => {
  const BOX = "Code, name or phone"
  const DESK = `GET ${CAMP}/desk`
  const desk = async (found: object[], who = manager) => {
    server.on(DESK, pageOf(found))
    const view = open(`${CAMP}/people/desk`, who)
    await view.user.type(await screen.findByLabelText(BOX), "ABC123{Enter}")
    return view.user
  }
  it("checks someone in, empties the box for the next person, and can undo it", async () => {
    server.on(`PATCH ${CAMPER}/checkin`, null)
    const user = await desk([camper()])
    await press(user, "Check in")
    expect(await screen.findByText("Ama Mensah is checked in")).toBeVisible()
    expect(screen.getByLabelText(BOX)).toHaveValue("")
    expect(screen.getByLabelText(BOX)).toHaveFocus()
    expect(screen.getByRole("heading", { name: "Just checked in" })).toBeVisible()
    await press(user, "Undo Ama Mensah")
    await waitFor(() => expect(server.sent(`PATCH ${CAMPER}/checkin`)).toEqual([{ has_checked_in: true }, { has_checked_in: false }]))
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Just checked in" })).toBeNull())
  })
  it("shows when someone already arrived", async () => {
    await desk([camper({ has_checked_in: true, checked_in_at: "2026-12-27T14:05:00" })])
    expect(await screen.findByText("Arrived at 14:05")).toBeVisible()
  })
  it("finds people while typing, says how many there really are, and reaches the rest", async () => {
    server.on(`PATCH /camps/registrations/p2/checkin`, null)
    const { user } = open(`${CAMP}/people/desk`, manager)
    server.on(DESK, pageOf([camper(), camper({ id: "p2", surname: "Kofi", camper_code: "KOF222" }), camper({ id: "p3", surname: "Esi", has_checked_in: true })], 39, 1, 10))
    await user.type(await screen.findByLabelText(BOX), "mensah")
    expect(await screen.findByText("39 people match")).toBeVisible()
    expect(server.count(DESK)).toBe(1)
    expect(screen.getByText("KOF222, Female, 16, Bethel")).toBeVisible()
    // One wrong tap in a long list must not undo an arrival
    expect(screen.getByText("Arrived", { selector: ".badge" })).toBeVisible()
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull()
    await press(user, "Next")
    await waitFor(() => expect(server.last(DESK)?.params).toEqual({ q: "mensah", page: 2, per_page: 10 }))
    await user.selectOptions(screen.getByLabelText("Church"), "Bethel")
    await waitFor(() => expect(server.last(DESK)?.params).toEqual({ q: "mensah", page: 1, per_page: 10, church_id: "ch1" }))
    await press(user, "Check in Kofi Mensah")
    expect(await screen.findByText("Kofi Mensah is checked in")).toBeVisible()
    expect(screen.queryByText("39 people match")).toBeNull()
  })
  it("never offers the last person's button while the next one is being looked up", async () => {
    const user = await desk([camper()])
    expect(await screen.findByRole("button", { name: "Check in" })).toBeVisible()
    server.on(DESK, () => new Promise(() => {}))
    await user.clear(screen.getByLabelText(BOX))
    await user.type(screen.getByLabelText(BOX), "XYZ999{Enter}")
    expect(screen.queryByRole("button", { name: "Check in" })).toBeNull()
    expect(screen.queryByRole("heading", { name: "Ama Mensah" })).toBeNull()
  })
  it("holds back someone who owes money when the camp says so", async () => {
    server.on(`GET ${CAMP}`, { ...camp, allow_unpaid_checkin: false })
    await desk([camper()])
    expect(await screen.findByText("This camp checks in paid campers only.")).toBeVisible()
    expect(screen.getByRole("button", { name: "Check in" })).toBeDisabled()
  })
  it.each([["pending" as const, "Waiting for approval"], ["cancelled" as const, "Cancelled"]])("does not check in someone %s", async (status, text) => {
    await desk([camper({ status })])
    expect(await screen.findByText(text)).toBeVisible()
    expect(screen.queryByRole("button", { name: "Check in" })).toBeNull()
  })
  it("offers to add a camper only to those who can", async () => {
    await desk([], volunteer("check_in"))
    expect(await screen.findByText("No camper found")).toBeVisible()
    expect(screen.queryByRole("link", { name: "Add a camper" })).toBeNull()
  })
})

describe("a whole church arriving", () => {
  const TOGETHER = `POST ${CAMP}/registrations/check-in`
  const bethel = { id: "ch1", name: "Bethel", registered: 40, arrived: 12, without_room: 3, owing: 5 }
  beforeEach(() => server.on(`GET ${CAMP}/churches/progress`, [bethel, { ...bethel, id: "ch2", name: "Zion", arrived: 40, without_room: 0, owing: 0 }]))

  it("shows the gate how far along each church is", async () => {
    const { user } = open(`${CAMP}/people/churches`, volunteer("check_in"))
    for (const text of ["12 of 40", "28 to come", "3 no room", "5 owe", "All here"]) expect(await screen.findByText(text)).toBeVisible()
    await user.type(screen.getByLabelText("Search"), "beth")
    expect(screen.queryByText("Zion")).toBeNull()
    expect(screen.getByRole("link", { name: "Open Bethel" })).toHaveAttribute("href", `${CAMP}/people/churches/ch1`)
  })
  it("checks in everyone across pages with one button, and names who was held back", async () => {
    const everyone = Array.from({ length: 60 }, (_, at) => camper({ id: `p${at}`, surname: `Ama${at}` }))
    server.on(`GET ${CAMP}/registrations`, ({ params }: { params: Record<string, unknown> }) => (params.per_page === 200 ? pageOf(everyone) : pageOf(everyone.slice(0, 50), 60, 1, 50)))
    server.on(TOGETHER, { changed: ["p0", "p1"], skipped: [{ id: "p3", name: "Ama3 Mensah", reason: "still owes GHS 300.00" }] })
    const { user } = open(`${CAMP}/people/churches/ch1`, volunteer("check_in"))
    await press(user, "Choose all 60")
    await user.click(await screen.findByLabelText(/Ama7 Mensah/))
    await press(user, "Check in 59")
    const box = await dialog()
    expect(box.getByText("still owes GHS 300.00")).toBeVisible()
    const sent = server.sent(TOGETHER)[0] as { registration_ids: string[]; has_checked_in: boolean }
    expect([sent.registration_ids.length, sent.registration_ids.includes("p7"), sent.has_checked_in]).toEqual([59, false, true])
    expect(server.last(`GET ${CAMP}/registrations`)?.params).toMatchObject({ church_id: "ch1", checked_in: false })
    await user.click(box.getByRole("button", { name: "Close" }))
    expect(screen.queryByRole("region", { name: "Chosen campers" })).toBeNull()
    // Undo covers only the people this press changed, not everyone who was ticked
    await press(user, "Undo")
    await waitFor(() => expect(server.last(TOGETHER)?.body).toEqual({ registration_ids: ["p0", "p1"], has_checked_in: false }))
  })
  it("can undo a church checked in by mistake", async () => {
    server.on(TOGETHER, { changed: ["p1"], skipped: [] })
    const { user } = open(`${CAMP}/people/churches/ch1`, manager)
    await press(user, "Arrived")
    await user.click(await screen.findByLabelText(/Ama Mensah/))
    await press(user, "Undo arrival")
    expect(await screen.findByText("1 camper no longer checked in")).toBeVisible()
    expect(server.sent(TOGETHER)).toEqual([{ registration_ids: ["p1"], has_checked_in: false }])
  })
})

describe("one camper", () => {
  beforeEach(() => {
    server.on(`GET ${CAMPER}`, camper())
    server.on(`GET ${CAMP}/payments`, [payment(), payment({ id: "x", registrations: [{ id: "p9", camper_name: "Someone" }], amount: 5 })])
    server.on(`GET ${CAMP}/history`, [])
  })
  it("shows their answers, payments and changes, and nobody else's", async () => {
    server.on(`GET ${CAMP}/history`, [
      ...Array.from({ length: 6 }, (_, at) => ({ id: String(at), subject_id: "p1", action: "camper.category", reason: null, before: { fee: at }, after: { fee: 300 }, by: null, at: "2026-12-05T09:00:00" })),
      { id: "z", subject_id: "p9", action: "camper.cancel", reason: null, before: null, after: null, by: "Efua", at: "2026-12-05T09:00:00" },
    ])
    const { user } = open(`${CAMP}/people/p1`, manager)
    expect(await screen.findByText("T-shirt size")).toBeVisible()
    expect(await screen.findByText("GHS 300, Mobile money")).toBeVisible()
    expect(screen.queryByText("GHS 5, Mobile money")).toBeNull()
    expect(await screen.findAllByText("Category changed")).toHaveLength(5)
    await press(user, "See all changes")
    expect(screen.getAllByText("Category changed")).toHaveLength(6)
    expect(screen.queryByText("Registration cancelled")).toBeNull()
  })
  it("voids a payment only with a reason", async () => {
    server.on("POST /camps/payments/pay1/void", null)
    const { user } = open(`${CAMP}/people/p1`, manager)
    await press(user, /Void GHS 300/)
    const box = await dialog()
    expect(box.getByRole("button", { name: "Void payment" })).toBeDisabled()
    await user.type(box.getByLabelText(/Why/), "Typed twice")
    await user.click(box.getByRole("button", { name: "Void payment" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(server.sent("POST /camps/payments/pay1/void")).toEqual([{ reason: "Typed twice" }])
  })
  it("cancels, and keeps the question open when the server refuses", async () => {
    server.on(`POST ${CAMPER}/cancel`, new Refusal(409, "Already cancelled"))
    const { user } = open(`${CAMP}/people/p1`, manager)
    await press(user, "Cancel registration")
    const box = await dialog()
    await user.click(box.getByRole("button", { name: "Cancel registration" }))
    expect(await box.findByRole("alert")).toHaveTextContent("Already cancelled")
    expect(server.sent(`POST ${CAMPER}/cancel`)).toEqual([{ reason: null }])
  })
  it.each([["pending" as const, "Approve", "approve"], ["cancelled" as const, "Bring back", "restore"]])("moves a %s registration on", async (status, button, path) => {
    server.on(`GET ${CAMPER}`, camper({ status }))
    server.on(`POST ${CAMPER}/${path}`, null)
    const { user } = open(`${CAMP}/people/p1`, manager)
    await press(user, button)
    await waitFor(() => expect(server.count(`POST ${CAMPER}/${path}`)).toBe(1))
    expect(screen.queryByRole("button", { name: "Check in" })).toBeNull()
  })
  it("prints and emails their card", async () => {
    server.on(`GET ${CAMPER}`, camper({ email: "ama@example.com" }))
    const { user } = open(`${CAMP}/people/p1`, manager)
    await press(user, "Print card")
    await press(user, "Email card")
    expect(await screen.findByText("Card sent to ama@example.com")).toBeVisible()
    expect(cards.saveCardsPdf).toHaveBeenCalledWith("Sample Camp", [expect.objectContaining({ id: "p1" })])
  })
  it("keeps money, history and editing from the gate", async () => {
    open(`${CAMP}/people/p1`, volunteer("check_in"))
    expect(await screen.findByRole("button", { name: "Check in" })).toBeVisible()
    for (const name of ["Edit", "Record payment", "Assign a room"]) expect(screen.queryByRole("link", { name })).toBeNull()
    expect(screen.queryByRole("button", { name: "Cancel registration" })).toBeNull()
    expect(server.count(`GET ${CAMP}/payments`) + server.count(`GET ${CAMP}/history`)).toBe(0)
  })
  it("adds someone at the desk and opens their record with the code", async () => {
    server.on("GET /register/c1", signUpForm)
    server.on(`POST ${CAMP}/registrations`, camper())
    const { user } = open(`${CAMP}/people/new`, manager)
    await press(user, "Add camper")
    expect((await screen.findAllByRole("alert")).length).toBeGreaterThan(3)
    for (const [label, text] of [["First name", "Ama"], ["Surname", "Mensah"], ["Age", "30"], ["Phone", "0240000001"], ["Emergency contact name", "Efua"], ["Emergency contact phone", "0240000002"]]) await user.type(screen.getByLabelText(label), text)
    await user.selectOptions(screen.getByLabelText("Sex"), "Female")
    await user.selectOptions(screen.getByLabelText("Church"), "Bethel, Tema")
    await user.selectOptions(screen.getByLabelText("T-shirt size"), "S")
    await press(user, "Add camper")
    expect(await screen.findByText("Ama Mensah is registered. Their code is ABC123.")).toBeVisible()
    await waitFor(() => expect(at()).toBe(`${CAMP}/people/p1`))
    expect(server.sent(`POST ${CAMP}/registrations`)[0]).toMatchObject({ age: 30, category_id: "youth", custom_field_responses: { q1: "S" } })
  })
  it("warns that a new category changes what someone who has paid owes", async () => {
    server.on("GET /register/c1", signUpForm)
    server.on(`GET ${CAMPER}`, camper({ total_payments: 100 }))
    server.on(`PUT ${CAMPER}`, camper())
    const { user } = open(`${CAMP}/people/p1/edit`, manager)
    expect(await screen.findByText(/also changes what this camper owes/)).toBeVisible()
    await user.selectOptions(screen.getByLabelText("Category"), "child")
    await press(user, "Save changes")
    await waitFor(() => expect(server.sent(`PUT ${CAMPER}`)[0]).toMatchObject({ category_id: "child", surname: "Ama" }))
  })
})

describe("groups and the waitlist", () => {
  it("shows a group's balance and leads to one payment for all of them", async () => {
    server.on(`GET ${CAMP}/groups`, pageOf([{ id: "g1", name: "The Mensahs", payer_name: "Efua", payer_phone: "024", members: [camper(), camper({ id: "p2", outstanding_balance: 0 })], total_amount: 600, outstanding_balance: 300 }]))
    open(`${CAMP}/people/groups`, manager)
    const card = within((await screen.findByText("The Mensahs")).closest("section")!)
    expect(card.getByText(/2 people, GHS 600 in fees/)).toBeVisible()
    expect(card.getByRole("link", { name: /Record a payment/ })).toHaveAttribute("href", `${CAMP}/payments/new?group=g1`)
  })
  it("finds a group by who is in it or what it owes", async () => {
    server.on(`GET ${CAMP}/groups`, pageOf([]))
    const { user } = open(`${CAMP}/people/groups`, manager)
    await user.type(await screen.findByLabelText("Search"), "darko")
    await user.selectOptions(screen.getByLabelText("Payment"), "Owes money")
    expect(await screen.findByText("No group matches")).toBeVisible()
    await waitFor(() => expect(server.last(`GET ${CAMP}/groups`)?.params).toEqual({ q: "darko", payment: "owing", page: "1", per_page: 10 }))
  })
  it("says when nobody came in a group", async () => {
    server.on(`GET ${CAMP}/groups`, pageOf([]))
    open(`${CAMP}/people/groups`, manager)
    expect(await screen.findByText("No groups yet")).toBeVisible()
  })
  const waiting = (id: string, status: WaitlistEntry["status"]): WaitlistEntry => ({ id, name: `Person ${id}`, phone: "024", status, link_name: null, joined_list_at: "2026-12-01T10:00:00", offer_expires_at: "2026-12-03T10:00:00" })
  it("offers a place once, and removes someone after asking", async () => {
    server.on(`GET ${CAMP}/waitlist`, [waiting("w1", "waiting"), waiting("w2", "offered")])
    server.on(`POST ${CAMP}/waitlist/w1/offer`, null)
    server.on(`DELETE ${CAMP}/waitlist/w2`, null)
    const { user } = open(`${CAMP}/people/waitlist`, manager)
    expect(await screen.findByText("Offered until 3 Dec, 10:00")).toBeVisible()
    expect(screen.getAllByRole("button", { name: "Offer a place" })).toHaveLength(1)
    await press(user, "Offer a place")
    expect(await screen.findByText("We have texted Person w1")).toBeVisible()
    await press(user, "Remove Person w2")
    await user.click((await dialog()).getByRole("button", { name: "Remove" }))
    expect(await screen.findByText("Person w2 is off the waitlist")).toBeVisible()
  })
})
