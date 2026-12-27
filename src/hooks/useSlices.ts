import { useState } from "react"

/** Pages for a list the browser already holds in full. */
export function useSlices<T>(rows: T[], startSize = 25) {
  const [wanted, setPage] = useState(1)
  const [perPage, setPerPage] = useState(startSize)
  const last = Math.max(Math.ceil(rows.length / perPage), 1)
  const page = Math.min(wanted, last)
  const onPerPage = (size: number) => {
    setPerPage(size)
    setPage(1)
  }
  return {
    rows: rows.slice((page - 1) * perPage, page * perPage),
    pager: { page, perPage, total: rows.length, onPage: setPage, onPerPage },
  }
}
