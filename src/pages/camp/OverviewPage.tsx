import { Banknote, BedDouble, Check, Link2, type LucideIcon, Users, Utensils } from "lucide-react"
import { type ReactNode, useState } from "react"
import { ShareDialog } from "@/components/ShareDialog"
import { Page } from "@/components/layout/Page"
import { CamperName } from "@/components/people"
import { Button, ButtonLink } from "@/components/ui/button"
import { Badge, Bar, Card, Columns, Empty, Hint, Load, Row, Tile, Tiles } from "@/components/ui/kit"
import { TONES, type Tone } from "@/components/ui/tones"
import { useGet } from "@/hooks/useData"
import type { Needs } from "@/lib/access"
import { useCamp } from "@/lib/camp"
import { places } from "@/lib/campers"
import { count, day, dayRange, money, sentence, time, today, weekday } from "@/lib/format"
import type { Meal, Overview, ProgramSession } from "@/lib/types"

const REFRESH_MS = 60_000

export function OverviewPage() {
  const camp = useCamp()
  const [isSharing, setSharing] = useState(false)
  const overview = useGet<Overview>(`${camp.api}/overview`, { every: REFRESH_MS })
  const share = camp.can(["registrations"]) && <Button icon={Link2} onClick={() => setSharing(true)}>Share registration link</Button>
  return (
    <Page title="Overview" actions={share}>
      <Hint>{dayRange(camp.start_date, camp.end_date)}</Hint>
      <Load from={overview}>
        {(data) => (
          <>
            <Numbers data={data} />
            <Columns main={<><Attention data={data} /><Newest data={data} /></>} side={<><Today data={data} /><QuickActions /></>} />
          </>
        )}
      </Load>
      {isSharing && <ShareDialog onClose={() => setSharing(false)} />}
    </Page>
  )
}

function Numbers({ data }: { data: Overview }) {
  const inBeds = data.registered - data.without_room
  return (
    <Tiles>
      <Tile value={data.registered} label={`registered of ${count(data.capacity, "place")}`} tone="purple" icon={Users} />
      <Tile value={data.checked_in} label="arrived" tone="ok" icon={Check} />
      {data.money && <Tile value={money(data.money.received)} label="collected" tone="teal" icon={Banknote} />}
      <Tile value={Math.max(data.beds - inBeds, 0)} label={`free of ${count(data.beds, "bed")}`} tone="blue" icon={BedDouble} />
    </Tiles>
  )
}

interface Task {
  show: boolean
  needs: Needs
  title: string
  detail: string
  icon: LucideIcon
  tone: Tone
  to: string
  action: string
}

function tasksFrom(data: Overview): Task[] {
  const owing = data.money
  return [
    { show: Boolean(owing?.campers_owing), needs: ["registrations"], title: `${count(owing?.campers_owing ?? 0, "camper")} still owe money`, detail: `${money(owing?.owing)} to collect`, icon: Banknote, tone: "orange", to: "people?payment=owing", action: "See list" },
    { show: data.pending > 0, needs: ["registrations"], title: `${data.pending} waiting for approval`, detail: "They get their code when you approve them", icon: Users, tone: "purple", to: "people?status=pending", action: "Review" },
    { show: data.without_room > 0, needs: ["room_allocations"], title: `${count(data.without_room, "camper")} without a room`, detail: "Assigning a room does not check anyone in", icon: BedDouble, tone: "teal", to: "rooms/assign", action: "Assign rooms" },
    { show: data.waiting > 0, needs: ["registrations"], title: `${data.waiting} on the waitlist`, detail: places(data.places_left), icon: Users, tone: "blue", to: "people/waitlist", action: "Open" },
  ]
}

function Attention({ data }: { data: Overview }) {
  const camp = useCamp()
  const tasks = tasksFrom(data).filter((task) => task.show && camp.can(task.needs))
  return (
    <Card title="Needs attention">
      {tasks.length === 0 && <Empty title="Nothing needs you right now" />}
      {tasks.map(({ title, detail, icon: Icon, tone, to, action }) => (
        <Row key={title} end={<ButtonLink kind="line" to={camp.to(to)}>{action}</ButtonLink>}>
          <div className="flex items-center gap-3">
            <span className={`hidden h-[38px] w-[38px] flex-none items-center justify-center rounded-full sm:flex ${TONES[tone]}`}><Icon size={20} aria-hidden /></span>
            <div>
              <div className="text-[15px] font-semibold">{title}</div>
              <div className="text-[13px] text-sub">{detail}</div>
            </div>
          </div>
        </Row>
      ))}
    </Card>
  )
}

function Newest({ data }: { data: Overview }) {
  const camp = useCamp()
  if (!camp.can(["registrations"]) || data.newest.length === 0) return null
  return (
    <Card title="Newest registrations" action={<ButtonLink kind="line" to={camp.to("people")}>See all</ButtonLink>}>
      <Bar label="Places filled" value={`${data.registered} of ${data.capacity}, from ${count(data.churches, "church", "churches")}`} part={data.registered} whole={data.capacity} />
      {data.newest.map((camper) => (
        <Row key={camper.id} end={<span className="text-[13px] text-sub">{day(camper.registration_date)}</span>}><CamperName camper={camper} /></Row>
      ))}
    </Card>
  )
}

interface Moment {
  key: string
  at: string
  title: string
  detail: string
  badge?: ReactNode
}

function moments(sessions: ProgramSession[], now = new Date()): Moment[] {
  const upcoming = sessions.find((one) => new Date(one.starts_at) > now)
  return sessions.map((one) => {
    const isNow = new Date(one.starts_at) <= now && now < new Date(one.ends_at)
    const badge = isNow ? <Badge tone="ok">Now</Badge> : one === upcoming && one.starts_at.startsWith(today()) && <Badge tone="blue">Next</Badge>
    return { key: one.id, at: time(one.starts_at), title: one.title, detail: one.venue ?? sentence(one.kind), badge }
  })
}

function Today({ data }: { data: Overview }) {
  return (
    <Card title={weekday(data.day)}>
      {data.sessions.length + data.meals.length === 0 && <Hint>Nothing is planned for this day yet.</Hint>}
      {moments(data.sessions).map((one) => (
        <Row key={one.key} end={one.badge || undefined}>
          <span className="font-extrabold">{one.at}</span> {one.title}
          <div className="text-[13px] text-sub">{one.detail}</div>
        </Row>
      ))}
      {data.meals.map((meal) => <MealProgress key={meal.id} meal={meal} arrived={data.checked_in} />)}
    </Card>
  )
}

function MealProgress({ meal, arrived }: { meal: Meal; arrived: number }) {
  return <Bar label={`${sentence(meal.category)}: ${meal.name}`} value={`${meal.served} served, ${meal.left} left`} part={meal.served} whole={arrived || meal.quantity} className="bg-[#A04A00]" />
}

function QuickActions() {
  const camp = useCamp()
  const actions: { needs: Needs; to: string; label: string; icon: LucideIcon }[] = [
    { needs: ["registrations", "check_in"], to: "people/desk", label: "Check someone in", icon: Check },
    { needs: ["food_allocations"], to: "meals", label: "Serve a meal", icon: Utensils },
    { needs: ["payments"], to: "payments/new", label: "Record a payment", icon: Banknote },
  ]
  const open = actions.filter((action) => camp.can(action.needs))
  if (open.length === 0) return null
  return (
    <Card title="Quick actions">
      {open.map((action) => <ButtonLink key={action.to} to={camp.to(action.to)} icon={action.icon}>{action.label}</ButtonLink>)}
    </Card>
  )
}
