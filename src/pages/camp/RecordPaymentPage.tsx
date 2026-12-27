import { Check, X } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useNavigate, useSearchParams } from "react-router-dom"
import { CamperSearch } from "@/components/CamperSearch"
import { Page } from "@/components/layout/Page"
import { CamperName } from "@/components/people"
import { Button, IconButton } from "@/components/ui/button"
import { Field, FieldRow, Select } from "@/components/ui/fields"
import { Badge, Card, Columns, Hint, Load, Notice, Problem, Row } from "@/components/ui/kit"
import { useGet, usePage, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { fullName, money } from "@/lib/format"
import { PAY_METHODS, shareOut } from "@/lib/money"
import type { CamperDetail, CamperRow } from "@/lib/types"

const LARGEST_GROUP = 200

/** Opened on its own, or from a camper or a group with their names already filled in. */
export function RecordPaymentPage() {
  const camp = useCamp()
  const [params] = useSearchParams()
  const [camper, group] = [params.get("camper"), params.get("group")]
  return (
    <Page title="Record a payment" back={{ to: camp.to("payments"), label: "Payments" }}>
      {camper ? <ForCamper id={camper} /> : group ? <ForGroup id={group} /> : <PaymentForm start={[]} />}
    </Page>
  )
}

function ForCamper({ id }: { id: string }) {
  const camper = useGet<CamperDetail>(`/camps/registrations/${id}`)
  return <Load from={camper}>{(data) => <PaymentForm start={[data]} />}</Load>
}

function ForGroup({ id }: { id: string }) {
  const camp = useCamp()
  const members = usePage<CamperRow>(`${camp.api}/registrations`, { group_id: id, payment: "owing", per_page: LARGEST_GROUP })
  return <Load from={members}>{({ data }) => <PaymentForm start={data} />}</Load>
}

interface PaymentInput {
  amount: string
  payment_channel: string
}

function PaymentForm({ start }: { start: CamperRow[] }) {
  const camp = useCamp()
  const go = useNavigate()
  const [campers, setCampers] = useState(start)
  const owing = campers.reduce((sum, camper) => sum + Math.max(camper.outstanding_balance, 0), 0)
  const { register, handleSubmit, watch, formState: { errors } } = useForm<PaymentInput>({
    defaultValues: { amount: owing > 0 ? owing.toFixed(2).replace(/\.00$/, "") : "", payment_channel: "cash" },
  })
  const save = useSave((input: PaymentInput) => api.post(`${camp.api}/payments`, { ...input, registration_ids: campers.map((camper) => camper.id) }), {
    done: (_, input) => `${money(input.amount)} recorded`,
    onDone: () => go(camp.to("payments")),
    showsOwnError: true,
  })
  const amount = Number(watch("amount")) || 0
  return (
    <form noValidate onSubmit={handleSubmit((input) => save.mutate(input))}>
      <Columns
        main={<>
          <Card title="Who is this for?">
            <CamperSearch label="Add campers" showsBalance chosen={campers.map((camper) => camper.id)} onAdd={(camper) => setCampers([...campers, camper])} />
            {campers.map((camper) => (
              <Row key={camper.id} end={<>
                <span className="font-semibold">{camper.outstanding_balance > 0 ? `Owes ${money(camper.outstanding_balance)}` : "Paid"}</span>
                <IconButton label={`Remove ${fullName(camper)}`} icon={X} onClick={() => setCampers(campers.filter((one) => one !== camper))} />
              </>}>
                <CamperName camper={camper} />
              </Row>
            ))}
          </Card>
          <Card title="Payment">
            <FieldRow>
              <Field label="Amount received (GHS)" type="number" inputMode="decimal" min="0.01" step="0.01" error={errors.amount} {...register("amount", { required: "Fill this in", min: { value: 0.01, message: "Enter more than zero" } })} />
              <Select label="Method" options={PAY_METHODS} {...register("payment_channel")} />
            </FieldRow>
          </Card>
        </>}
        side={<Card title="How it will be shared"><Sharing amount={amount} campers={campers} /><Problem error={save.error} /><Button type="submit" icon={Check} busy={save.isPending} disabled={campers.length === 0}>Save payment</Button></Card>}
      />
    </form>
  )
}

function Sharing({ amount, campers }: { amount: number; campers: CamperRow[] }) {
  if (campers.length === 0) return <Hint>Add at least one camper.</Hint>
  const { shares, extra } = shareOut(amount, campers)
  const left = shares.reduce((sum, share) => sum + share.owes - share.gets, 0)
  return (
    <>
      {campers.length > 1 && <Hint>Shared by what each camper owes.</Hint>}
      {campers.map((camper, at) => (
        <Row key={camper.id} end={<Badge tone={shares[at].gets < shares[at].owes ? "warn" : "ok"}>{money(shares[at].gets)} of {money(shares[at].owes)}</Badge>}>{fullName(camper)}</Row>
      ))}
      <Row end={<b>{money(left)}</b>}>Still owing after this</Row>
      {extra > 0 && <Notice tone="warn">{money(extra)} is more than they owe. It is recorded as extra income.</Notice>}
      <Hint>Each camper gets a receipt by text.</Hint>
    </>
  )
}
