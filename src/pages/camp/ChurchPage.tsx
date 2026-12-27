import { useState } from "react"
import { useParams } from "react-router-dom"
import { CamperTicks } from "@/components/CamperTicks"
import { CheckInMany } from "@/components/CheckInMany"
import { ChosenBar } from "@/components/ChooseMany"
import { Page } from "@/components/layout/Page"
import { Bar, Card, Choices } from "@/components/ui/kit"
import { useChosen } from "@/hooks/useChosen"
import { useGet } from "@/hooks/useData"
import { useCamp } from "@/lib/camp"
import type { CamperRow, ChurchProgress } from "@/lib/types"

type View = "expected" | "arrived"

/** One church's campers, to check in as they get off the bus. */
export function ChurchPage() {
  const { churchId = "" } = useParams()
  const camp = useCamp()
  const [view, setView] = useState<View>("expected")
  const chosen = useChosen<CamperRow>()
  const church = useGet<ChurchProgress[]>(`${camp.api}/churches/progress`).data?.find((one) => one.id === churchId)
  const change = (next: View) => {
    chosen.clear()
    setView(next)
  }
  return (
    <Page title={church?.name ?? "Church"} back={{ to: camp.to("people/churches"), label: "By church" }}>
      {church && <Card><Bar label="Arrived" value={`${church.arrived} of ${church.registered}`} part={church.arrived} whole={church.registered} /></Card>}
      <Choices label="Show" options={[["expected", "Still to come"], ["arrived", "Arrived"]]} value={view} onChange={change} />
      <CamperTicks
        key={view} title={view === "expected" ? "Still to come" : "Arrived"} chosen={chosen}
        filters={{ church_id: churchId, checked_in: view === "arrived" }}
        empty={view === "expected" ? "Everyone from this church is here" : "Nobody from this church is here yet"}
      />
      <ChosenBar chosen={chosen}><CheckInMany chosen={chosen} undo={view === "arrived"} /></ChosenBar>
    </Page>
  )
}
