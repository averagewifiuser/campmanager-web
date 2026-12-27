import { Trash2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { day, method, money } from "@/lib/format"
import { PAY_METHODS } from "@/lib/money"
import type { CamperRow, Pledge, PledgePayment } from "@/lib/types"
import { CamperSearch } from "../CamperSearch"
import { CamperName } from "../people"
import { Button, IconButton } from "../ui/button"
import { Confirm, Dialog, FormDialog } from "../ui/dialog"
import { Area, Field, FieldRow, Select } from "../ui/fields"
import { Bar, Hint, Load, Problem, Row } from "../ui/kit"

const AMOUNT = { required: "Fill this in", min: { value: 0.01, message: "Enter more than zero" } }

export function AddPledge({ onClose }: { onClose: () => void }) {
  const camp = useCamp()
  const [camper, setCamper] = useState<CamperRow>()
  const { register, handleSubmit, formState: { errors } } = useForm<{ amount: string; notes: string }>()
  const save = useSave((input: { amount: string; notes: string }) => {
    if (!camper) throw new Error("Choose who is making the pledge")
    return api.post(`${camp.api}/pledges`, { amount: input.amount, camper_id: camper.id, status: "pending", notes: input.notes || null })
  }, { done: "Pledge added", onDone: onClose, showsOwnError: true })
  return (
    <FormDialog title="Add a pledge" action="Add pledge" save={save} onClose={onClose} onSubmit={handleSubmit((input) => save.mutate(input))}>
      {camper
        ? <Row end={<Button kind="quiet" onClick={() => setCamper(undefined)}>Change</Button>}><CamperName camper={camper} /></Row>
        : <CamperSearch label="Who is it from?" chosen={[]} onAdd={setCamper} />}
      <Field label="Amount pledged (GHS)" type="number" inputMode="decimal" step="0.01" error={errors.amount} {...register("amount", AMOUNT)} />
      <Area label="Notes (optional)" {...register("notes")} />
    </FormDialog>
  )
}

/** One pledge: what has come in, and what to do next. */
export function PledgeDialog({ pledge, onClose }: { pledge: Pledge; onClose: () => void }) {
  const [asking, setAsking] = useState<"cancel" | "delete">()
  const status = useSave((next: Pledge["status"]) => api.patch(`/camps/pledges/${pledge.id}/status`, { status: next }), { done: "Pledge updated", onDone: () => setAsking((now) => (now === "cancel" ? undefined : now)) })
  const remove = useSave(() => api.remove(`/camps/pledges/${pledge.id}`), { done: "Pledge deleted", onDone: onClose, showsOwnError: true })
  if (asking === "cancel") {
    return <Confirm title={`Cancel ${pledge.camper_name}'s pledge?`} action="Cancel pledge" save={{ ...status, mutate: () => status.mutate("cancelled") }} onClose={() => setAsking(undefined)}>Money already received stays in the ledger. You can open the pledge again later.</Confirm>
  }
  if (asking === "delete") {
    return <Confirm title={`Delete ${pledge.camper_name}'s pledge?`} action="Delete pledge" save={{ ...remove, mutate: () => remove.mutate() }} onClose={() => setAsking(undefined)}>Only delete a pledge added by mistake.</Confirm>
  }
  const received = Number(pledge.fulfilled_amount)
  return (
    <Dialog title={`Pledge from ${pledge.camper_name}`} onClose={onClose}>
      <Bar label={`${money(received)} received`} value={`of ${money(pledge.amount)}`} part={received} whole={Number(pledge.amount)} />
      {pledge.notes && <Hint>{pledge.notes}</Hint>}
      <Received pledge={pledge} />
      {pledge.status === "pending" && <Receive pledge={pledge} />}
      <div className="flex flex-wrap gap-3 border-t border-hair pt-4">
        {pledge.status === "pending" && <Button kind="danger" onClick={() => setAsking("cancel")}>Cancel pledge</Button>}
        {pledge.status === "cancelled" && <Button busy={status.isPending} onClick={() => status.mutate("pending")}>Open it again</Button>}
        {received === 0 && <Button kind="danger" icon={Trash2} onClick={() => setAsking("delete")}>Delete</Button>}
      </div>
    </Dialog>
  )
}

function Received({ pledge }: { pledge: Pledge }) {
  const payments = useGet<PledgePayment[]>(`/camps/pledges/${pledge.id}/fulfillments`)
  const [removing, setRemoving] = useState<PledgePayment>()
  const remove = useSave(() => api.remove(`/camps/pledge-fulfillments/${removing!.id}`), { done: "That payment no longer counts", onDone: () => setRemoving(undefined), showsOwnError: true })
  return (
    <Load from={payments}>
      {(rows) => (
        <>
          {rows.map((one) => (
            <Row key={one.id} end={<IconButton label={`Remove ${money(one.amount)} from ${day(one.fulfillment_date)}`} icon={Trash2} onClick={() => setRemoving(one)} />}>
              <div className="font-semibold">{money(one.amount)}, {method(one.payment_method)}</div>
              <div className="text-[13px] text-sub">{day(one.fulfillment_date)}{one.reference_number && `, ${one.reference_number}`}</div>
            </Row>
          ))}
          {removing && (
            <Confirm title={`Remove ${money(removing.amount)}?`} action="Remove payment" save={{ ...remove, mutate: () => remove.mutate() }} onClose={() => setRemoving(undefined)}>
              Use this for money recorded by mistake. The ledger keeps the first entry and adds one that takes it back.
            </Confirm>
          )}
        </>
      )}
    </Load>
  )
}

interface ReceiveInput {
  amount: string
  payment_method: string
  reference_number: string
}

function Receive({ pledge }: { pledge: Pledge }) {
  const left = Number(pledge.outstanding_balance)
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ReceiveInput>({ defaultValues: { payment_method: "cash" } })
  const save = useSave((input: ReceiveInput) => api.post(`/camps/pledges/${pledge.id}/fulfillments`, { ...input, reference_number: input.reference_number || null }), {
    done: (_, input) => `${money(input.amount)} received`, onDone: () => reset(), showsOwnError: true,
  })
  return (
    <form noValidate onSubmit={handleSubmit((input) => save.mutate(input))} className="flex flex-col gap-3 rounded-xl bg-page p-4">
      <h3 className="font-extrabold">Record money received</h3>
      <FieldRow>
        <Field label="Amount (GHS)" hint={`${money(left)} to come`} type="number" inputMode="decimal" step="0.01" error={errors.amount} {...register("amount", { ...AMOUNT, max: { value: left, message: `Only ${money(left)} is left` } })} />
        <Select label="Method" options={PAY_METHODS} {...register("payment_method")} />
      </FieldRow>
      <Field label="Reference (optional)" {...register("reference_number")} />
      <Problem error={save.error} />
      <Button type="submit" busy={save.isPending} className="self-start">Record</Button>
    </form>
  )
}

