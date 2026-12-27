import { Plus } from "lucide-react"
import { useState } from "react"
import { Page } from "@/components/layout/Page"
import { ButtonLink } from "@/components/ui/button"
import { Badge, Bar, Card, Choices, Empty, Hint, Load } from "@/components/ui/kit"
import type { Tone } from "@/components/ui/tones"
import { useGet } from "@/hooks/useData"
import { campPath, firstPage } from "@/lib/access"
import { managedOrganisation, useUser } from "@/lib/auth"
import { type CampState, campState } from "@/lib/camp-form"
import { dayRange, today } from "@/lib/format"
import type { Camp } from "@/lib/types"

type View = "current" | "past" | "all"

const STATES: Record<CampState, { label: string; tone: Tone }> = {
  now: { label: "Happening now", tone: "ok" },
  open: { label: "Registration open", tone: "blue" },
  closed: { label: "Registration closed", tone: "grey" },
  past: { label: "Past", tone: "grey" },
}

export function CampsPage() {
  const user = useUser()
  const camps = useGet<Camp[]>("/camps")
  const [view, setView] = useState<View>("current")
  const newCamp = managedOrganisation(user) && <ButtonLink icon={Plus} to="/camps/new">New camp</ButtonLink>
  return (
    <Page title="Camps" actions={newCamp}>
      <Choices label="Show" options={[["current", "Current"], ["past", "Past"], ["all", "All"]]} value={view} onChange={setView} />
      <Load from={camps}>
        {(rows) => {
          const shown = rows.filter((camp) => view === "all" || (campState(camp, today()) === "past") === (view === "past"))
            .sort((one, two) => (view === "past" ? two.start_date.localeCompare(one.start_date) : one.start_date.localeCompare(two.start_date)))
          if (shown.length === 0) return <Card><Empty title={view === "past" ? "No past camps" : "No camps yet"} action={newCamp}>{newCamp ? undefined : "Ask a manager to add you to a camp."}</Empty></Card>
          return <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{shown.map((camp) => <CampCard key={camp.id} camp={camp} />)}</div>
        }}
      </Load>
    </Page>
  )
}

function CampCard({ camp }: { camp: Camp }) {
  const mine = useUser().camps.find((one) => one.id === camp.id)
  const { label, tone } = STATES[campState(camp, today())]
  const registered = camp.registered ?? 0
  return (
    <Card title={camp.name} action={<Badge tone={tone}>{label}</Badge>}>
      <Hint>{dayRange(camp.start_date, camp.end_date)}, {camp.location}</Hint>
      <Bar label={`${registered} of ${camp.capacity} registered`} part={registered} whole={camp.capacity} />
      <ButtonLink className="mt-auto" aria-label={`Open ${camp.name}`} to={mine ? firstPage(mine) : campPath(camp.id)}>Open camp</ButtonLink>
    </Card>
  )
}
