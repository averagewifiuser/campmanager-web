import { daysBetween, isoDay, time, toDate } from "./format"
import type { Meal, ProgramSession } from "./types"

/** A session that ends at or before its start time runs past midnight. */
export function sessionTimes({ day, from, to }: { day: string; from: string; to: string }) {
  return { starts_at: `${day}T${from}:00`, ends_at: `${to > from ? day : dayAfter(day)}T${to}:00` }
}

export function sessionHours({ starts_at, ends_at }: Pick<ProgramSession, "starts_at" | "ends_at">): string {
  const endsLater = ends_at.slice(0, 10) > starts_at.slice(0, 10)
  return `${time(starts_at)} to ${time(ends_at)}${endsLater ? " next day" : ""}`
}

function dayAfter(day: string): string {
  const next = toDate(day)
  next.setDate(next.getDate() + 1)
  return isoDay(next)
}

/** The camp's days, plus any day outside it that already has a meal. */
export function mealDays(start: string, end: string, meals: Meal[]): string[] {
  return [...new Set([...daysBetween(start, end), ...meals.map((meal) => meal.date)])].sort()
}

/** Sessions under the day they happen on. */
export function byDay(sessions: ProgramSession[]): [string, ProgramSession[]][] {
  const days = new Map<string, ProgramSession[]>()
  for (const session of sessions) {
    const day = session.starts_at.slice(0, 10)
    days.set(day, [...(days.get(day) ?? []), session])
  }
  return [...days].sort(([one], [two]) => one.localeCompare(two))
}
