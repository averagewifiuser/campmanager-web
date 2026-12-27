/** Rooms, churches, program days, cards and history. */
import { describe, expect, it, vi } from "vitest"
import { signUpAddress } from "./addresses"
import { cardPlace, cardText } from "./cards"
import { churchesFromSheet } from "./churches"
import { changes } from "./history"
import { byDay, mealDays, sessionHours, sessionTimes } from "./program"
import * as report from "./report-format"
import { beds, roomName, roomsFromSheet, roomsInRange } from "./rooms"
import { closeToast, toast } from "./toast"
import type { Meal, ProgramSession, Room } from "./types"
import { cn } from "./utils"

describe("rooms", () => {
  const range = { hostel_name: " Hostel A ", block: "", from: "1", to: "3", room_capacity: "4", room_gender: "female" as const }
  const numbers = (from: string, to: string) => roomsInRange({ ...range, from, to }).map((room) => room.room_number)
  it("names a room by what it has", () => {
    expect([roomName({ hostel_name: "A", block: "B", room_number: "7" }), roomName({ hostel_name: "A", block: null, room_number: "7" })]).toEqual(["A, B, Room 7", "A, Room 7"])
    expect(beds({ room_capacity: 4, extra_beds: 2 } as Room)).toBe(6)
  })
  it("makes a run of rooms, keeping letters and leading zeros", () => {
    expect(roomsInRange(range)[0]).toEqual({ hostel_name: "Hostel A", block: null, room_number: "1", room_gender: "female", room_capacity: 4 })
    expect([numbers("1", "3"), numbers("A09", "A11"), numbers("5", "5")]).toEqual([["1", "2", "3"], ["A09", "A10", "A11"], ["5"]])
  })
  it.each([["A1", "B3", "Use numbers"], ["one", "3", "Use numbers"], ["3", "1", "must come after"], ["1", "9999", "at a time"]])("refuses %s to %s", (from, to, why) => {
    expect(() => numbers(from, to)).toThrow(why)
  })
  it("reads a spreadsheet and names the line that is wrong", () => {
    const row = { hostel: "A", block: "", room: "007", for: "Women", beds: "4" }
    expect(roomsFromSheet([row])).toEqual([{ hostel_name: "A", block: null, room_number: "007", room_gender: "female", room_capacity: 4 }])
    expect(() => roomsFromSheet([row, { ...row, beds: "four" }])).toThrow("Line 3 needs a number of beds")
    expect(() => roomsFromSheet([{ ...row, for: "" }])).toThrow("Line 2 needs Female, Male or Anyone")
    expect(() => roomsFromSheet([{ ...row, hostel: "" }])).toThrow("needs a hostel")
    expect(() => roomsFromSheet([{ ...row, room: "" }])).toThrow("needs a room number")
    expect(() => roomsFromSheet([])).toThrow("no rooms")
  })
})

it("reads churches under any of the usual headings and skips empty lines", () => {
  expect(churchesFromSheet([{ church: "Bethel", district: "Tema" }, { "church name": "Zion" }, { name: "" }])).toEqual([
    { name: "Bethel", district: "Tema", area: "", region: "" }, { name: "Zion", district: "", area: "", region: "" },
  ])
  expect(() => churchesFromSheet([{ title: "x" }])).toThrow("Name heading")
})

describe("the program", () => {
  const session = (id: string, starts_at: string, ends_at = starts_at) => ({ id, starts_at, ends_at }) as ProgramSession
  it("moves the end to the next day when it is before the start", () => {
    expect(sessionTimes({ day: "2026-12-31", from: "21:00", to: "00:30" })).toEqual({ starts_at: "2026-12-31T21:00:00", ends_at: "2027-01-01T00:30:00" })
    expect(sessionTimes({ day: "2026-12-31", from: "09:00", to: "10:00" }).ends_at).toBe("2026-12-31T10:00:00")
  })
  it("says so when a session ends the next day", () => {
    expect(sessionHours(session("1", "2026-12-31T21:00:00", "2027-01-01T00:30:00"))).toBe("21:00 to 00:30 next day")
    expect(sessionHours(session("1", "2026-12-31T09:00:00", "2026-12-31T10:00:00"))).toBe("09:00 to 10:00")
  })
  it("groups sessions by day, first day first", () => {
    const days = byDay([session("b", "2026-12-28T09:00:00"), session("a", "2026-12-27T09:00:00"), session("c", "2026-12-28T11:00:00")])
    expect(days.map(([day, items]) => [day, items.map((one) => one.id).join()])).toEqual([["2026-12-27", "a"], ["2026-12-28", "b,c"]])
  })
  it("keeps a meal that falls outside the camp's days in reach", () => {
    expect(mealDays("2026-12-27", "2026-12-28", [{ date: "2026-12-26" }, { date: "2026-12-27" }] as Meal[])).toEqual(["2026-12-26", "2026-12-27", "2026-12-28"])
  })
})

describe("cards", () => {
  it("holds the same text as cards already printed", () => {
    expect(JSON.parse(cardText({ id: "1", camper_code: "ABC123" }))).toEqual({ camperId: "1", camperCode: "ABC123", type: "camper_identification" })
  })
  it("fills four across and four down before a new sheet", () => {
    expect([cardPlace(0), cardPlace(5), cardPlace(16)]).toEqual([{ page: 0, x: 10, y: 10 }, { page: 0, x: 57.5, y: 79.25 }, { page: 1, x: 10, y: 10 }])
  })
})

describe("history", () => {
  it("shows only what changed", () => {
    expect(changes({ before: { amount: 280, method: "cash" }, after: { amount: 300, method: "cash" } })).toBe("Amount: 280 to 300")
  })
  it("shows what was added or removed on its own", () => {
    expect([changes({ before: null, after: { job: "gate", note: null } }), changes({ before: { amount: 5 }, after: null }), changes({ before: null, after: null })]).toEqual(["Job: gate", "Amount: 5", ""])
  })
})

it("points people at the address they are on", () => {
  expect(signUpAddress("abc")).toBe(`${window.location.origin}/register/abc`)
})

it("names what the report is missing instead of leaving a gap", () => {
  expect([report.currency(5), report.number(null), report.number(1200), report.percent(61.54), report.percent(null)]).toEqual(["GHS 5", "0", "1,200", "61.5%", "0.0%"])
  expect([report.longDate(null), report.longDate("2026-12-27"), report.shortDate("2026-12-27"), report.shortDate(""), report.titleCase("bank_transfer"), report.titleCase(null)]).toEqual(["Not set", "27 Dec 2026", "27 Dec", "Not set", "Bank transfer", "Not given"])
})

it("lets the last class win", () => {
  expect(cn("p-2", false, "p-4")).toBe("p-4")
})

it("does not mind closing a message that has gone", () => {
  toast({ text: "Saved" })
  expect(() => vi.fn(closeToast)(-1)).not.toThrow()
})
