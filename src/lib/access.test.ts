import { describe, expect, it } from "vitest"
import { SECTIONS, allows, campPath, firstPage, sectionOf, sectionsFor, tabsFor } from "./access"
import { managedOrganisation } from "./auth"
import type { MyCamp, Permission, User } from "./types"

const as = (...permissions: Permission[]) => ({ id: "c", is_manager: false, permissions }) as MyCamp
const manager = { ...as(), is_manager: true }
const names = (camp: MyCamp) => sectionsFor(camp).map((section) => section.label).join()

describe("which pages are offered", () => {
  it("gives managers everything", () => {
    expect(sectionsFor(manager)).toEqual(SECTIONS)
    expect(allows(manager, "manager")).toBe(true)
  })
  it.each([
    ["the gate", as("check_in"), "Overview,People,Program", "/camps/c/people/desk"],
    ["the kitchen", as("food_allocations"), "Overview,Meals,Program", "/camps/c/meals"],
    ["finance", as("financials"), "Overview,Money,Program,Report", "/camps/c/ledger"],
    ["someone with no pages", as(), "Overview,Program", "/camps/c"],
  ])("gives %s only their own", (_, camp, sections, first) => {
    expect([names(camp), firstPage(camp)]).toEqual([sections, first])
  })
  it("starts a manager on the overview", () => expect(firstPage(manager)).toBe("/camps/c"))
  it("never gives a volunteer a manager's page", () => {
    expect(allows(as("registrations", "financials"), "manager")).toBe(false)
    expect(tabsFor(as("registrations"), sectionOf("setup"))).toEqual([])
  })
  it("hides the tabs of a section that belong to someone else", () => {
    expect(tabsFor(as("check_in"), sectionOf("people")).map((tab) => tab.label)).toEqual(["Check-in desk", "By church"])
  })
})

it("builds camp addresses and refuses a section that does not exist", () => {
  expect([campPath("c"), campPath("c", "rooms")]).toEqual(["/camps/c", "/camps/c/rooms"])
  expect(() => sectionOf("nope")).toThrow("nope")
})

it("finds the organisation someone manages, not one they only work in", () => {
  const user = (...managed: boolean[]) => ({ organisations: managed.map((is_manager, id) => ({ id: String(id), is_manager })) }) as User
  expect([managedOrganisation(user(false, true))?.id, managedOrganisation(user(false))]).toEqual(["1", undefined])
})
