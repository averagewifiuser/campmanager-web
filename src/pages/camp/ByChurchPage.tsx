import { ChevronRight } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { SearchField } from "@/components/SearchField"
import { buttonClass } from "@/components/ui/button-class"
import { Badge, Bar, Card, Hint, Load, Pager } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet } from "@/hooks/useData"
import { useSlices } from "@/hooks/useSlices"
import { useCamp } from "@/lib/camp"
import type { ChurchProgress } from "@/lib/types"

const REFRESH_MS = 30_000

/** Who has arrived from each church, for when a bus pulls in. */
export function ByChurchPage() {
  const camp = useCamp()
  const churches = useGet<ChurchProgress[]>(`${camp.api}/churches/progress`, { every: REFRESH_MS })
  return (
    <Page title="By church">
      <SectionTabs section="people" />
      <Hint>Open a church to check its campers in together.</Hint>
      <Card><Load from={churches}>{(rows) => <Churches churches={rows} />}</Load></Card>
    </Page>
  )
}

function Churches({ churches }: { churches: ChurchProgress[] }) {
  const [text, setText] = useState("")
  const { rows, pager } = useSlices(churches.filter((one) => one.name.toLowerCase().includes(text.trim().toLowerCase())))
  return (
    <>
      <SearchField label="Search" placeholder="Church name" value={text} onChange={setText} />
      <Table label="Churches" rows={rows} columns={COLUMNS} empty={churches.length ? "No church matches" : "Nobody has registered yet"} />
      <Pager {...pager} />
    </>
  )
}

const COLUMNS: Column<ChurchProgress>[] = [
  { head: "Church", cell: (one) => <span className="font-semibold">{one.name}</span> },
  { head: "Arrived", isPlain: true, isWide: true, cell: (one) => <div className="md:w-44"><Bar label={`${one.arrived} of ${one.registered}`} value={one.arrived === one.registered ? "All here" : `${one.registered - one.arrived} to come`} part={one.arrived} whole={one.registered} /></div> },
  { head: "No room", isPlain: true, cell: (one) => (one.without_room > 0 ? <Badge tone="teal">{one.without_room} no room</Badge> : null) },
  { head: "Owes", isPlain: true, cell: (one) => (one.owing > 0 ? <Badge tone="warn">{one.owing} owe</Badge> : null) },
  { cell: (one) => <Link to={one.id} aria-label={`Open ${one.name}`} className={buttonClass("quiet", false, "w-touch px-0")}><ChevronRight size={18} aria-hidden /></Link> },
]
