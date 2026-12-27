import { Check, CircleX, type LucideIcon, TriangleAlert, Undo2 } from "lucide-react"
import { useParams } from "react-router-dom"
import { CodeBox } from "@/components/CodeBox"
import { Scanner } from "@/components/Scanner"
import { Page } from "@/components/layout/Page"
import { IconButton } from "@/components/ui/button"
import { Bar, Card, Columns, Hint, Load, Row } from "@/components/ui/kit"
import { TONES, type Tone } from "@/components/ui/tones"
import { useGet, usePage, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { fullName, sentence, time } from "@/lib/format"
import type { Meal, Plate, ServeResult } from "@/lib/types"
import { cn } from "@/lib/utils"

const RESULTS: Record<ServeResult["result"], { title: string; tone: Tone; icon: LucideIcon }> = {
  served: { title: "Serve", tone: "ok", icon: Check },
  already_served: { title: "Already served", tone: "bad", icon: CircleX },
  none_left: { title: "No plates left", tone: "bad", icon: CircleX },
  not_registered: { title: "Not registered", tone: "bad", icon: CircleX },
  unknown: { title: "Not found", tone: "warn", icon: TriangleAlert },
}
const LATEST = 10

/** One person after another: scan or type, see a big answer, carry on. */
export function ServePage() {
  const { mealId = "" } = useParams()
  const camp = useCamp()
  const meals = useGet<Meal[]>(`${camp.api}/meals`)
  const serve = useSave((text: string) => api.post<ServeResult>(`${camp.api}/meals/serve`, { food_id: mealId, text }))
  const meal = meals.data?.find((one) => one.id === mealId)
  return (
    <Page title={meal ? `${sentence(meal.category)}: ${meal.name}` : "Serve a meal"} back={{ to: camp.to("meals"), label: "Meals" }}>
      <Columns
        main={<>
          <div aria-live="assertive">{serve.data && <Answer key={serve.submittedAt} answer={serve.data} />}</div>
          <Card title="Next person">
            <CodeBox label="Camper code" placeholder="For example ROB693" action="Serve" busy={serve.isPending} onSubmit={(text) => serve.mutate(text)} />
            <Scanner onScan={(text) => serve.mutate(text)} />
          </Card>
        </>}
        side={<>
          {meal && <Card title="Plates"><Bar label={`${meal.served} served`} value={`${meal.left} left`} part={meal.served} whole={meal.quantity} /></Card>}
          <LatestPlates mealId={mealId} />
        </>}
      />
    </Page>
  )
}

function Answer({ answer }: { answer: ServeResult }) {
  const { title, tone, icon: Icon } = RESULTS[answer.result]
  return (
    <div className={cn("flex items-center gap-4 rounded-card p-6 motion-safe:animate-in motion-safe:fade-in", TONES[tone])}>
      <Icon size={56} aria-hidden className="flex-none" />
      <div>
        <div className="text-[28px] font-extrabold leading-tight">{title}</div>
        <div className="text-lg">{answer.camper ? `${fullName(answer.camper)}, code ${answer.camper.camper_code}` : "No camper here has that code"}</div>
      </div>
    </div>
  )
}

function LatestPlates({ mealId }: { mealId: string }) {
  const camp = useCamp()
  const plates = usePage<Plate>(`${camp.api}/meals/${mealId}/served`, { per_page: LATEST })
  const undo = useSave((id: string) => api.remove(`/camps/food-allocations/${id}`), { done: "That plate no longer counts" })
  return (
    <Card title="Just served">
      <Load from={plates}>
        {({ data }) => (data.length === 0 ? <Hint>Nobody yet.</Hint> : data.map((plate) => (
          <Row key={plate.id} end={<IconButton label={`Undo ${plate.camper_name}`} icon={Undo2} disabled={undo.isPending} onClick={() => undo.mutate(plate.id)} />}>
            <div className="font-semibold">{plate.camper_name}</div>
            <div className="text-[13px] text-sub">Code {plate.camper_code}, {time(plate.served_at)}</div>
          </Row>
        )))}
      </Load>
    </Card>
  )
}
