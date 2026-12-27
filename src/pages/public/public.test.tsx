import { screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import { camperSession } from "@/lib/api"
import type { MyRegistration } from "@/lib/types"
import { at, open } from "@/test/app"
import { camper, churches, signUpForm } from "@/test/data"
import { Refusal, server } from "@/test/server"

type User = ReturnType<typeof open>["user"]
const press = (user: User, name: string | RegExp) => user.click(screen.getByRole("button", { name }))

async function fillPerson(user: User, first: string, contact = true) {
  await user.type(await screen.findByLabelText("First name"), first)
  await user.type(screen.getByLabelText("Surname"), "Mensah")
  await user.type(screen.getByLabelText("Age"), "16")
  await user.selectOptions(screen.getByLabelText("Sex"), "Female")
  await press(user, "Continue")
  await screen.findByText("How do we reach you?")
  if (contact) {
    await user.type(screen.getByLabelText("Phone"), "0240000001")
    await user.type(screen.getByLabelText("Parent or guardian name"), "Efua Mensah")
    await user.type(screen.getByLabelText("Parent or guardian phone"), "0240000002")
  }
  await press(user, "Continue")
  await screen.findByText("About the camp")
  if (contact) await user.selectOptions(screen.getByLabelText("Church"), "Bethel, Tema")
  await user.selectOptions(screen.getByLabelText("T-shirt size"), "M")
}

describe("registering", () => {
  beforeEach(() => {
    server.on("GET /register/c1", signUpForm)
    server.on("POST /register/c1", { campers: [{ name: "Ama Mensah", camper_code: "ABC123", status: "registered", total_amount: 300 }], total_amount: 300 })
  })

  it("takes one person from the first box to their code", async () => {
    const { user } = open("/register/c1")
    await screen.findByText("Who is coming?")
    await press(user, "Continue")
    expect(await screen.findAllByText("Fill this in")).not.toHaveLength(0)
    await fillPerson(user, "Ama")
    await user.click(screen.getByLabelText("Music"))
    await press(user, "Continue")
    expect(await screen.findByText("Total for 1 person")).toBeVisible()
    await press(user, "Register")
    expect(await screen.findByText("ABC123")).toBeVisible()
    expect(screen.getByText(/GHS 300 to pay/)).toBeVisible()
    expect(server.sent("POST /register/c1")).toEqual([{ people: [expect.objectContaining({ surname: "Ama", age: 16, category_id: "youth", custom_field_responses: { q1: "M", q2: ["Music"] } })] }])
    expect(server.count("GET /register/c1")).toBe(1)
  })

  it("registers a family with one payer, sharing the first person's contacts", async () => {
    const { user } = open("/register/c1")
    await fillPerson(user, "Ama")
    await press(user, "Continue")
    await user.click(await screen.findByRole("button", { name: "Add another person" }))
    expect(await screen.findByText("Who else is coming?")).toBeVisible()
    await fillPerson(user, "Kofi", false)
    await user.selectOptions(screen.getByLabelText("Category"), "child")
    await press(user, "Continue")
    expect(await screen.findByText("GHS 450")).toBeVisible()
    await user.type(screen.getByLabelText("Group name (optional)"), "The Mensahs")
    await press(user, "Register 2 people")
    await screen.findByText("ABC123")
    const [sent] = server.sent("POST /register/c1") as [{ people: object[] }]
    expect(sent).toMatchObject({ payer_name: "Ama Mensah", payer_phone: "0240000001", group_name: "The Mensahs" })
    expect(sent.people[1]).toMatchObject({ surname: "Kofi", phone_number: "0240000001", church_id: "ch1", category_id: "child" })
  })

  it("lets someone go back, change a person, or take one out", async () => {
    const { user } = open("/register/c1")
    await fillPerson(user, "Ama")
    await press(user, "Back")
    expect(screen.getByLabelText("Phone")).toHaveValue("0240000001")
    await press(user, "Continue")
    await press(user, "Continue")
    await user.click(await screen.findByRole("button", { name: "Add another person" }))
    await fillPerson(user, "Kofi", false)
    await press(user, "Continue")
    await user.click(await screen.findByRole("button", { name: "Remove Kofi Mensah" }))
    expect(screen.getByText("Total for 1 person")).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Edit Ama Mensah" }))
    expect(screen.getByLabelText("First name")).toHaveValue("Ama")
  })

  it("keeps everything typed when the server refuses", async () => {
    server.on("POST /register/c1", new Refusal(409, "The camp is full"))
    const { user } = open("/register/c1")
    await fillPerson(user, "Ama")
    await press(user, "Continue")
    await user.click(await screen.findByRole("button", { name: "Register" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("The camp is full")
    expect(screen.getByText("Ama Mensah")).toBeVisible()
  })

  it("says when an organiser has to approve first", async () => {
    server.on("GET /register/c1", { ...signUpForm, link: { name: "Workers", description: "For workers", needs_approval: true } })
    server.on("POST /register/c1", { campers: [{ name: "Ama", camper_code: null, status: "pending", total_amount: 300 }], total_amount: 0 })
    const { user } = open("/register/c1")
    expect(await screen.findByText(/organisers approve each/)).toBeVisible()
    await fillPerson(user, "Ama")
    await press(user, "Continue")
    await user.click(await screen.findByRole("button", { name: "Register" }))
    expect(await screen.findByText("We have your registration")).toBeVisible()
    expect(screen.queryByText("See my registration")).toBeNull()
  })

  it("holds an offered place for one person and sends the offer along", async () => {
    const { user } = open("/register/c1?offer=tok")
    expect(await screen.findByText(/place is being held/)).toBeVisible()
    await fillPerson(user, "Ama")
    await press(user, "Continue")
    expect(screen.queryByRole("button", { name: "Add another person" })).toBeNull()
    await user.click(await screen.findByRole("button", { name: "Register" }))
    await screen.findByText("ABC123")
    expect(server.asked[0].params).toEqual({ offer: "tok" })
    expect(server.sent("POST /register/c1")[0]).toMatchObject({ offer: "tok" })
  })

  it("offers the waitlist when the camp is full", async () => {
    server.on("GET /register/c1", { ...signUpForm, state: "full" })
    server.on("POST /register/c1/waitlist", { name: "Ama", phone: "0240000001" })
    const { user } = open("/register/c1")
    await user.type(await screen.findByLabelText("Name"), "Ama")
    await user.type(screen.getByLabelText("Phone"), "0240000001")
    await press(user, "Join the waitlist")
    expect(await screen.findByText(/We will text 0240000001/)).toBeVisible()
  })

  it("explains a closed form and still leads to the program", async () => {
    server.on("GET /register/c1", { ...signUpForm, state: "closed", camp: { ...signUpForm.camp, registration_deadline: "2020-01-02T23:59:00" } })
    open("/register/c1")
    expect(await screen.findByText(/closed on 2 Jan 2020/)).toBeVisible()
    expect(screen.getByRole("link", { name: "See the program" })).toHaveAttribute("href", "/register/c1/program")
  })

  it("follows a registration link from before the redesign", async () => {
    open("/camps/c1/register")
    await screen.findByText("Who is coming?")
    expect(at()).toBe("/register/c1")
  })
})

describe("a camper's own record", () => {
  const program = [{ id: "s", title: "Bible study", kind: "teaching", venue: "Hall", audience: null, notes: "Bring a pen", starts_at: "2026-12-27T09:00:00", ends_at: "2026-12-27T10:00:00" }]
  const mine = (changes: Partial<MyRegistration> = {}) => ({
    ...camper(), church: churches[0], program, payments: [{ id: "x", amount: 100, payment_date: "2026-12-02T10:00:00", payment_channel: "momo", payment_reference: "REF1" }],
    camp: { ...signUpForm.camp, organisation: signUpForm.organisation }, ...changes,
  })
  beforeEach(() => {
    server.on("GET /register/registration/p1", mine())
    server.on("GET /register/registration/p1/qr-code", { qr_code_base64: "AAAA" })
    server.on("GET /register/registration/p1/form", signUpForm)
  })

  it("opens with the camper code and a one-time code", async () => {
    server.on("POST /register/otp/request", null)
    server.on("POST /register/otp/verify", { ...mine(), access_token: "camper" })
    const { user } = open("/")
    await user.type(await screen.findByLabelText("Camper code"), " ABC123 ")
    await press(user, "Continue")
    const box = await screen.findByLabelText("Six-digit code")
    expect(screen.getByRole("button", { name: "Open my registration" })).toBeDisabled()
    expect(screen.getByRole("button", { name: /Send a new code in/ })).toBeDisabled()
    await user.type(box, "12a3456")
    await press(user, "Open my registration")
    expect(await screen.findByText("Ama Mensah")).toBeVisible()
    expect(server.sent("POST /register/otp/verify")).toEqual([{ camper_code: "ABC123", otp_code: "123456" }])
    expect(server.last("GET /register/registration/p1")?.token).toBe("camper")
    expect(await screen.findByAltText(/QR code/)).toHaveAttribute("src", "data:image/png;base64,AAAA")
    for (const text of ["GHS 300 still to pay of GHS 300", "Mobile money", "Not assigned yet", "Bible study", "Bring a pen"]) expect(screen.getByText(text)).toBeVisible()
    await press(user, "Close my registration")
    await screen.findByLabelText("Camper code")
    expect(camperSession.read()).toBeNull()
  })

  it("says when the one-time code is wrong", async () => {
    server.on("POST /register/otp/request", null)
    server.on("POST /register/otp/verify", new Refusal(401, "That code is not right"))
    const { user } = open("/camper-verification")
    await user.type(await screen.findByLabelText("Camper code"), "ABC123")
    await press(user, "Continue")
    await user.type(await screen.findByLabelText("Six-digit code"), "000000")
    await press(user, "Open my registration")
    expect(await screen.findByRole("alert")).toHaveTextContent("That code is not right")
    await press(user, "Use another camper code")
    expect(screen.getByLabelText("Camper code")).toBeVisible()
  })

  it("saves changed details without offering the category", async () => {
    camperSession.save({ id: "p1", token: "camper" })
    server.on("PUT /register/registration/p1", mine())
    const { user } = open("/my-registration/edit")
    const surname = await screen.findByLabelText("Surname")
    expect(screen.queryByLabelText("Category")).toBeNull()
    await user.clear(surname)
    await user.type(surname, "Darko")
    await press(user, "Save my details")
    await waitFor(() => expect(at()).toBe("/my-registration"))
    expect(server.sent("PUT /register/registration/p1")[0]).toMatchObject({ last_name: "Darko", surname: "Ama" })
  })

  it.each([
    [{ status: "cancelled" as const }, /is cancelled/], [{ status: "pending" as const }, /not approved/],
    [{ has_checked_in: true }, /You are checked in/], [{ outstanding_balance: 0 }, "Fully paid"],
  ])("shows where things stand: %o", async (changes, text) => {
    camperSession.save({ id: "p1", token: "camper" })
    server.on("GET /register/registration/p1", mine(changes))
    open("/my-registration")
    expect(await screen.findByText(text)).toBeVisible()
    if ("status" in changes && changes.status === "cancelled") expect(screen.queryByRole("link", { name: "Edit" })).toBeNull()
  })

  it("starts again when the session has run out, or there is none", async () => {
    camperSession.save({ id: "p1", token: "old" })
    server.on("GET /register/registration/p1", new Refusal(401))
    open("/my-registration")
    await screen.findByLabelText("Camper code")
    expect([at(), camperSession.read()]).toEqual(["/camper-verification", null])
  })

  it("shows anyone the program, or says there is none yet", async () => {
    server.on("GET /register/c1/program", { camp: signUpForm.camp, organisation: signUpForm.organisation, sessions: program })
    const view = open("/register/c1/program")
    const day = (await screen.findByText("Sun 27 Dec")).closest("section")!
    expect(within(day).getByText("09:00 to 10:00")).toBeVisible()
    view.unmount()
    server.on("GET /register/c1/program", { camp: signUpForm.camp, organisation: signUpForm.organisation, sessions: [] })
    open("/register/c1/program")
    expect(await screen.findByText("The program is not ready yet")).toBeVisible()
  })
})
