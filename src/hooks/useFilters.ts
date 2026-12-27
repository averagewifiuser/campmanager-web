import { useCallback, useMemo } from "react"
import { useSearchParams } from "react-router-dom"

/** List filters kept in the address, so Back works and a filtered list can be linked to. */
export function useFilters() {
  const [params, setParams] = useSearchParams()
  const values = useMemo<Record<string, string>>(() => Object.fromEntries(params), [params])
  const set = useCallback((changes: Record<string, string | undefined>) => {
    setParams((now) => {
      const next = new URLSearchParams(now)
      // A changed filter starts again at the first page
      if (!("page" in changes)) next.delete("page")
      for (const [name, value] of Object.entries(changes)) {
        if (value) next.set(name, value)
        else next.delete(name)
      }
      return next
    }, { replace: true })
  }, [setParams])
  return [values, set] as const
}
