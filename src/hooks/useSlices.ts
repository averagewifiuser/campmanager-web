import { useState } from "react"

/** Pages for a list the browser already holds in full. */
export function useSlices<T>(rows: T[], perPage = 25) {
  const [wanted, setPage] = useState(1)
  const last = Math.max(Math.ceil(rows.length / perPage), 1)
  const page = Math.min(wanted, last)
  return {
    rows: rows.slice((page - 1) * perPage, page * perPage),
    pager: { page, perPage, total: rows.length, onPage: setPage },
  }
}
