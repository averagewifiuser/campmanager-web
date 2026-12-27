import { afterEach, describe, expect, it, vi } from "vitest"
import * as f from "./format"

describe("money and counts", () => {
  it.each([[300, "GHS 300"], ["1200.5", "GHS 1,200.50"], [null, "GHS 0"], [undefined, "GHS 0"], ["12000.00", "GHS 12,000"], [0.1 + 0.2, "GHS 0.30"]])("writes %s as %s", (amount, text) => {
    expect(f.money(amount)).toBe(text)
  })
  it("uses the singular for one only", () => {
    expect([f.count(1, "camper"), f.count(0, "camper"), f.count(1250, "person", "people")]).toEqual(["1 camper", "0 campers", "1,250 people"])
  })
  it("never fills a bar past the end or divides by nothing", () => {
    expect([f.percent(1, 3), f.percent(9, 3), f.percent(5, 0)]).toEqual([33, 100, 0])
  })
})

describe("dates", () => {
  afterEach(() => vi.useRealTimers())
  it("reads a plain date as that day here", () => {
    expect([f.toDate("2026-12-27").getDate(), f.toDate("2026-12-27").getHours()]).toEqual([27, 0])
    expect([f.day("2026-12-27"), f.shortDay("2026-12-27"), f.weekday("2026-12-27")]).toEqual(["27 Dec 2026", "27 Dec", "Sun 27 Dec"])
  })
  it("writes times on a 24-hour clock", () => {
    expect([f.time("2026-12-27T18:05:00"), f.dayAndTime("2026-12-27T06:00:00")]).toEqual(["18:05", "27 Dec, 06:00"])
  })
  it.each([
    ["2026-12-27", "2026-12-30", "27 to 30 Dec 2026"],
    ["2026-11-29", "2026-12-02", "29 Nov to 2 Dec 2026"],
    ["2026-12-30", "2027-01-02", "30 Dec 2026 to 2 Jan 2027"],
    ["2026-12-27", "2026-12-27", "27 Dec 2026"],
  ])("leaves out what %s and %s share", (start, end, text) => {
    expect(f.dayRange(start, end)).toBe(text)
  })
  it("knows today by this device's clock, not London's", () => {
    vi.useFakeTimers({ now: new Date(2026, 0, 5, 23, 59) })
    expect(f.today()).toBe("2026-01-05")
  })
  it("lists every day of a camp across a month end", () => {
    expect(f.daysBetween("2026-02-27", "2026-03-01T00:00:00")).toEqual(["2026-02-27", "2026-02-28", "2026-03-01"])
    expect(f.daysBetween("2026-03-02", "2026-03-01")).toEqual([])
  })
})

describe("names and words", () => {
  it("joins the names a person has", () => {
    expect(f.fullName({ surname: "Ama", middle_name: "", last_name: "Mensah" })).toBe("Ama Mensah")
    expect(f.fullName({ surname: "Ama", middle_name: "Esi", last_name: "Mensah" })).toBe("Ama Esi Mensah")
  })
  it("takes at most two initials", () => {
    expect([f.initials("ama esi mensah"), f.initials("Ama"), f.initials("  ")]).toEqual(["AE", "A", ""])
  })
  it("turns stored words into readable ones", () => {
    expect([f.sentence("free_time"), f.sentence("sweat-shirts"), f.sentence(null)]).toEqual(["Free time", "Sweat shirts", ""])
    expect([f.method("momo"), f.method("check"), f.method("bank_transfer"), f.method(null)]).toEqual(["Mobile money", "Cheque", "Bank transfer", ""])
  })
})
