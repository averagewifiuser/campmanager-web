/** How the report writes numbers, money and dates. Missing values are named, never left blank. */
import { day, money, sentence, shortDay } from "./format"

export const currency = money

export const number = (value: number | null | undefined): string =>
  Number(value ?? 0).toLocaleString("en-GB")

export const percent = (value: number | null | undefined): string =>
  `${Number(value ?? 0).toFixed(1)}%`

const NOT_SET = "Not set"
export const longDate = (value: string | null | undefined): string => (value ? day(value) : NOT_SET)
export const shortDate = (value: string | null | undefined): string => (value ? shortDay(value) : NOT_SET)

/** "bank_transfer" as people read it. */
export const titleCase = (value: string | null | undefined): string => sentence(value) || "Not given"
