import { useState } from "react"
import type { Ticks } from "@/hooks/useChosen"
import { useGet, usePage } from "@/hooks/useData"
import { useDelayed } from "@/hooks/useDelayed"
import { useCamp } from "@/lib/camp"
import { sexAndAge } from "@/lib/campers"
import { fullName, money } from "@/lib/format"
import type { CamperRow, Church } from "@/lib/types"
import { ChooseMany } from "./ChooseMany"
import { SearchField } from "./SearchField"
import { Select, Tick } from "./ui/fields"
import { Badge, Card, Empty, Load, Pager } from "./ui/kit"

const PER_PAGE = 50

interface Props {
  title: string
  /** Which campers to list, such as those without a room. */
  filters: Record<string, string | boolean>
  chosen: Ticks
  empty: string
  /** Offer a church to narrow by. Leave out when the list is one church already. */
  picksChurch?: boolean
}

/** Campers to tick, by name, with a search box. */
export function CamperTicks({ title, filters, chosen, empty, picksChurch }: Props) {
  const camp = useCamp()
  const [text, setText] = useState("")
  const [church, setChurch] = useState("")
  const [page, setPage] = useState(1)
  const q = useDelayed(text.trim())
  const wanted = { ...filters, sort: "name", ...(q && { q }), ...(church && { church_id: church }) }
  const campers = usePage<CamperRow>(`${camp.api}/registrations`, { ...wanted, page, per_page: PER_PAGE })
  const from1 = (set: (value: string) => void) => (value: string) => {
    set(value)
    setPage(1)
  }
  return (
    <Card title={title} action={campers.data && <Badge tone="grey">{campers.data.pagination.total}</Badge>}>
      <div className={picksChurch ? "grid items-end gap-3 sm:grid-cols-2" : ""}>
        <SearchField label="Search" placeholder="Name, code or phone" value={text} onChange={from1(setText)} />
        {picksChurch && <ChurchSelect value={church} onChange={from1(setChurch)} />}
      </div>
      <Load from={campers}>
        {({ data, pagination }) => (
          <>
            {data.length === 0 && <Empty title={q || church ? "Nobody matches" : empty} />}
            <ChooseMany page={data} total={pagination.total} filters={wanted} chosen={chosen} />
            <div className="max-h-[60vh] overflow-y-auto">{data.map((camper) => <CamperTick key={camper.id} camper={camper} chosen={chosen} showsChurch={picksChurch} />)}</div>
            <Pager page={Math.min(page, Math.max(Math.ceil(pagination.total / PER_PAGE), 1))} perPage={PER_PAGE} total={pagination.total} onPage={setPage} />
          </>
        )}
      </Load>
    </Card>
  )
}

function CamperTick({ camper, chosen, showsChurch }: { camper: CamperRow; chosen: Ticks; showsChurch?: boolean }) {
  const owes = camper.outstanding_balance > 0 && `, owes ${money(camper.outstanding_balance)}`
  return (
    <Tick
      className="border-t border-hair py-1.5" checked={chosen.has(camper.id)} onChange={() => chosen.toggle(camper)}
      label={<b>{fullName(camper)}</b>} hint={<>{camper.camper_code}, {sexAndAge(camper)}{showsChurch && `, ${camper.church_name}`}{owes}</>}
    />
  )
}

export function ChurchSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const camp = useCamp()
  const churches = useGet<Church[]>(`${camp.api}/churches`)
  return <Select label="Church" blank="All churches" options={(churches.data ?? []).map((one) => [one.id, one.name])} value={value} onChange={(event) => onChange(event.target.value)} />
}
