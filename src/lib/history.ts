import { sentence } from "./format"
import type { HistoryEntry } from "./types"

/** "amount: 280 to 300" for each value that changed. */
export function changes({ before, after }: Pick<HistoryEntry, "before" | "after">): string {
  const names = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])
  const text = (value: unknown) => (value === null || value === undefined || value === "" ? "nothing" : String(value))
  return [...names].filter((name) => text(before?.[name]) !== text(after?.[name])).map((name) => {
    if (!before || !after) return `${sentence(name)}: ${text((before ?? after)![name])}`
    return `${sentence(name)}: ${text(before[name])} to ${text(after[name])}`
  }).join(". ")
}
