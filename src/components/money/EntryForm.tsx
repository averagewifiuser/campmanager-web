import { useForm } from "react-hook-form"
import { useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useUser } from "@/lib/auth"
import { useCamp } from "@/lib/camp"
import { today } from "@/lib/format"
import { LEDGER_CATEGORIES, LEDGER_METHODS } from "@/lib/money"
import type { LedgerEntry } from "@/lib/types"
import { FormDialog } from "../ui/dialog"
import { Area, Field, FieldRow, Select } from "../ui/fields"
import { Hint } from "../ui/kit"

interface EntryInput {
  amount: string
  transaction_type: LedgerEntry["transaction_type"]
  transaction_category: string
  date: string
  description: string
  payment_method: string
  received_by: string
  reason: string
}

const TYPES: [string, string][] = [["income", "Money in"], ["expense", "Money out"]]
/** Older rows say "check"; the list says "cheque". */
const tidyMethod = (value: string) => (value === "check" ? "cheque" : value)

/** Add money in or out, or correct an entry and say why. */
export function EntryForm({ entry, onClose }: { entry?: LedgerEntry; onClose: () => void }) {
  const camp = useCamp()
  const { full_name } = useUser()
  const { register, handleSubmit, formState: { errors } } = useForm<EntryInput>({
    defaultValues: entry
      ? { ...entry, amount: String(Number(entry.amount)), date: entry.date.slice(0, 10), payment_method: tidyMethod(entry.payment_method), reason: "" }
      : { transaction_type: "expense", transaction_category: "camp_expense", payment_method: "cash", date: today(), received_by: full_name },
  })
  const save = useSave((input: EntryInput) => {
    const { amount, transaction_type, transaction_category, description, payment_method, received_by, reason } = input
    const details = { amount, transaction_type, transaction_category, description, payment_method, received_by, date: `${input.date}T00:00:00` }
    return entry ? api.put(`/camps/financials/${entry.id}`, { ...details, reason }) : api.post(`${camp.api}/financials`, details)
  }, { done: entry ? "Entry corrected" : "Entry added", onDone: onClose, showsOwnError: true })
  const needed = { required: "Fill this in" }
  return (
    <FormDialog title={entry ? `Correct ${entry.reference_number}` : "Add an entry"} action={entry ? "Save correction" : "Add entry"} save={save} onClose={onClose} onSubmit={handleSubmit((input) => save.mutate(input))}>
      {!entry && <Hint>Camp fees and pledges add themselves here. Use this for everything else.</Hint>}
      {entry?.from_payment && <Hint>A camper payment made this entry. To change the amount, void the payment and record it again.</Hint>}
      <FieldRow>
        <Select label="Type" options={entry?.from_payment ? TYPES.slice(0, 1) : TYPES} {...register("transaction_type")} />
        <Field label="Amount (GHS)" type="number" readOnly={entry?.from_payment} inputMode="decimal" min="0.01" step="0.01" error={errors.amount} {...register("amount", { ...needed, min: { value: 0.01, message: "Enter more than zero" } })} />
      </FieldRow>
      <Field label="What was it for?" error={errors.description} {...register("description", needed)} />
      <FieldRow>
        <Select label="Category" options={LEDGER_CATEGORIES} {...register("transaction_category")} />
        <Select label="Method" options={LEDGER_METHODS} {...register("payment_method")} />
      </FieldRow>
      <FieldRow>
        <Field label="Date" type="date" error={errors.date} {...register("date", needed)} />
        <Field label="Received or paid by" error={errors.received_by} {...register("received_by", needed)} />
      </FieldRow>
      {entry && <Area label="Why? This stays in the history." error={errors.reason} {...register("reason", needed)} />}
    </FormDialog>
  )
}
