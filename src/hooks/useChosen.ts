import { useState } from "react"
import type { CamperRow } from "@/lib/types"

export interface Chosen<T extends { id: string }> {
  rows: T[]
  ids: string[]
  has: (id: string) => boolean
  toggle: (row: T) => void
  add: (rows: T[]) => void
  clear: () => void
}

/** What a list needs to show and change the ticks. */
export type Ticks = Omit<Chosen<CamperRow>, "rows">

/** People ticked on a list. They stay ticked while the list moves to another page or filter. */
export function useChosen<T extends { id: string }>(start: T[] = []): Chosen<T> {
  const [chosen, setChosen] = useState<ReadonlyMap<string, T>>(() => keyed(start))
  return {
    rows: [...chosen.values()],
    ids: [...chosen.keys()],
    has: (id) => chosen.has(id),
    toggle: (row) => setChosen((now) => {
      const next = new Map(now)
      if (!next.delete(row.id)) next.set(row.id, row)
      return next
    }),
    add: (rows) => setChosen((now) => new Map([...now, ...keyed(rows)])),
    clear: () => setChosen(new Map()),
  }
}

const keyed = <T extends { id: string }>(rows: T[]) => new Map(rows.map((row) => [row.id, row]))
