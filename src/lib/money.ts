import type { Option } from "@/components/ui/fields"
import type { LedgerEntry, Payment } from "./types"

/** Ways money is taken for fees and pledges. */
export const PAY_METHODS: Option[] = [["momo", "Mobile money"], ["cash", "Cash"], ["bank_transfer", "Bank transfer"], ["card", "Card"], ["cheque", "Cheque"]]
export const LEDGER_METHODS: Option[] = [...PAY_METHODS, ["other", "Other"]]
export const LEDGER_CATEGORIES: Option[] = [
  ["camp_payment", "Camp fees"], ["offering", "Offering"], ["donation", "Donation"], ["pledge", "Pledges"],
  ["sales", "Sales"], ["camp_expense", "Camp spending"], ["other", "Other"],
]

export const nameOf = (options: Option[], key: string) => options.find(([value]) => value === key)?.[1]

const CENTS = 100
const cents = (amount: number) => Math.round(amount * CENTS)

export interface Share {
  id: string
  owes: number
  gets: number
}

/**
 * How the server will split a payment: by what each camper owes, never more than they owe.
 * Shown before saving; the server does the split that counts.
 */
export function shareOut(amount: number, campers: { id: string; outstanding_balance: number }[]): { shares: Share[]; extra: number } {
  const owed = campers.map((camper) => Math.max(cents(camper.outstanding_balance), 0))
  const total = owed.reduce((sum, one) => sum + one, 0)
  const given = cents(amount)
  const gets = given >= total ? [...owed] : owed.map((one) => Math.floor((given * one) / total))
  let missing = Math.min(given, total) - gets.reduce((sum, one) => sum + one, 0)
  const neediest = owed.map((_, at) => at).sort((one, two) => (owed[two] - gets[two]) - (owed[one] - gets[one]))
  for (const at of neediest) {
    if (missing <= 0) break
    gets[at] += 1
    missing -= 1
  }
  return {
    shares: campers.map((camper, at) => ({ id: camper.id, owes: owed[at] / CENTS, gets: gets[at] / CENTS })),
    extra: Math.max(given - total, 0) / CENTS,
  }
}

export function payersOf(payment: Payment): string {
  return payment.registrations.map((one) => one.camper_name).join(", ") || "More than was owed"
}

export function isBetween(moment: string, from?: string, to?: string): boolean {
  const day = moment.slice(0, 10)
  return (!from || day >= from) && (!to || day <= to)
}

export function ledgerTotals(entries: Pick<LedgerEntry, "amount" | "transaction_type">[]) {
  const sum = (type: LedgerEntry["transaction_type"]) =>
    entries.filter((entry) => entry.transaction_type === type).reduce((total, entry) => total + cents(Number(entry.amount)), 0)
  const [income, spending] = [sum("income"), sum("expense")]
  return { income: income / CENTS, spending: spending / CENTS, balance: (income - spending) / CENTS }
}

/** What a basket costs. */
export function basketTotal(lines: { cost: string | number; quantity: number }[]): number {
  return lines.reduce((total, line) => total + cents(Number(line.cost)) * line.quantity, 0) / CENTS
}
