import { useQueryClient } from "@tanstack/react-query"
import { Banknote, Check, LogOut, Pencil } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { ProgramList } from "@/components/ProgramList"
import { PublicPage, PublicTitle } from "@/components/layout/PublicPage"
import { Button, ButtonLink } from "@/components/ui/button"
import { Badge, Card, Facts, Load, Notice, Row } from "@/components/ui/kit"
import { usePublicGet } from "@/hooks/useData"
import { useMine } from "@/hooks/useMine"
import { camperSession } from "@/lib/api"
import { day, dayRange, fullName, method, money } from "@/lib/format"
import type { MyRegistration } from "@/lib/types"

export function MyRegistrationPage() {
  const go = useNavigate()
  const queries = useQueryClient()
  const mine = useMine()
  const camp = mine.data?.camp
  const leave = () => {
    camperSession.clear()
    queries.clear()
    go("/camper-verification", { replace: true })
  }
  return (
    <PublicPage title={camp?.name ?? "My registration"} detail={camp && `${dayRange(camp.start_date, camp.end_date)}, ${camp.location}`} organisation={camp?.organisation}>
      <Load from={mine}>
        {(data) => (
          <>
            <PublicTitle>{fullName(data)}</PublicTitle>
            <Standing mine={data} />
            {data.status === "registered" && <CamperCard mine={data} />}
            <Money mine={data} />
            <Details mine={data} />
            {data.program.length > 0 && <ProgramList sessions={data.program} />}
          </>
        )}
      </Load>
      <Button kind="quiet" big icon={LogOut} onClick={leave}>Close my registration</Button>
    </PublicPage>
  )
}

function Standing({ mine }: { mine: MyRegistration }) {
  if (mine.status === "cancelled") return <Notice tone="bad">This registration is cancelled. Contact the organisers if that is a mistake.</Notice>
  if (mine.status === "pending") return <Notice tone="warn">The organisers have not approved this registration yet.</Notice>
  return mine.has_checked_in ? <Notice tone="ok" icon={Check}>You are checked in. Enjoy the camp.</Notice> : null
}

function CamperCard({ mine }: { mine: MyRegistration }) {
  const qr = usePublicGet<{ qr_code_base64: string }>(`/register/registration/${mine.id}/qr-code`)
  return (
    <Card title="Camper code">
      <div className="text-center text-4xl font-extrabold tracking-widest">{mine.camper_code}</div>
      <Load from={qr}>{(data) => <img src={`data:image/png;base64,${data.qr_code_base64}`} alt="Your QR code for check-in and meals" className="mx-auto w-full max-w-64" />}</Load>
      <p className="text-center text-sm text-sub">Show this at check-in and at meals.</p>
    </Card>
  )
}

function Money({ mine }: { mine: MyRegistration }) {
  const owes = mine.outstanding_balance
  return (
    <Card title="Payment">
      <Notice tone={owes > 0 ? "warn" : "ok"} icon={owes > 0 ? Banknote : Check}>{owes > 0 ? `${money(owes)} still to pay of ${money(mine.total_amount)}` : "Fully paid"}</Notice>
      {mine.payments.map((one) => (
        <Row key={one.id} end={<b>{money(one.amount)}</b>}>
          <div className="font-semibold">{method(one.payment_channel)}</div>
          <div className="text-[13px] text-sub">{day(one.payment_date)}{one.payment_reference && `, ${one.payment_reference}`}</div>
        </Row>
      ))}
    </Card>
  )
}

function Details({ mine }: { mine: MyRegistration }) {
  const edit = mine.status !== "cancelled" && <ButtonLink kind="line" icon={Pencil} to="/my-registration/edit">Edit</ButtonLink>
  return (
    <Card title="My details" action={edit}>
      <Facts items={[
        ["Room", mine.room ?? <Badge tone="grey">Not assigned yet</Badge>], ["Category", mine.category_name], ["Church", mine.church.name],
        ["Phone", mine.phone_number], ["Email", mine.email], ["Emergency contact", `${mine.emergency_contact_name}, ${mine.emergency_contact_phone}`],
      ]} />
    </Card>
  )
}
