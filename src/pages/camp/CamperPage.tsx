import { Banknote, BedDouble, Check, IdCard, Mail, Pencil, Undo2, X } from "lucide-react"
import { useState } from "react"
import { useParams } from "react-router-dom"
import { History } from "@/components/History"
import { VoidPayment } from "@/components/VoidPayment"
import { Page } from "@/components/layout/Page"
import { ArrivalBadge } from "@/components/people"
import { Button, ButtonLink } from "@/components/ui/button"
import { Confirm } from "@/components/ui/dialog"
import { Badge, Card, Columns, Facts, Hint, Load, Notice, Row } from "@/components/ui/kit"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { answerText, sexAndAge } from "@/lib/campers"
import { emailCard, saveCardsPdf } from "@/lib/cards"
import { day, dayAndTime, fullName, method, money } from "@/lib/format"
import type { CamperDetail, HistoryEntry, Payment } from "@/lib/types"

export function CamperPage() {
  const { camperId = "" } = useParams()
  const camp = useCamp()
  const camper = useGet<CamperDetail>(`/camps/registrations/${camperId}`)
  const back = camp.can(["registrations"]) ? { to: camp.to("people"), label: "Registrations" } : undefined
  const canEdit = camper.data && camper.data.status !== "cancelled" && camp.can(["registrations"])
  return (
    <Page
      title={camper.data ? fullName(camper.data) : "Camper"}
      back={back}
      actions={camper.data && <>
        {canEdit && <ButtonLink kind="line" icon={Pencil} to={camp.to(`people/${camperId}/edit`)}>Edit</ButtonLink>}
        <CheckIn camper={camper.data} />
      </>}
    >
      <Load from={camper}>
        {(data) => (
          <>
            <Standing camper={data} />
            <Columns
              main={<><Details camper={data} />{camp.can(["payments"]) && <Payments camper={data} />}</>}
              side={<><RoomCard camper={data} /><CardCard camper={data} />{camp.is_manager && <Changes camperId={data.id} />}<CancelCard camper={data} /></>}
            />
          </>
        )}
      </Load>
    </Page>
  )
}

function CheckIn({ camper }: { camper: CamperDetail }) {
  const camp = useCamp()
  const save = useSave((has_checked_in: boolean) => api.patch(`/camps/registrations/${camper.id}/checkin`, { has_checked_in }), {
    done: (_, arrived) => (arrived ? "Checked in" : "Check-in undone"),
  })
  if (camper.status !== "registered" || !camp.can(["registrations", "check_in"])) return null
  return camper.has_checked_in
    ? <Button kind="quiet" icon={Undo2} busy={save.isPending} onClick={() => save.mutate(false)}>Undo check-in</Button>
    : <Button icon={Check} busy={save.isPending} onClick={() => save.mutate(true)}>Check in</Button>
}

/** Shown when the registration is waiting or cancelled, with the way forward. */
function Standing({ camper }: { camper: CamperDetail }) {
  const camp = useCamp()
  const isPending = camper.status === "pending"
  const save = useSave(() => api.post(`/camps/registrations/${camper.id}/${isPending ? "approve" : "restore"}`), {
    done: isPending ? "Approved. We have sent them their code." : "The registration is back",
  })
  if (camper.status === "registered") return null
  const button = camp.can(["registrations"]) && <Button busy={save.isPending} onClick={() => save.mutate()}>{isPending ? "Approve" : "Bring back"}</Button>
  return (
    <Notice tone={isPending ? "warn" : "bad"} action={button}>
      {isPending ? "Waiting for approval. They do not have their camper code yet." : "This registration is cancelled. Their record and payments are kept."}
    </Notice>
  )
}

function Details({ camper }: { camper: CamperDetail }) {
  return (
    <Card title="Details" action={<ArrivalBadge camper={camper} />}>
      <Facts items={[
        ["Camper code", camper.camper_code],
        ["Sex and age", sexAndAge(camper)],
        ["Category", camper.category_name],
        ["Church", camper.church_name],
        ["Phone", camper.phone_number],
        ["Email", camper.email],
        ["Emergency contact", `${camper.emergency_contact_name}, ${camper.emergency_contact_phone}`],
        ["Registered", `${day(camper.registration_date)}${camper.link_name ? `, ${camper.link_name}` : ""}`],
        ...(camper.group_name ? [["Group", camper.group_name] as [string, string]] : []),
        ...(camper.checked_in_at ? [["Arrived", `${dayAndTime(camper.checked_in_at)}${camper.checked_in_by_name ? `, by ${camper.checked_in_by_name}` : ""}`] as [string, string]] : []),
        ...camper.answers.map(({ question, answer }): [string, string] => [question, answerText(answer)]),
      ]} />
    </Card>
  )
}

function Payments({ camper }: { camper: CamperDetail }) {
  const camp = useCamp()
  const [voiding, setVoiding] = useState<Payment>()
  const payments = useGet<Payment[]>(`${camp.api}/payments`)
  const owes = camper.outstanding_balance
  const record = owes > 0 && camper.status !== "cancelled" && <ButtonLink icon={Banknote} to={camp.to(`payments/new?camper=${camper.id}`)}>Record payment</ButtonLink>
  return (
    <Card title="Payments" action={record}>
      <Notice tone={owes > 0 ? "warn" : "ok"} icon={owes > 0 ? Banknote : Check}>
        {owes > 0 ? `${money(owes)} still owing of ${money(camper.total_amount)}` : `All ${money(camper.total_amount)} paid`}
      </Notice>
      <Load from={payments}>
        {(rows) => rows.filter((one) => one.registrations.some((person) => person.id === camper.id)).map((one) => (
          <Row key={one.id} end={one.is_void ? <Badge tone="bad" icon={X}>Void</Badge> : <Button kind="danger" aria-label={`Void ${money(one.amount)} from ${day(one.payment_date)}`} onClick={() => setVoiding(one)}>Void</Button>}>
            <div className="font-semibold">{money(one.amount)}, {method(one.payment_channel)}</div>
            <div className="text-[13px] text-sub">{day(one.payment_date)}, {one.payment_reference}, taken by {one.recorded_by}{one.void_reason && `. Void: ${one.void_reason}`}</div>
          </Row>
        ))}
      </Load>
      {voiding && <VoidPayment payment={voiding} onClose={() => setVoiding(undefined)} />}
    </Card>
  )
}

function RoomCard({ camper }: { camper: CamperDetail }) {
  const camp = useCamp()
  return (
    <Card title="Room">
      <p>{camper.room ?? "Not assigned yet"}</p>
      {!camper.room && camper.status === "registered" && camp.can(["room_allocations"]) && <ButtonLink kind="line" icon={BedDouble} to={camp.to(`rooms/assign?camper=${camper.id}&sex=${camper.sex}`)}>Assign a room</ButtonLink>}
    </Card>
  )
}

function CardCard({ camper }: { camper: CamperDetail }) {
  const camp = useCamp()
  const print = useSave(() => saveCardsPdf(camp.name, [camper]), { done: "The card is in your downloads" })
  const email = useSave(() => emailCard(camp.name, camper), { done: `Card sent to ${camper.email}` })
  if (camper.status !== "registered" || !camp.can(["registrations"])) return null
  return (
    <Card title="Camper card">
      <Hint>The card has a QR code for check-in and meals.</Hint>
      <Button kind="line" icon={IdCard} busy={print.isPending} onClick={() => print.mutate()}>Print card</Button>
      {camper.email && <Button kind="line" icon={Mail} busy={email.isPending} onClick={() => email.mutate()}>Email card</Button>}
    </Card>
  )
}

function Changes({ camperId }: { camperId: string }) {
  const camp = useCamp()
  const history = useGet<HistoryEntry[]>(`${camp.api}/history`)
  const mine = history.data?.filter((entry) => entry.subject_id === camperId)
  return mine?.length ? <Card title="History"><History entries={mine} /></Card> : null
}

function CancelCard({ camper }: { camper: CamperDetail }) {
  const camp = useCamp()
  const [isAsking, setAsking] = useState(false)
  const cancel = useSave((reason: string) => api.post(`/camps/registrations/${camper.id}/cancel`, { reason: reason || null }), {
    done: "The registration is cancelled", onDone: () => setAsking(false), showsOwnError: true,
  })
  if (camper.status === "cancelled" || !camp.can(["registrations"])) return null
  return (
    <>
      <Button kind="danger" icon={X} onClick={() => setAsking(true)}>Cancel registration</Button>
      {isAsking && (
        <Confirm title={`Cancel ${fullName(camper)}'s registration?`} action="Cancel registration" reason="optional" save={cancel} onClose={() => setAsking(false)}>
          Their place and bed are freed and we tell them. {camper.total_payments > 0 && `They have paid ${money(camper.total_payments)}; giving it back is up to you. `}You can bring the registration back later.
        </Confirm>
      )}
    </>
  )
}
