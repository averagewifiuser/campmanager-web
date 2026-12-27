import { Send, Trash2 } from "lucide-react"
import { useState } from "react"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button, IconButton } from "@/components/ui/button"
import { Confirm } from "@/components/ui/dialog"
import { Badge, Card, Hint, Load } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { places } from "@/lib/campers"
import { dayAndTime } from "@/lib/format"
import type { Overview, WaitlistEntry } from "@/lib/types"

export function WaitlistPage() {
  const camp = useCamp()
  const waitlist = useGet<WaitlistEntry[]>(`${camp.api}/waitlist`)
  const overview = useGet<Overview>(`${camp.api}/overview`)
  const free = overview.data?.places_left
  return (
    <Page title="Waitlist">
      <SectionTabs section="people" />
      <Card title="Waiting for a place" action={free !== undefined && <Badge tone={free > 0 ? "ok" : "warn"}>{places(free)}</Badge>}>
        <Hint>Offering a place holds it for 48 hours and texts the person a link to register.</Hint>
        <Load from={waitlist}>
          {(rows) => <Table label="Waitlist" rows={rows} columns={columns(rows)} empty="Nobody is waiting" />}
        </Load>
      </Card>
    </Page>
  )
}

const STATUS = {
  waiting: () => <Badge tone="grey">Waiting</Badge>,
  offered: (entry: WaitlistEntry) => <Badge tone="blue">Offered until {dayAndTime(entry.offer_expires_at!)}</Badge>,
  expired: () => <Badge tone="warn">Offer ran out</Badge>,
  joined: () => <Badge tone="ok">Registered</Badge>,
}

const columns = (rows: WaitlistEntry[]): Column<WaitlistEntry>[] => [
  { head: "Name", cell: (entry) => <span className="font-semibold">{rows.indexOf(entry) + 1}. {entry.name}</span> },
  { head: "Phone", cell: (entry) => entry.phone },
  { head: "Joined", cell: (entry) => dayAndTime(entry.joined_list_at) },
  { head: "Link", cell: (entry) => entry.link_name ?? "General form" },
  { head: "Status", isPlain: true, cell: (entry) => STATUS[entry.status](entry) },
  { cell: (entry) => <Actions entry={entry} /> },
]

function Actions({ entry }: { entry: WaitlistEntry }) {
  const camp = useCamp()
  const [isRemoving, setRemoving] = useState(false)
  const path = `${camp.api}/waitlist/${entry.id}`
  const offer = useSave(() => api.post(`${path}/offer`), { done: `We have texted ${entry.name}` })
  const remove = useSave(() => api.remove(path), { done: `${entry.name} is off the waitlist`, onDone: () => setRemoving(false), showsOwnError: true })
  return (
    <div className="flex w-full justify-end gap-2">
      {entry.status !== "offered" && <Button kind="line" icon={Send} busy={offer.isPending} onClick={() => offer.mutate()}>Offer a place</Button>}
      <IconButton label={`Remove ${entry.name}`} icon={Trash2} onClick={() => setRemoving(true)} />
      {isRemoving && (
        <Confirm title="Remove from the waitlist?" action="Remove" save={{ ...remove, mutate: () => remove.mutate() }} onClose={() => setRemoving(false)}>
          {entry.name} will lose their place in line.
        </Confirm>
      )}
    </div>
  )
}
