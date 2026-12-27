import { describe, expect, it } from "vitest"
import * as m from "./money"
import type { Payment } from "./types"

const owing = (...amounts: number[]) => amounts.map((outstanding_balance, at) => ({ id: String(at), outstanding_balance }))
const split = (amount: number, ...amounts: number[]) => {
  const { shares, extra } = m.shareOut(amount, owing(...amounts))
  return [...shares.map((share) => share.gets), extra]
}

describe("shareOut", () => {
  // The same cases the server's own split is tested with
  it.each([
    ["everyone in full", 450, [300, 150], [300, 150, 0]],
    ["by what each one owes", 150, [200, 100], [100, 50, 0]],
    ["no cent lost when it does not divide", 100, [100, 100, 100], [33.34, 33.33, 33.33, 0]],
    ["nothing to someone who has paid", 50, [0, 100], [0, 50, 0]],
    ["what is left over is extra", 350, [300], [300, 50]],
    ["money for people who owe nothing is all extra", 20, [0], [0, 20]],
    ["a credit is not a debt", 100, [-50, 100], [0, 100, 0]],
  ])("shares %s", (_, amount, balances, result) => {
    expect(split(amount, ...balances)).toEqual(result)
  })
  it("always adds up to what was received", () => {
    const [one, two, three, extra] = split(77.77, 120.1, 33.35, 80)
    expect(one + two + three + extra).toBeCloseTo(77.77, 5)
  })
})

describe("the ledger", () => {
  it("adds money in and out without rounding drift", () => {
    const entry = (transaction_type: "income" | "expense", amount: string) => ({ transaction_type, amount })
    expect(m.ledgerTotals([entry("income", "0.10"), entry("income", "0.20"), entry("expense", "0.05")])).toEqual({ income: 0.3, spending: 0.05, balance: 0.25 })
  })
  it("counts both end days of a range, and an open end as no limit", () => {
    const at = "2026-12-27T21:00:00"
    expect([m.isBetween(at, "2026-12-27", "2026-12-27"), m.isBetween(at, "2026-12-28"), m.isBetween(at, undefined, "2026-12-26"), m.isBetween(at)]).toEqual([true, false, false, true])
  })
  it("names a method or category, and nothing it does not know", () => {
    expect([m.nameOf(m.PAY_METHODS, "momo"), m.nameOf(m.LEDGER_CATEGORIES, "x")]).toEqual(["Mobile money", undefined])
  })
})

it("says who a payment was for, or that it was more than was owed", () => {
  const payment = (...names: string[]) => ({ registrations: names.map((camper_name) => ({ id: camper_name, camper_name })) }) as Payment
  expect([m.payersOf(payment("Ama", "Kofi")), m.payersOf(payment())]).toEqual(["Ama, Kofi", "More than was owed"])
})

it("adds up a basket", () => {
  expect(m.basketTotal([{ cost: "19.99", quantity: 3 }, { cost: 10, quantity: 1 }])).toBe(69.97)
  expect(m.basketTotal([])).toBe(0)
})
