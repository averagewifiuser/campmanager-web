import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Tick } from "./fields"
import { Empty } from "./kit"

export interface Column<T> {
  /** Leave out for a column of buttons. */
  head?: string
  cell: (row: T) => ReactNode
  /** Clear without its heading, so phones leave the heading out. */
  isPlain?: boolean
  /** Gets a line of its own on phones. */
  isWide?: boolean
  /** Left out on phones: the row's own page has it. */
  isExtra?: boolean
}

interface Props<T extends { id: string }> {
  label: string
  columns: Column<T>[]
  rows: T[]
  empty: string
  /** Adds a tick box to each row. */
  ticks?: { has: (id: string) => boolean; toggle: (row: T) => void; nameOf: (row: T) => string }
}

/** A table that turns into a compact list on phones. The first column is the row's name. */
export function Table<T extends { id: string }>({ label, columns, rows, empty, ticks }: Props<T>) {
  if (rows.length === 0) return <Empty title={empty} />
  return (
    <div className="overflow-x-auto">
      <table role="table" aria-label={label} className="data-table">
        <thead role="rowgroup">
          <tr role="row">
            {ticks && <th role="columnheader" scope="col"><span className="sr-only">Choose</span></th>}
            {columns.map((column, at) => <th key={column.head ?? at} role="columnheader" scope="col">{column.head ?? <span className="sr-only">Actions</span>}</th>)}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((row) => (
            <tr role="row" key={row.id}>
              {ticks && <td role="cell" className="cell-tick"><Tick aria-label={`Choose ${ticks.nameOf(row)}`} checked={ticks.has(row.id)} onChange={() => ticks.toggle(row)} /></td>}
              {columns.map((column, at) => <td role="cell" key={column.head ?? at} className={cellClass(column, at)} data-label={column.isPlain ? undefined : column.head}>{column.cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function cellClass<T>({ head, isExtra, isWide }: Column<T>, at: number) {
  return cn(at === 0 && "cell-name", !head && "cell-action", isExtra && "max-md:hidden", isWide && "max-md:basis-full") || undefined
}
