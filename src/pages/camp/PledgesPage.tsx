import { Check, Clock, HandCoins, Plus, X } from "lucide-react"
import { useState } from "react"
import { AddPledge, PledgeDialog } from "@/components/money/PledgeDialogs"
import { FilterPanel } from "@/components/FilterPanel"
import { SearchField } from "@/components/SearchField"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/fields"
import { Badge, Bar, Card, Load, Pager, Person, Tile, Tiles } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet } from "@/hooks/useData"
import { useSlices } from "@/hooks/useSlices"
import { useCamp } from "@/lib/camp"
import { money } from "@/lib/format"
import type { Pledge } from "@/lib/types"

const STATUSES: [Pledge["status"], string][] = [["pending", "To come"], ["fulfilled", "Complete"], ["cancelled", "Cancelled"]]

export function PledgesPage() {
  const camp = useCamp()
  const pledges = useGet<Pledge[]>(`${camp.api}/pledges`)
  const [open, setOpen] = useState<string>()
  const chosen = pledges.data?.find((pledge) => pledge.id === open)
  const close = () => setOpen(undefined)
  return (
    <Page title="Pledges" actions={<Button icon={Plus} onClick={() => setOpen("new")}>Add pledge</Button>}>
      <SectionTabs section="money" />
      <Load from={pledges}>{(rows) => <><Totals pledges={rows} /><PledgeList pledges={rows} onOpen={setOpen} /></>}</Load>
      {open === "new" && <AddPledge onClose={close} />}
      {chosen && <PledgeDialog pledge={chosen} onClose={close} />}
    </Page>
  )
}

function Totals({ pledges }: { pledges: Pledge[] }) {
  const live = pledges.filter((pledge) => pledge.status !== "cancelled")
  const sum = (field: "amount" | "fulfilled_amount" | "outstanding_balance") => live.reduce((total, pledge) => total + Number(pledge[field]), 0)
  return (
    <Tiles>
      <Tile value={money(sum("amount"))} label="pledged" tone="blue" icon={HandCoins} />
      <Tile value={money(sum("fulfilled_amount"))} label="received" tone="ok" icon={Check} />
      <Tile value={money(sum("outstanding_balance"))} label="to come" tone="warn" icon={Clock} />
    </Tiles>
  )
}

function PledgeList({ pledges, onOpen }: { pledges: Pledge[]; onOpen: (id: string) => void }) {
  const [text, setText] = useState("")
  const [status, setStatus] = useState("")
  const matches = pledges.filter((pledge) =>
    `${pledge.camper_name} ${pledge.camper_code} ${pledge.camper_phone_number}`.toLowerCase().includes(text.trim().toLowerCase())
    && (!status || pledge.status === status))
  const { rows, pager } = useSlices(matches)
  const columns: Column<Pledge>[] = [
    { head: "Camper", cell: (pledge) => <Person name={pledge.camper_name} detail={`Code ${pledge.camper_code}`} /> },
    { head: "Pledged", cell: (pledge) => money(pledge.amount) },
    { head: "Progress", isPlain: true, isWide: true, cell: (pledge) => <div className="md:w-40"><Bar label={money(pledge.fulfilled_amount)} value="received" part={Number(pledge.fulfilled_amount)} whole={Number(pledge.amount)} /></div> },
    { head: "Status", isPlain: true, cell: (pledge) => <PledgeState pledge={pledge} /> },
    { cell: (pledge) => <Button kind="line" aria-label={`Open the pledge from ${pledge.camper_name}`} onClick={() => onOpen(pledge.id)}>Open</Button> },
  ]
  return (
    <Card>
      <FilterPanel search={<SearchField label="Search" placeholder="Name, code or phone" value={text} onChange={setText} />} inUse={status ? 1 : 0} onClear={() => setStatus("")}>
        <Select label="Status" blank="Any status" options={STATUSES} value={status} onChange={(event) => setStatus(event.target.value)} />
      </FilterPanel>
      <Table label="Pledges" rows={rows} columns={columns} empty={pledges.length ? "No pledge matches" : "No pledges yet"} />
      <Pager {...pager} />
    </Card>
  )
}

function PledgeState({ pledge }: { pledge: Pledge }) {
  if (pledge.status === "cancelled") return <Badge tone="grey" icon={X}>Cancelled</Badge>
  if (pledge.status === "fulfilled") return <Badge tone="ok" icon={Check}>Complete</Badge>
  return Number(pledge.fulfilled_amount) > 0 ? <Badge tone="warn" icon={Clock}>Part paid</Badge> : <Badge tone="grey" icon={Clock}>Waiting</Badge>
}
