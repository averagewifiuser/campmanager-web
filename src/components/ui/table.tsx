import type { ReactNode } from "react"
import { Empty } from "./kit"

export interface Column<T> {
  /** Leave out for a column of buttons. */
  head?: string
  cell: (row: T) => ReactNode
}

interface Props<T extends { id: string }> {
  label: string
  columns: Column<T>[]
  rows: T[]
  empty: string
}

/** A table that turns into a list of small cards on phones. The first column is the row's name. */
export function Table<T extends { id: string }>({ label, columns, rows, empty }: Props<T>) {
  if (rows.length === 0) return <Empty title={empty} />
  return (
    <div className="overflow-x-auto">
      <table role="table" aria-label={label} className="data-table">
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((column, at) => <th key={column.head ?? at} role="columnheader" scope="col">{column.head ?? <span className="sr-only">Actions</span>}</th>)}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((row) => (
            <tr role="row" key={row.id}>
              {columns.map((column, at) => <td role="cell" key={column.head ?? at} data-label={column.head}>{column.cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
