/** How numbers, money, dates and names are written everywhere in the app. */

const LOCALE = "en-GB"

export function money(amount: string | number | null | undefined): string {
  const value = Number(amount ?? 0)
  const digits = Number.isInteger(value) ? 0 : 2
  return `GHS ${value.toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: 2 })}`
}

export function count(value: number, one: string, many = `${one}s`): string {
  return `${value.toLocaleString(LOCALE)} ${value === 1 ? one : many}`
}

/** A date without a time means that day here, not midnight in London. */
export function toDate(value: string): Date {
  return new Date(value.length === 10 ? `${value}T00:00` : value)
}

export function day(value: string): string {
  return toDate(value).toLocaleDateString(LOCALE, { day: "numeric", month: "short", year: "numeric" })
}

export function shortDay(value: string): string {
  return toDate(value).toLocaleDateString(LOCALE, { day: "numeric", month: "short" })
}

export function weekday(value: string): string {
  return toDate(value).toLocaleDateString(LOCALE, { weekday: "short", day: "numeric", month: "short" })
}

export function time(value: string): string {
  return toDate(value).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" })
}

export function dayAndTime(value: string): string {
  return `${shortDay(value)}, ${time(value)}`
}

/** "27 to 30 Dec 2026", leaving out what both dates share. */
export function dayRange(start: string, end: string): string {
  const [from, to] = [toDate(start), toDate(end)]
  const sameYear = from.getFullYear() === to.getFullYear()
  const sameMonth = sameYear && from.getMonth() === to.getMonth()
  if (start === end) return day(end)
  if (sameMonth) return `${from.getDate()} to ${day(end)}`
  return `${sameYear ? shortDay(start) : day(start)} to ${day(end)}`
}

/** Today as YYYY-MM-DD on this device's clock. */
export function today(): string {
  return isoDay(new Date())
}

export function isoDay(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Every day from start to end, as YYYY-MM-DD. */
export function daysBetween(start: string, end: string): string[] {
  const days: string[] = []
  const last = toDate(end.slice(0, 10))
  for (const next = toDate(start.slice(0, 10)); next <= last; next.setDate(next.getDate() + 1)) {
    days.push(isoDay(next))
  }
  return days
}

interface Named {
  surname: string
  middle_name?: string | null
  last_name: string
}

/** The form's first box is "first name", which the record has always kept in `surname`. */
export function fullName(person: Named): string {
  return [person.surname, person.middle_name, person.last_name].filter(Boolean).join(" ")
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("")
}

/** "bank_transfer" becomes "Bank transfer". */
export function sentence(value: string | null | undefined): string {
  if (!value) return ""
  const words = value.replace(/[_-]/g, " ")
  return words[0].toUpperCase() + words.slice(1)
}

const METHODS: Record<string, string> = { momo: "Mobile money", check: "Cheque" }

export function method(value: string | null | undefined): string {
  return value ? METHODS[value] ?? sentence(value) : ""
}

export function percent(part: number, whole: number): number {
  return whole > 0 ? Math.min(Math.round((part / whole) * 100), 100) : 0
}
