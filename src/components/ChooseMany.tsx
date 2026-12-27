/** Ticking many people at once, and the bar that says what can be done with them. */
import { X } from "lucide-react"
import type { ReactNode } from "react"
import type { Chosen, Ticks } from "@/hooks/useChosen"
import { useSave } from "@/hooks/useData"
import { useCamp } from "@/lib/camp"
import { allCampers } from "@/lib/campers"
import type { CamperRow } from "@/lib/types"
import { Button, IconButton } from "./ui/button"

/** Tick this page, or everyone the filters match however many pages that is. */
export function ChooseMany({ page, total, filters, chosen }: { page: CamperRow[]; total: number; filters: object; chosen: Ticks }) {
  const camp = useCamp()
  const all = useSave(() => allCampers(camp.api, filters), { onDone: chosen.add, keepsPage: true })
  if (page.length === 0) return null
  const isPageChosen = page.every((camper) => chosen.has(camper.id))
  return (
    <div className="flex flex-wrap gap-2">
      <Button kind="quiet" className="px-3" disabled={isPageChosen} onClick={() => chosen.add(page)}>Choose {total > page.length ? "these" : "all"} {page.length}</Button>
      {total > page.length && <Button kind="quiet" className="px-3" busy={all.isPending} disabled={chosen.ids.length >= total && isPageChosen} onClick={() => all.mutate()}>Choose all {total}</Button>}
    </div>
  )
}

/** Stays in view at the bottom while anyone is ticked. */
export function ChosenBar({ chosen, children }: { chosen: Pick<Chosen<{ id: string }>, "ids" | "clear">; children: ReactNode }) {
  if (chosen.ids.length === 0) return null
  return (
    <div role="region" aria-label="Chosen campers" className="sticky bottom-3 z-20 flex flex-wrap items-center gap-2 rounded-card border-2 border-section bg-white p-3 shadow-lg">
      <span aria-live="polite" className="flex-1 whitespace-nowrap px-1 text-[17px] font-extrabold">{chosen.ids.length} chosen</span>
      <IconButton label="Clear" icon={X} onClick={chosen.clear} className="md:order-last" />
      <div className="flex w-full gap-2 md:w-auto md:[&>*]:whitespace-nowrap [&>*]:flex-1 max-md:[&>*]:px-2">{children}</div>
    </div>
  )
}
