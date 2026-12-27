import { Check, Undo2 } from "lucide-react"
import { useState } from "react"
import { CodeBox } from "@/components/CodeBox"
import { Scanner } from "@/components/Scanner"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { ArrivalBadge, BalanceBadge, CamperName } from "@/components/people"
import { Button, ButtonLink } from "@/components/ui/button"
import { Bar, Card, Columns, Empty, Facts, Hint, Load, Notice, Row } from "@/components/ui/kit"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { sexAndAge } from "@/lib/campers"
import { fullName, time } from "@/lib/format"
import type { Camp, CamperRow, Overview } from "@/lib/types"

const REFRESH_MS = 30_000

export function DeskPage() {
  const camp = useCamp()
  const [search, setSearch] = useState("")
  const found = useGet<CamperRow[]>(`${camp.api}/desk`, { params: { q: search }, enabled: Boolean(search) })
  return (
    <Page title="Check-in desk">
      <SectionTabs section="people" />
      <Columns
        main={<>
          <Card title="Find a camper">
            <CodeBox label="Code, name or phone" placeholder="For example ROB693" action="Find" busy={found.isFetching} onSubmit={setSearch} />
          </Card>
          {search ? <Load from={found}>{(campers) => <Matches campers={campers} search={search} />}</Load> : <Hint>Scan a camper card, or type a code and press Enter. Press / to jump to the box.</Hint>}
        </>}
        side={<><Card title="Camera"><Scanner onScan={setSearch} /></Card><Progress /></>}
      />
    </Page>
  )
}

function Matches({ campers, search }: { campers: CamperRow[]; search: string }) {
  const camp = useCamp()
  const [chosen, setChosen] = useState<string>()
  const one = campers.length === 1 ? campers[0] : campers.find((camper) => camper.id === chosen)
  if (one) return <ArrivalCard camper={one} />
  if (campers.length === 0) {
    const add = camp.can(["registrations"]) && <ButtonLink kind="line" to={camp.to("people/new")}>Add a camper</ButtonLink>
    return <Card><Empty title="No camper found" action={add}>{search.startsWith("{") || search.includes("://") ? "That card is not from this camp." : `Nobody here matches "${search}".`}</Empty></Card>
  }
  return (
    <Card title={`${campers.length} people match`}>
      {campers.map((camper) => (
        <Row key={camper.id} end={<Button kind="line" aria-label={`Choose ${fullName(camper)}`} onClick={() => setChosen(camper.id)}>Choose</Button>}><CamperName camper={camper} /></Row>
      ))}
    </Card>
  )
}

function ArrivalCard({ camper }: { camper: CamperRow }) {
  const camp = useCamp()
  const settings = useGet<Camp>(camp.api)
  const checkIn = useSave((has_checked_in: boolean) => api.patch(`/camps/registrations/${camper.id}/checkin`, { has_checked_in }), {
    done: (_, arrived) => (arrived ? `${fullName(camper)} is checked in` : `${fullName(camper)} is no longer checked in`),
  })
  const mustPay = camper.outstanding_balance > 0 && settings.data?.allow_unpaid_checkin === false
  return (
    <Card title={fullName(camper)} action={<ArrivalBadge camper={camper} />}>
      <Facts items={[["Code", camper.camper_code], ["Church", camper.church_name], ["Details", sexAndAge(camper)], ["Category", camper.category_name], ["Room", camper.room ?? "Not assigned"], ["Payment", <BalanceBadge camper={camper} />]]} />
      {mustPay && !camper.has_checked_in && <Notice tone="warn">This camp checks in paid campers only.</Notice>}
      {camper.status === "registered" && (camper.has_checked_in
        ? <Row end={<Button kind="quiet" icon={Undo2} busy={checkIn.isPending} onClick={() => checkIn.mutate(false)}>Undo</Button>}>{camper.checked_in_at ? `Arrived at ${time(camper.checked_in_at)}` : "Arrived"}</Row>
        : <Button big icon={Check} busy={checkIn.isPending} disabled={mustPay} onClick={() => checkIn.mutate(true)}>Check in</Button>)}
      <ButtonLink kind="quiet" to={camp.to(`people/${camper.id}`)}>Open full record</ButtonLink>
    </Card>
  )
}

function Progress() {
  const camp = useCamp()
  const overview = useGet<Overview>(`${camp.api}/overview`, { every: REFRESH_MS })
  return (
    <Card title="Arrivals">
      <Load from={overview}>{(data) => <Bar label="Arrived" value={`${data.checked_in} of ${data.registered}`} part={data.checked_in} whole={data.registered} />}</Load>
    </Card>
  )
}
