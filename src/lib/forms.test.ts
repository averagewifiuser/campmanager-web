/** What the setup forms show for a saved record, and what they send back. */
import { describe, expect, it } from "vitest"
import { campDetails, campInput, campState, endOfDay } from "./camp-form"
import { categoryDetails, categoryInput, discountText, priceAfter } from "./fees"
import { linkDetails, linkInput, linkState } from "./links"
import { blankJob, jobDetails, jobInput } from "./team"
import type { Camp, CampJob, Category, RegistrationLink } from "./types"

const camp = {
  id: "c", organisation_id: "o", name: "Easter", start_date: "2027-03-26", end_date: "2027-03-29", location: "Accra", capacity: 100, base_fee: "300.00",
  description: null, registration_deadline: "2027-03-20T23:59:00", is_active: true, allow_unpaid_checkin: true, plates_per_camper: 1,
} as Camp

describe("camps", () => {
  it("comes back unchanged, and stays open to the end of its last day", () => {
    expect(campDetails(campInput(camp))).toMatchObject({ name: "Easter", base_fee: "300", description: "", registration_deadline: "2027-03-20T23:59:00", capacity: 100 })
    expect(campDetails(campInput(camp))).not.toHaveProperty("closes")
    expect(endOfDay("2027-01-01")).toBe("2027-01-01T23:59:00")
  })
  it.each([
    ["2027-03-20", true, "open"], ["2027-03-21", true, "closed"], ["2027-03-10", false, "closed"],
    ["2027-03-26", false, "now"], ["2027-03-29", true, "now"], ["2027-03-30", true, "past"],
  ])("on %s with registration on=%s it is %s", (day, is_active, state) => {
    expect(campState({ ...camp, is_active }, day)).toBe(state)
  })
})

describe("categories", () => {
  const category = (discount_amount: string, discount_percentage: string) => ({ id: "1", name: "Workers", is_default: false, discount_amount, discount_percentage }) as Category
  it.each([[category("0", "50"), 150, "50%"], [category("100", "0"), 200, "GHS 100 off"], [category("0", "0"), 300, "None"], [category("500", "0"), 0, "GHS 500 off"], [category("0", "33.33"), 200.01, "33.33%"]])("prices %o", (one, price, text) => {
    expect([priceAfter(300, one), discountText(one)]).toEqual([price, text])
  })
  it("sends one kind of discount at a time", () => {
    expect(categoryDetails({ ...categoryInput(category("100", "0")), kind: "percent", value: "10" })).toEqual({ name: "Workers", is_default: false, discount_amount: 0, discount_percentage: 10 })
    expect(categoryDetails({ ...categoryInput(category("100", "0")), kind: "none" })).toMatchObject({ discount_amount: 0, discount_percentage: 0 })
    expect(categoryDetails(categoryInput(category("100", "0")))).toMatchObject({ discount_amount: 100, discount_percentage: 0 })
    expect(categoryInput()).toEqual({ name: "", kind: "none", value: "", is_default: false })
  })
})

describe("registration links", () => {
  const link = {
    id: "l", link_token: "t", name: "Workers", form_description: null, allowed_categories: ["w"], is_active: true, expires_at: "2027-01-05T23:59:00",
    usage_limit: 40, usage_count: 3, requires_approval: true, fee: "0.00", question_ids: null,
  } as RegistrationLink
  it("keeps a fee of nothing apart from no special fee", () => {
    expect(linkDetails(linkInput(link))).toEqual({
      name: "Workers", allowed_categories: ["w"], expires_at: "2027-01-05T23:59:00", usage_limit: 40, fee: "0",
      requires_approval: true, form_description: null, question_ids: null,
    })
    expect(linkDetails(linkInput())).toMatchObject({ fee: null, usage_limit: null, expires_at: null, question_ids: null })
  })
  it("sends the chosen questions only when not asking all", () => {
    const some = linkInput({ ...link, question_ids: ["q1"] })
    expect(linkDetails(some).question_ids).toEqual(["q1"])
    expect(linkDetails({ ...some, asks_all: true }).question_ids).toBeNull()
  })
  it.each([[{}, "open"], [{ is_active: false }, "off"], [{ expires_at: "2026-01-01T00:00:00" }, "expired"], [{ usage_count: 40 }, "full"], [{ usage_limit: null, usage_count: 99 }, "open"]])("with %o it is %s", (change, state) => {
    expect(linkState({ ...link, ...change }, new Date("2027-01-01T00:00:00"))).toBe(state)
  })
})

describe("team jobs", () => {
  const job: CampJob = { camp_id: "c", camp_name: "Easter", job: "gate", permissions: ["check_in"], access_ends: "2027-03-29", has_ended: false }
  it("leaves the end empty while the job ends with its camp", () => {
    expect(jobInput(job, "2027-03-29").access_ends).toBe("")
    expect(jobInput(job, "2027-04-01").access_ends).toBe("2027-03-29")
  })
  it("sends pages for a custom job only", () => {
    expect(jobDetails({ ...jobInput(job, undefined), access_ends: "" })).toEqual({ job: "gate" })
    expect(jobDetails({ job: "custom", permissions: ["food"], access_ends: "2027-01-01" })).toEqual({ job: "custom", permissions: ["food"], access_ends: "2027-01-01" })
    expect(blankJob.job).toBe("gate")
  })
})
