import { Check, Pencil, Plus, Trash2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { useSave } from "@/hooks/useData"
import { publicApi } from "@/lib/api"
import { count, fullName, money } from "@/lib/format"
import type { Receipt, SignUpForm } from "@/lib/types"
import { PublicTitle } from "../layout/PublicPage"
import { PHONE, type PersonInput, detailsFrom } from "../person-form"
import { Button, IconButton } from "../ui/button"
import { Field } from "../ui/fields"
import { Card, Hint, Person, Problem, Row } from "../ui/kit"

interface Props {
  form: SignUpForm
  door: string
  offer?: string
  people: PersonInput[]
  onEdit: (at: number) => void
  onAdd: () => void
  onRemove: (at: number) => void
  onDone: (receipt: Receipt) => void
}

interface PayerInput {
  payer_name: string
  payer_phone: string
  group_name: string
}

/** Everyone on this registration and what it costs, before anything is sent. */
export function Review({ form, door, offer, people, onEdit, onAdd, onRemove, onDone }: Props) {
  const isGroup = people.length > 1
  const { register, handleSubmit, formState: { errors } } = useForm<PayerInput>({
    defaultValues: { payer_name: fullName(people[0]), payer_phone: people[0].phone_number, group_name: "" },
  })
  const save = useSave((payer: PayerInput) => publicApi.post<Receipt>(`/register/${door}`, {
    people: people.map(detailsFrom), ...(offer && { offer }),
    ...(isGroup && { payer_name: payer.payer_name, payer_phone: payer.payer_phone, group_name: payer.group_name || null }),
  }), { onDone, showsOwnError: true, keepsPage: true })
  const categoryOf = (person: PersonInput) => form.categories.find((one) => one.id === person.category_id)
  const total = people.reduce((sum, person) => sum + Number(categoryOf(person)?.price ?? 0), 0)
  return (
    <form noValidate onSubmit={handleSubmit((payer) => save.mutate(payer))} className="flex flex-col gap-4">
      <PublicTitle>{isGroup ? "Your group" : "Check and register"}</PublicTitle>
      {isGroup && <Hint>One person pays. Everyone gets their own code.</Hint>}
      <Card>
        {people.map((person, at) => (
          <div key={at} className="flex items-center justify-between gap-2">
            <Person name={fullName(person)} detail={`${categoryOf(person)?.name ?? "No category"}, ${money(categoryOf(person)?.price)}`} />
            <div className="flex flex-none gap-2">
              <IconButton label={`Edit ${fullName(person)}`} icon={Pencil} onClick={() => onEdit(at)} />
              {isGroup && <IconButton label={`Remove ${fullName(person)}`} icon={Trash2} onClick={() => onRemove(at)} />}
            </div>
          </div>
        ))}
        <Row end={<b className="text-lg">{money(total)}</b>}><b>Total for {count(people.length, "person", "people")}</b></Row>
      </Card>
      {!offer && <Button kind="line" big icon={Plus} onClick={onAdd}>Add another person</Button>}
      {isGroup && (
        <>
          <Field label="Who is paying?" error={errors.payer_name} {...register("payer_name", { required: "Fill this in" })} />
          <Field label="Payer phone" type="tel" error={errors.payer_phone} {...register("payer_phone", { required: "Fill this in", pattern: PHONE })} />
          <Field label="Group name (optional)" placeholder="The Mensah family" {...register("group_name")} />
        </>
      )}
      <Problem error={save.error} />
      <Button type="submit" big icon={Check} busy={save.isPending}>{isGroup ? `Register ${people.length} people` : "Register"}</Button>
    </form>
  )
}
