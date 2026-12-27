import { screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import { open, press } from "@/test/app"
import { CAMP, manager } from "@/test/data"
import { report } from "@/test/report"
import { server } from "@/test/server"

const numbers = () => [...document.querySelectorAll(".report-section__index")].map((one) => Number(one.textContent))

beforeEach(() => server.on(`GET ${CAMP}/report`, report))

describe("the camp report", () => {
  it("prints every section with the figures from the server", async () => {
    const { user } = open(`${CAMP}/report`, manager)
    expect(await screen.findByRole("heading", { name: /Church participation/ })).toBeVisible()
    expect(numbers()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])
    expect(screen.getAllByText("GHS 16,150").length).toBeGreaterThan(0)
    expect(within(screen.getByText("Campers with no email address").closest("tr")!).getByText("23")).toBeVisible()
    await press(user, "Print or save PDF")
    expect(window.print).toHaveBeenCalledTimes(1)
  })
  it("leaves no gap in the numbers when nothing is missing from the record", async () => {
    server.on(`GET ${CAMP}/report`, { ...report, data_quality: { ...report.data_quality, registrations_missing_email: 0 }, accommodation: { ...report.accommodation, unallocated_campers: 0 } })
    open(`${CAMP}/report`, manager)
    await screen.findByRole("heading", { name: /Church participation/ })
    expect(screen.queryByText("Gaps in the record")).toBeNull()
    expect(numbers()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })
  it("numbers only the chosen sections, and will not print none", async () => {
    const { user } = open(`${CAMP}/report`, manager)
    await screen.findByRole("heading", { name: /Church participation/ })
    await press(user, "Choose sections")
    await user.click(screen.getByLabelText("At a glance"))
    expect(numbers()).toHaveLength(12)
    expect(numbers()[0]).toBe(1)
    await press(user, "None")
    expect(screen.getByText("No sections chosen")).toBeVisible()
    expect(screen.getByRole("button", { name: "Print or save PDF" })).toBeDisabled()
    await press(user, "All")
    expect(numbers()).toHaveLength(13)
  })
  it("still makes sense for a camp nobody has joined", async () => {
    const empty = Object.fromEntries(Object.entries(report).map(([key, part]) => [key, key === "camp" ? part : blank(part)]))
    server.on(`GET ${CAMP}/report`, empty)
    open(`${CAMP}/report`, manager)
    await screen.findByRole("heading", { name: /Church participation/ })
    expect(document.querySelector(".report")!.textContent).not.toMatch(/NaN|Infinity|undefined/)
  })
})

/** The same shape with every number at zero and every list empty. */
function blank(part: unknown): unknown {
  if (Array.isArray(part)) return []
  if (typeof part === "number") return 0
  if (part && typeof part === "object") return Object.fromEntries(Object.entries(part).map(([key, value]) => [key, blank(value)]))
  return null
}
