/** Signing in, moving between pages, and everything above one camp. */
import { screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import { staffTokens } from "@/lib/api"
import type { TeamMember } from "@/lib/types"
import { at, dialog, open, press, rowOf } from "@/test/app"
import { CAMP, camp, churches, manager, myCamp, overview, volunteer } from "@/test/data"
import { Refusal, server } from "@/test/server"

beforeEach(() => {
  server.on("GET /camps", [camp])
  server.on(`GET ${CAMP}/overview`, overview)
})

describe("signing in", () => {
  it("sends a code and returns to the page that was asked for", async () => {
    server.on("POST /auth/code/request", null)
    server.on("POST /auth/code/verify", { access_token: "a", refresh_token: "r", user: manager })
    server.on("GET /auth/me", manager)
    const { user } = open("/churches?x=1")
    server.on("GET /organisations/o1/churches", churches)
    await user.type(await screen.findByLabelText("Phone or email"), " 0240000001 ")
    await press(user, "Send code")
    await user.type(await screen.findByLabelText("Six-digit code"), "123456")
    await press(user, "Sign in")
    expect(await screen.findByText("Bethel")).toBeVisible()
    expect([at(), staffTokens.access()]).toEqual(["/churches?x=1", "a"])
    expect(server.sent("POST /auth/code/verify")).toEqual([{ contact: "0240000001", code: "123456" }])
  })
  it("still takes a password, and says when it is wrong", async () => {
    server.on("POST /auth/login", new Refusal(401, "The email or password is not right"))
    const { user } = open("/login")
    await press(user, "Use a password instead")
    await user.type(await screen.findByLabelText("Email"), "a@b.co")
    await user.type(screen.getByLabelText("Password"), "nope{Enter}")
    expect(await screen.findByRole("alert")).toHaveTextContent("The email or password is not right")
    expect(staffTokens.access()).toBeNull()
  })
  it("signs out and leaves nothing behind", async () => {
    const { user } = open("/camps", manager)
    await screen.findByText("Sample Camp")
    await user.click(screen.getAllByRole("button", { name: "Sign out" })[0])
    expect(await screen.findByText("Sign in to CampManager")).toBeVisible()
    expect([staffTokens.access(), staffTokens.refresh()]).toEqual([null, null])
  })
})

describe("finding the way", () => {
  it.each([
    ["the gate", volunteer("check_in"), `${CAMP}/people/desk`],
    ["a manager of one camp", manager, CAMP],
    ["someone with two camps", { ...manager, camps: [myCamp, { ...myCamp, id: "c2" }] }, "/camps"],
  ])("takes %s straight to their work", async (_, who, path) => {
    open("/", who)
    await waitFor(() => expect(at()).toBe(path))
  })
  it.each([["financials", "ledger"], ["purchases", "shop"], ["room-allocations", "rooms/assign"], ["edit", "setup"]])("forwards the old address %s", async (old, now) => {
    open(`${CAMP}/${old}`, manager)
    await waitFor(() => expect(at()).toBe(`${CAMP}/${now}`))
  })
  it("keeps volunteers out of pages that are not theirs, and asks the server nothing", async () => {
    open(`${CAMP}/ledger`, volunteer("check_in"))
    expect(await screen.findByText("Your job in this camp does not include this page")).toBeVisible()
    expect(screen.getByRole("link", { name: "Go to my page" })).toHaveAttribute("href", `${CAMP}/people/desk`)
    expect(server.asked.map((one) => one.path)).toEqual(["/auth/me"])
  })
  it("keeps volunteers out of the organisation's pages", async () => {
    open("/team", volunteer("check_in"))
    await waitFor(() => expect(at()).toBe("/camps"))
    expect(screen.queryByRole("link", { name: "Team" })).toBeNull()
  })
  it("says when a camp is not theirs", async () => {
    open("/camps/other", manager)
    expect(await screen.findByText("This camp is not on your list")).toBeVisible()
  })
  it("switches camps, and opens the menu on a phone", async () => {
    const { user } = open(CAMP, { ...manager, camps: [myCamp, { ...myCamp, id: "c2", name: "Easter" }] })
    server.on("GET /camps/c2/overview", overview)
    await press(user, "Sample Camp. Switch camp")
    await user.click(await screen.findByRole("menuitem", { name: /Easter/ }))
    await waitFor(() => expect(at()).toBe("/camps/c2"))
    await press(user, "Open menu")
    const menu = await dialog()
    await user.click(menu.getByRole("link", { name: "Setup" }))
    expect(at()).toBe("/camps/c2/setup")
    expect(screen.queryByRole("dialog")).toBeNull()
  })
})

describe("camps", () => {
  it("keeps past camps apart", async () => {
    server.on("GET /camps", [{ ...camp, end_date: "2099-01-01" }, { ...camp, id: "c0", name: "Old Camp", start_date: "2020-01-01", end_date: "2020-01-03" }])
    const { user } = open("/camps", manager)
    expect(await screen.findByText("65 of 120 registered")).toBeVisible()
    expect(screen.queryByText("Old Camp")).toBeNull()
    await press(user, "Past")
    expect(await screen.findByText("Old Camp")).toBeVisible()
  })
  it("creates one from an earlier camp and goes on to its setup", async () => {
    server.on("POST /camps", { ...camp, id: "c2", name: "Easter" })
    for (const path of ["", "/categories", "/custom-fields", "/registration-links"]) server.on(`GET /camps/c2${path}`, path ? [] : camp)
    const { user } = open("/camps/new", manager)
    for (const [label, text] of [["Camp name", "Easter"], ["Starts", "2027-03-26"], ["Ends", "2027-03-29"], ["Location", "Accra"], ["Places", "50"], ["Fee (GHS)", "200"], ["Registration closes", "2027-03-20"]]) await user.type(await screen.findByLabelText(label), text)
    await user.selectOptions(screen.getByLabelText("Copy setup from"), await screen.findByRole("option", { name: "Sample Camp" }))
    server.on("GET /auth/me", { ...manager, camps: [myCamp, { ...myCamp, id: "c2", name: "Easter" }] })
    await press(user, "Create camp")
    await waitFor(() => expect(at()).toBe("/camps/c2/setup"))
    expect(server.sent("POST /camps")).toEqual([expect.objectContaining({ name: "Easter", organisation_id: "o1", copy_from_camp_id: "c1", registration_deadline: "2027-03-20T23:59:00" })])
  })
})

describe("churches", () => {
  beforeEach(() => server.on("GET /organisations/o1/churches", [...churches, { id: "ch2", name: "Zion", district: "Kumasi", area: null, region: "Ashanti", campers: 0 }]))
  it("narrows districts to the chosen region", async () => {
    const { user } = open("/churches", manager)
    await screen.findByText("Bethel")
    await user.selectOptions(screen.getByLabelText("Region"), "Ashanti")
    expect(screen.queryByText("Bethel")).toBeNull()
    expect(within(screen.getByLabelText("District")).queryByRole("option", { name: "Tema" })).toBeNull()
  })
  it("deletes only a church with no campers", async () => {
    server.on("DELETE /organisations/o1/churches/ch2", null)
    const { user } = open("/churches", manager)
    await press(user, "Edit Bethel")
    expect((await dialog()).queryByRole("button", { name: "Delete" })).toBeNull()
    await user.keyboard("{Escape}")
    await press(user, "Edit Zion")
    await press(user, "Delete")
    expect(await screen.findByText("Church deleted")).toBeVisible()
  })
  it("imports a list and says how many were already there", async () => {
    server.on("POST /organisations/o1/churches/import", { added: 1, skipped: 1 })
    const { user } = open("/churches", manager)
    await press(user, "Import a list")
    await user.upload(await screen.findByLabelText("Choose a file"), new File(["Name,District\nBethel,Tema\nGrace,Ho"], "c.csv", { type: "text/csv" }))
    await press(user, "Import 2 churches")
    expect(await screen.findByText("1 church added, 1 already on your list")).toBeVisible()
  })
})

describe("the team", () => {
  const TEAM = "/organisations/o1/team"
  const member = (changes: Partial<TeamMember> = {}): TeamMember => ({
    id: "u2", full_name: "Kojo Addo", phone: "0240000009", email: null, is_manager: false, is_invited: false, last_sign_in_at: null,
    jobs: [{ camp_id: "c1", camp_name: "Sample Camp", job: "gate", permissions: ["check_in"], access_ends: "2026-12-30", has_ended: false }], ...changes,
  })
  beforeEach(() => server.on(`GET ${TEAM}`, [member(), member({ id: "u1", full_name: "Efua Mensah", is_manager: true, jobs: [] })]))
  it("invites someone with only the pages chosen for them", async () => {
    server.on(`POST ${TEAM}`, null)
    const { user } = open("/team", manager)
    await user.type(await screen.findByLabelText("Name"), "Yaw Boateng")
    await user.type(screen.getByLabelText("Phone or email"), "0240000008")
    await user.selectOptions(screen.getByLabelText("Camp"), await screen.findByRole("option", { name: "Sample Camp" }))
    await user.selectOptions(screen.getByLabelText("Job"), "custom")
    await press(user, "Send invitation")
    expect(await screen.findByText("Choose at least one page")).toBeVisible()
    await user.click(screen.getByLabelText("Pledges"))
    await press(user, "Send invitation")
    expect(await screen.findByText("Yaw Boateng has been invited")).toBeVisible()
    expect(server.sent(`POST ${TEAM}`)).toEqual([{ full_name: "Yaw Boateng", contact: "0240000008", job: "custom", permissions: ["pledges"], camp_id: "c1" }])
    expect(screen.getByLabelText("Name")).toHaveValue("")
  })
  it("changes a role, a job and a sign-in, and removes someone after asking", async () => {
    for (const route of [`PATCH ${TEAM}/u2`, `PUT ${TEAM}/u2/camps/c1`, `DELETE ${TEAM}/u2/camps/c1`, `POST ${TEAM}/u2/reset-sign-in`, `DELETE ${TEAM}/u2`]) server.on(route, null)
    const { user } = open("/team", manager)
    await press(user, "Manage Kojo Addo")
    await press(user, "Make a manager of every camp")
    await press(user, "Change the job in Sample Camp")
    await user.selectOptions(await screen.findByLabelText("Job", { selector: "[role=dialog] *" }), "kitchen")
    await press(user, "Save job")
    await waitFor(() => expect(server.count(`PUT ${TEAM}/u2/camps/c1`)).toBe(1))
    await press(user, "End the job in Sample Camp")
    await press(user, "Change how they sign in")
    await user.type(await screen.findByLabelText("New phone or email"), "0240000007")
    await press(user, "Save and sign them out")
    await press(user, "Remove from the team")
    await press(user, "Remove")
    expect(await screen.findByText("Kojo Addo is off the team")).toBeVisible()
    expect(server.sent(`PATCH ${TEAM}/u2`)).toEqual([{ is_manager: true }])
    expect(server.sent(`POST ${TEAM}/u2/reset-sign-in`)).toEqual([{ contact: "0240000007" }])
    expect(server.count(`DELETE ${TEAM}/u2/camps/c1`)).toBe(1)
  })
  it("does not let a manager lock themselves out", async () => {
    const { user } = open("/team", manager)
    await press(user, "Manage Efua Mensah")
    const box = await dialog()
    expect(box.getByText(/This is you/)).toBeVisible()
    for (const name of [/Stop being a manager/, /Remove from the team/, /Change how they sign in/]) expect(box.queryByRole("button", { name })).toBeNull()
  })
  it("shows managers and volunteers apart", async () => {
    const { user } = open("/team", manager)
    await rowOf("Kojo Addo")
    await press(user, "Managers")
    expect(within(screen.getByRole("table", { name: "Team" })).queryByText("Kojo Addo")).toBeNull()
  })
})

describe("settings", () => {
  const ORG = "/organisations/o1"
  beforeEach(() => {
    server.on(`GET ${ORG}`, { id: "o1", name: "Sample Church", colour: "#1f4e8c", logo_url: "/organisations/o1/logo", sms_sender: "CAMP", reply_to_email: null })
    server.on(`GET ${ORG}/history`, [])
    server.on(`PUT ${ORG}`, null)
  })
  it("saves the name and colour", async () => {
    const { user } = open("/settings", manager)
    expect(await screen.findByRole("button", { name: "Blue" })).toHaveAttribute("aria-pressed", "true")
    await press(user, "Teal")
    await press(user, "Save changes")
    expect(await screen.findByText("Settings saved")).toBeVisible()
    expect(server.sent(`PUT ${ORG}`)).toEqual([{ name: "Sample Church", colour: "#0F6E6E", sms_sender: "CAMP", reply_to_email: null }])
  })
  it("uploads a logo, refuses a huge one, and removes it", async () => {
    server.on(`PUT ${ORG}/logo`, null)
    server.on(`DELETE ${ORG}/logo`, null)
    const { user } = open("/settings", manager)
    const pick = await screen.findByLabelText("Change logo")
    await user.upload(pick, new File([new Uint8Array(301 * 1024)], "big.png", { type: "image/png" }))
    expect(await screen.findByText("Choose a picture smaller than 300 KB")).toBeVisible()
    await user.upload(pick, new File(["x"], "logo.png", { type: "image/png" }))
    await waitFor(() => expect(server.sent(`PUT ${ORG}/logo`)).toEqual([{ picture: "data:image/png;base64,eA==" }]))
    await press(user, "Remove")
    expect(await screen.findByText("Logo removed")).toBeVisible()
  })
})

describe("my account", () => {
  it("keeps at least one way to sign in", async () => {
    server.on("PUT /auth/me", null)
    const { user } = open("/account", manager)
    await user.clear(await screen.findByLabelText("Email"))
    await press(user, "Save details")
    expect(await screen.findByText(/Keep a phone or an email/)).toBeVisible()
    await user.type(screen.getByLabelText("Phone"), "0240000001")
    await press(user, "Save details")
    await waitFor(() => expect(server.sent("PUT /auth/me")).toEqual([{ full_name: "Efua Mensah", phone: "0240000001", email: null }]))
  })
  it("asks for the current password only when there is one", async () => {
    server.on("PUT /auth/me/password", null)
    const { user } = open("/account", { ...manager, has_password: false })
    expect(await screen.findByText("Add a password")).toBeVisible()
    expect(screen.queryByLabelText("Current password")).toBeNull()
    await user.type(screen.getByLabelText("New password"), "short")
    await press(user, "Save password")
    expect(await screen.findByRole("alert")).toHaveTextContent("At least 8 characters")
    await user.type(screen.getByLabelText("New password"), "-but-longer")
    await press(user, "Save password")
    await waitFor(() => expect(server.sent("PUT /auth/me/password")).toEqual([{ new_password: "short-but-longer" }]))
  })
})
