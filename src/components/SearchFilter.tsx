import { useEffect, useState } from "react"
import { useDelayed } from "@/hooks/useDelayed"
import type { useFilters } from "@/hooks/useFilters"
import { SearchField } from "./SearchField"

/** A search box whose words are kept in the address with the other filters. */
export function SearchFilter({ placeholder, value = "", setFilters }: { placeholder: string; value?: string; setFilters: ReturnType<typeof useFilters>[1] }) {
  const [text, setText] = useState(value)
  const search = useDelayed(text.trim())
  useEffect(() => {
    if (search !== value) setFilters({ q: search })
  }, [search, value, setFilters])
  return <SearchField label="Search" placeholder={placeholder} value={text} onChange={setText} />
}
