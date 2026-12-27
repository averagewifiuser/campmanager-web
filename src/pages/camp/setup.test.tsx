/** A manager setting up a camp. */
import { screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import type { Question, RegistrationLink } from "@/lib/types"
import { at, dialog, open, press, rowOf } from "@/test/app"
import { CAMP, camp, categories, manager, signUpForm } from "@/test/data"
import { Refusal, server } from "@/test/server"

const link: RegistrationLink = {
  id: "l1", link_token: "tok", name: "Workers", form_description: null, allowed_categories: ["youth"], is_active: true, expires_at: null,
  usage_limit: 40, usage_count: 0, requires_approval: false, fee: "0.00", question_ids: null,
}

beforeEach(() => {
  server.on(`GET ${CAMP}`, camp)
  server.on(`GET ${CAMP}/categories`, categories)
  server.on(`GET ${CAMP}/custom-fields`, signUpForm.questions)
  server.on(`GET ${CAMP}/registration-links`, [link])
  server.on(`PUT ${CAMP}`, null)
})

describe("camp details", () => {
  it("saves the whole form, and checks dates against each other", async () => {
    const { user } = open(`${CAMP}/setup`, manager)
    const ends = await screen.findByLabelText("Ends")
    await user.clear(ends)
    await user.type(ends, "2026-12-01")
    await press(user, "Save changes")
    expect(await screen.findByText("The camp cannot end before it starts")).toBeVisible()
    await user.clear(ends)
    await user.type(ends, "2026-12-31")
    await user.click(screen.getByLabelText(/still owe money check in/))
    await press(user, "Save changes")
    await waitFor(() => expect(server.sent(`PUT ${CAMP}`)).toEqual([expect.objectContaining({ end_date: "2026-12-31", base_fee: "300", allow_unpaid_checkin: false, registration_deadline: "2026-12-26T23:59:00" })]))
  })
  it("closes registration without touching anything else", async () => {
    const { user } = open(`${CAMP}/setup`, manager)
    await press(user, "Close registration")
    expect(await screen.findByText("Registration is closed")).toBeVisible()
    expect(server.sent(`PUT ${CAMP}`)).toEqual([{ is_active: false }])
  })
  it("deletes only when the server agrees", async () => {
    server.on(`DELETE ${CAMP}`, new Refusal(409, "This camp has campers"))
    server.on("GET /camps", [])
    const { user } = open(`${CAMP}/setup`, manager)
    await press(user, "Delete this camp")
    const box = await dialog()
    await user.click(box.getByRole("button", { name: "Delete camp" }))
    expect(await box.findByText("This camp has campers")).toBeVisible()
    expect(at()).toBe(`${CAMP}/setup`)
    server.on(`DELETE ${CAMP}`, null)
    await user.click(box.getByRole("button", { name: "Delete camp" }))
    await waitFor(() => expect(at()).toBe("/camps"))
  })
})

describe("categories", () => {
  it("shows what each category pays and works it out while typing", async () => {
    server.on(`POST ${CAMP}/categories`, null)
    const { user } = open(`${CAMP}/setup/categories`, manager)
    expect((await rowOf("Children")).getByText("GHS 150")).toBeVisible()
    await press(user, "Add category")
    const box = await dialog()
    await user.type(box.getByLabelText("Name"), "Workers")
    await user.selectOptions(box.getByLabelText("Discount"), "Amount off")
    await user.type(box.getByLabelText("GHS off"), "400")
    await user.click(box.getByRole("button", { name: "Add category" }))
    expect(await box.findByText("At most 300")).toBeVisible()
    await user.clear(box.getByLabelText("GHS off"))
    await user.type(box.getByLabelText("GHS off"), "100")
    expect(box.getByText("Campers in this category pay GHS 200.")).toBeVisible()
    await user.click(box.getByRole("button", { name: "Add category" }))
    await waitFor(() => expect(server.sent(`POST ${CAMP}/categories`)).toEqual([{ name: "Workers", is_default: false, discount_amount: 100, discount_percentage: 0 }]))
  })
  it("says why a category in use cannot go", async () => {
    server.on("DELETE /camps/categories/child", new Refusal(409, "12 campers are in this category"))
    const { user } = open(`${CAMP}/setup/categories`, manager)
    await press(user, "Edit Children")
    await press(user, "Delete")
    expect(await screen.findByText("12 campers are in this category")).toBeVisible()
  })
})

describe("questions", () => {
  it("adds one with choices, without blanks or repeats", async () => {
    server.on(`POST ${CAMP}/custom-fields`, null)
    const { user } = open(`${CAMP}/setup/questions`, manager)
    await press(user, "Add question")
    const box = await dialog()
    await user.type(box.getByLabelText("Question"), "Diet")
    await user.selectOptions(box.getByLabelText("Kind of answer"), "Choose one")
    await user.click(box.getByRole("button", { name: "Add question" }))
    expect(await box.findByText("Add at least one choice")).toBeVisible()
    await user.type(box.getByLabelText("Choices, one on each line"), "Vegetarian\n\nNone\nNone")
    await user.click(box.getByRole("button", { name: "Add question" }))
    await waitFor(() => expect(server.sent(`POST ${CAMP}/custom-fields`)).toEqual([{ field_name: "Diet", field_type: "dropdown", is_required: false, options: ["Vegetarian", "None"], order: 2 }]))
  })
  it("moves a question, and warns before deleting one", async () => {
    const saved = (id: string) => ({ body }: { body: unknown }) => void Object.assign(rows.find((one) => one.id === id)!, body)
    const rows: Question[] = signUpForm.questions.map((one) => ({ ...one }))
    server.on(`GET ${CAMP}/custom-fields`, () => rows.map((one) => ({ ...one })))
    for (const { id } of rows) server.on(`PUT /camps/custom-fields/${id}`, saved(id))
    server.on("DELETE /camps/custom-fields/q1", null)
    const { user } = open(`${CAMP}/setup/questions`, manager)
    expect(await screen.findByRole("button", { name: "Move T-shirt size up" })).toBeDisabled()
    await press(user, "Move T-shirt size down")
    await waitFor(() => expect(screen.getByRole("button", { name: "Move Workshops up" })).toBeDisabled())
    expect(rows.map((one) => [one.id, one.order])).toEqual([["q1", 1], ["q2", 0]])
    await press(user, "Edit T-shirt size")
    await press(user, "Delete")
    expect(await screen.findByText(/will no longer show/)).toBeVisible()
    await press(user, "Delete question")
    expect(await screen.findByText("Question deleted")).toBeVisible()
  })
})

describe("registration links", () => {
  it("shows a free link as GHS 0 and gives its QR code", async () => {
    const { user } = open(`${CAMP}/setup/links`, manager)
    const row = await rowOf("Workers")
    expect(row.getByText("GHS 0")).toBeVisible()
    expect(row.getByText("0 of 40")).toBeVisible()
    await user.click(row.getByRole("button", { name: "QR code for Workers" }))
    expect(await screen.findByAltText(`QR code that opens ${window.location.origin}/register/tok`)).toHaveAttribute("src", expect.stringMatching(/^data:image\/png/))
  })
  it("needs a category, then adds a link with its own questions and closing day", async () => {
    server.on(`POST ${CAMP}/registration-links`, null)
    const { user } = open(`${CAMP}/setup/links`, manager)
    await screen.findByText("Workers")
    await press(user, "New link")
    const box = await dialog()
    await user.type(box.getByLabelText("Name"), "Leaders")
    await user.click(box.getByRole("button", { name: "Add link" }))
    expect(await box.findByText("Choose at least one")).toBeVisible()
    await user.click(box.getByLabelText("Youth"))
    await user.type(box.getByLabelText("Closes (optional)"), "2026-12-20")
    await user.click(box.getByLabelText("Ask all of them"))
    await user.click(box.getByLabelText("T-shirt size"))
    await user.click(box.getByRole("button", { name: "Add link" }))
    await waitFor(() => expect(server.sent(`POST ${CAMP}/registration-links`)).toEqual([{ name: "Leaders", allowed_categories: ["youth"], expires_at: "2026-12-20T23:59:00", usage_limit: null, fee: null, requires_approval: false, form_description: null, question_ids: ["q1"] }]))
  })
  it("turns a link off, and deletes only one nobody used", async () => {
    server.on(`GET ${CAMP}/registration-links`, [link, { ...link, id: "l2", name: "Used", usage_count: 2 }])
    server.on("PATCH /camps/registration-links/l2/toggle", null)
    const { user } = open(`${CAMP}/setup/links`, manager)
    await press(user, "Edit Used")
    const box = await dialog()
    expect(box.queryByRole("button", { name: "Delete" })).toBeNull()
    await user.click(box.getByRole("button", { name: "Turn off" }))
    expect(await screen.findByText("Link is off")).toBeVisible()
    await press(user, "Edit Workers")
    expect(within(await screen.findByRole("dialog")).getByRole("button", { name: "Delete" })).toBeVisible()
  })
})
