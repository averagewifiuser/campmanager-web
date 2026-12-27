import { SlidersHorizontal } from "lucide-react"
import { type ReactNode, useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "./ui/button"

interface Props {
  search: ReactNode
  /** How many filters are in use, so a folded panel never hides why a list is short. */
  inUse: number
  onClear: () => void
  children: ReactNode
  className?: string
}

/** Search and filters. On phones the filters fold away behind a button, leaving room for the list. */
export function FilterPanel({ search, inUse, onClear, children, className = "md:grid-cols-4" }: Props) {
  const [isOpen, setOpen] = useState(false)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">{search}</div>
        <Button kind={inUse ? "line" : "quiet"} icon={SlidersHorizontal} className="px-3 md:hidden" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
          {inUse ? `Filters (${inUse})` : "Filters"}
        </Button>
      </div>
      <div className={cn("grid grid-cols-2 items-end gap-3", className, !isOpen && "max-md:hidden")}>
        {children}
        {inUse > 0 && <Button kind="quiet" onClick={onClear}>Clear filters</Button>}
      </div>
    </div>
  )
}
