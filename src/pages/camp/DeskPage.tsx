import { Check, Undo2 } from "lucide-react"
import { type FormEvent, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { ChurchSelect } from "@/components/CamperTicks"
import { Scanner } from "@/components/Scanner"
import { SearchField } from "@/components/SearchField"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { ArrivalBadge, BalanceBadge } from "@/components/people"
import { Button, ButtonLink } from "@/components/ui/button"
import { Bar, Card, Columns, Empty, Facts, Hint, Load, Notice, Pager, Row } from "@/components/ui/kit"
import { useGet, usePage, useSave } from "@/hooks/useData"
import { useDelayed } from "@/hooks/useDelayed"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { sexAndAge } from "@/lib/campers"
import { count, fullName, time } from "@/lib/format"
import type { Camp, CamperRow, Overview } from "@/lib/types"

const REFRESH_MS = 30_000
const PER_PAGE = 10
const LETTERS_NEEDED = 2
const LATEST = 5

type Mark = (camper: CamperRow, arrived: boolean) => void
interface Marking {
  mark: Mark
  /** The camper being saved, so only their button waits. */
  busyId?: string
}

/** Type, scan or press Enter, check in, and the box is ready for the next person. */
export function DeskPage() {
  const box = useRef<HTMLInputElement>(null)
  const [text, setText] = useState("")
  // A scan or Enter is looked up at once; otherwise the words are looked up when typing pauses
  const [sent, setSent] = useState({ text: "", isScan: false })
  const [latest, setLatest] = useState<CamperRow[]>([])
  const typed = useDelayed(text.trim())
  const search = sent.text || (text.trim().length >= LETTERS_NEEDED ? typed : "")
  const isBehind = !sent.text && typed !== text.trim()

  const type = (value: string) => {
    setText(value)
    setSent({ text: "", isScan: false })
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) return
    setSent({ text: text.trim(), isScan: false })
    // The next scan or name replaces this one
    box.current?.select()
  }
  const scan = (card: string) => {
    setText("")
    setSent({ text: card, isScan: true })
  }
  const saving = useMark((camper, arrived) => {
    setLatest((now) => [...(arrived ? [camper] : []), ...now.filter((one) => one.id !== camper.id)].slice(0, LATEST))
    type("")
    // After a scan the next person is scanned too, so the phone keyboard stays away
    if (!sent.isScan) box.current?.focus()
  })
  const found = search.length > 0 && <Found key={search} search={search} isBehind={isBehind} {...saving} />
  return (
    <Page title="Check-in desk">
      <SectionTabs section="people" />
      <Columns
        main={<>
          {sent.isScan && found}
          <Card title="Find a camper">
            <form onSubmit={submit} className="flex items-end gap-3">
              <SearchField ref={box} className="flex-1" label="Code, name or phone" placeholder="For example ROB693" value={text} onChange={type} />
              <Button type="submit">Find</Button>
            </form>
            <Scanner onScan={scan} />
          </Card>
          {!sent.isScan && found}
        </>}
        side={<><Progress /><JustArrived campers={latest} {...saving} /></>}
      />
    </Page>
  )
}

function useMark(onDone: Mark): Marking {
  const save = useSave(({ camper, arrived }: { camper: CamperRow; arrived: boolean }) => api.patch(`/camps/registrations/${camper.id}/checkin`, { has_checked_in: arrived }), {
    done: (_, { camper, arrived }) => (arrived ? `${fullName(camper)} is checked in` : `${fullName(camper)} is no longer checked in`),
    onDone: (_, { camper, arrived }) => onDone(camper, arrived),
  })
  return { mark: (camper, arrived) => save.mutate({ camper, arrived }), busyId: save.isPending ? save.variables.camper.id : undefined }
}

function Found({ search, isBehind, ...saving }: { search: string; isBehind: boolean } & Marking) {
  const camp = useCamp()
  const [church, setChurch] = useState("")
  const [page, setPage] = useState(1)
  const found = usePage<CamperRow>(`${camp.api}/desk`, { q: search, page, per_page: PER_PAGE, ...(church && { church_id: church }) })
  // Nobody can be checked in from a list that is about to change
  const isOld = isBehind || found.isPlaceholderData
  return (
    <div inert={isOld} className={isOld ? "opacity-50" : ""}>
      <Load from={found}>
        {({ data, pagination }) => {
          if (pagination.total === 0 && !church) return <NotFound search={search} />
          if (pagination.total === 1 && !church) return <ArrivalCard camper={data[0]} {...saving} />
          return (
            <Card title={count(pagination.total, "person matches", "people match")}>
              <ChurchSelect
                value={church}
                onChange={(id) => {
                  setChurch(id)
                  setPage(1)
                }}
              />
              {data.map((camper) => <Match key={camper.id} camper={camper} {...saving} />)}
              <Pager page={page} perPage={PER_PAGE} total={pagination.total} onPage={setPage} />
            </Card>
          )
        }}
      </Load>
    </div>
  )
}

function NotFound({ search }: { search: string }) {
  const camp = useCamp()
  const add = camp.can(["registrations"]) && <ButtonLink kind="line" to={camp.to("people/new")}>Add a camper</ButtonLink>
  return <Card><Empty title="No camper found" action={add}>{search.startsWith("{") || search.includes("://") ? "That card is not from this camp." : `Nobody here matches "${search}".`}</Empty></Card>
}

/** Many people share a name, so each line has what tells them apart. */
function Match({ camper, ...saving }: { camper: CamperRow } & Marking) {
  const camp = useCamp()
  return (
    <Row end={camper.has_checked_in ? <ArrivalBadge camper={camper} /> : <ArrivalButton camper={camper} {...saving} />}>
      <Link to={camp.to(`people/${camper.id}`)} className="block font-semibold hover:underline">{fullName(camper)}</Link>
      <div className="text-[13px] text-sub">{camper.camper_code}, {sexAndAge(camper)}, {camper.church_name}</div>
      {camper.outstanding_balance > 0 && <BalanceBadge camper={camper} />}
    </Row>
  )
}

function useMustPay(camper: CamperRow) {
  const settings = useGet<Camp>(useCamp().api)
  return camper.outstanding_balance > 0 && !camper.has_checked_in && settings.data?.allow_unpaid_checkin === false
}

function ArrivalButton({ camper, mark, busyId, big }: { camper: CamperRow; big?: boolean } & Marking) {
  const mustPay = useMustPay(camper)
  const busy = busyId === camper.id
  if (camper.status !== "registered") return big ? null : <ArrivalBadge camper={camper} />
  if (camper.has_checked_in) return <Button kind="quiet" icon={Undo2} busy={busy} onClick={() => mark(camper, false)}>Undo</Button>
  return <Button big={big} icon={Check} aria-label={big ? undefined : `Check in ${fullName(camper)}`} busy={busy} disabled={mustPay} onClick={() => mark(camper, true)}>Check in</Button>
}

function ArrivalCard({ camper, ...saving }: { camper: CamperRow } & Marking) {
  const camp = useCamp()
  const mustPay = useMustPay(camper)
  const button = <ArrivalButton camper={camper} big {...saving} />
  return (
    <Card title={fullName(camper)} action={<ArrivalBadge camper={camper} />}>
      <Facts items={[["Code", camper.camper_code], ["Church", camper.church_name], ["Details", sexAndAge(camper)], ["Category", camper.category_name], ["Room", camper.room ?? "Not assigned"], ["Payment", <BalanceBadge camper={camper} />]]} />
      {mustPay && <Notice tone="warn">This camp checks in paid campers only.</Notice>}
      {camper.has_checked_in ? <Row end={button}>{camper.checked_in_at ? `Arrived at ${time(camper.checked_in_at)}` : "Arrived"}</Row> : button}
      <ButtonLink kind="quiet" to={camp.to(`people/${camper.id}`)}>Open full record</ButtonLink>
    </Card>
  )
}

function JustArrived({ campers, mark, busyId }: { campers: CamperRow[] } & Marking) {
  if (campers.length === 0) return null
  return (
    <Card title="Just checked in">
      {campers.map((camper) => (
        <Row key={camper.id} end={<Button kind="quiet" icon={Undo2} aria-label={`Undo ${fullName(camper)}`} busy={busyId === camper.id} onClick={() => mark(camper, false)}>Undo</Button>}>
          <div className="font-semibold">{fullName(camper)}</div>
          <div className="text-[13px] text-sub">{camper.camper_code}, {camper.room ?? "No room yet"}</div>
        </Row>
      ))}
    </Card>
  )
}

function Progress() {
  const camp = useCamp()
  const overview = useGet<Overview>(`${camp.api}/overview`, { every: REFRESH_MS })
  return (
    <Card title="Arrivals">
      <Load from={overview}>{(data) => <Bar label="Arrived" value={`${data.checked_in} of ${data.registered}`} part={data.checked_in} whole={data.registered} />}</Load>
      <Hint>A whole church arriving? <Link className="font-semibold underline" to={camp.to("people/churches")}>Check them in together</Link>.</Hint>
    </Card>
  )
}
