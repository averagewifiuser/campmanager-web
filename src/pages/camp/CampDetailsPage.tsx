import { Check, Clock, Trash2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { CampFields } from "@/components/setup/CampFields"
import { Button } from "@/components/ui/button"
import { Confirm } from "@/components/ui/dialog"
import { Field, Tick } from "@/components/ui/fields"
import { Badge, Card, Columns, Hint, Load, Problem, Row } from "@/components/ui/kit"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { useCamp } from "@/lib/camp"
import { type CampInput, campDetails, campInput } from "@/lib/camp-form"
import type { Camp, Category, Question, RegistrationLink } from "@/lib/types"

const FORM = "camp-details"

export function CampDetailsPage() {
  const camp = useCamp()
  const details = useGet<Camp>(camp.api)
  return (
    <Page title="Setup" actions={<Button type="submit" form={FORM} icon={Check}>Save changes</Button>}>
      <SectionTabs section="setup" />
      <Load from={details}>
        {(data) => <Columns main={<DetailsForm camp={data} />} side={<><Registration camp={data} /><Checklist /><DeleteCamp camp={data} /></>} />}
      </Load>
    </Page>
  )
}

function DetailsForm({ camp }: { camp: Camp }) {
  const { reload } = useAuth()
  const form = useForm<CampInput>({ defaultValues: campInput(camp) })
  const save = useSave((input: CampInput) => api.put(`/camps/${camp.id}`, campDetails(input)), { done: "Changes saved", onDone: () => void reload(), showsOwnError: true })
  return (
    <form id={FORM} noValidate onSubmit={form.handleSubmit((input) => save.mutate(input))} className="flex flex-col gap-5">
      <Problem error={save.error} />
      <CampFields form={form} />
      <Hint>A new fee applies to people who register from now on.</Hint>
      <Card title="At camp">
        <Tick label="Let campers who still owe money check in" {...form.register("allow_unpaid_checkin")} />
        <Field
          label="Plates for each camper at a meal" type="number" min={1} max={10} className="max-w-60" error={form.formState.errors.plates_per_camper}
          {...form.register("plates_per_camper", { valueAsNumber: true, min: { value: 1, message: "Between 1 and 10" }, max: { value: 10, message: "Between 1 and 10" }, validate: (value) => !Number.isNaN(value) || "Between 1 and 10" })}
        />
      </Card>
    </form>
  )
}

function Registration({ camp }: { camp: Camp }) {
  const { reload } = useAuth()
  const save = useSave((is_active: boolean) => api.put(`/camps/${camp.id}`, { is_active }), {
    done: (_, isOpen) => (isOpen ? "Registration is open" : "Registration is closed"), onDone: () => void reload(),
  })
  return (
    <Card title="Registration" action={camp.is_active ? <Badge tone="ok" icon={Check}>Open</Badge> : <Badge tone="grey" icon={Clock}>Closed</Badge>}>
      <Hint>{camp.is_active ? "New campers can register until the closing date, or until the camp is full." : "Nobody new can register. Everything else keeps working."}</Hint>
      <Button kind={camp.is_active ? "danger" : "line"} busy={save.isPending} onClick={() => save.mutate(!camp.is_active)}>{camp.is_active ? "Close registration" : "Open registration"}</Button>
    </Card>
  )
}

function Checklist() {
  const camp = useCamp()
  const categories = useGet<Category[]>(`${camp.api}/categories`)
  const questions = useGet<Question[]>(`${camp.api}/custom-fields`)
  const links = useGet<RegistrationLink[]>(`${camp.api}/registration-links`)
  const step = (label: string, path: string, items: unknown[] | undefined, isOptional = false) => (
    <Row end={items?.length ? <Badge tone="ok" icon={Check}>Done</Badge> : <Badge tone={isOptional ? "grey" : "warn"} icon={Clock}>{isOptional ? "Optional" : "Needed"}</Badge>}>
      <Link to={camp.to(path)} className="font-semibold text-section underline">{label}</Link>
    </Row>
  )
  return (
    <Card title="Setup checklist">
      {step("Categories and fees", "setup/categories", categories.data)}
      {step("Extra questions", "setup/questions", questions.data, true)}
      {step("Registration links", "setup/links", links.data, true)}
    </Card>
  )
}

function DeleteCamp({ camp }: { camp: Camp }) {
  const go = useNavigate()
  const { reload } = useAuth()
  const [isAsking, setAsking] = useState(false)
  const remove = useSave(() => api.remove(`/camps/${camp.id}`), {
    done: `${camp.name} is deleted`, showsOwnError: true,
    onDone: () => {
      go("/camps")
      void reload()
    },
  })
  return (
    <Card title="Delete camp">
      <Hint>Only a camp with no campers and no money can be deleted.</Hint>
      <Button kind="danger" icon={Trash2} onClick={() => setAsking(true)}>Delete this camp</Button>
      {isAsking && (
        <Confirm title={`Delete ${camp.name}?`} action="Delete camp" save={{ ...remove, mutate: () => remove.mutate() }} onClose={() => setAsking(false)}>
          Its categories, questions, links, rooms, meals and stock go too. This cannot be undone.
        </Confirm>
      )}
    </Card>
  )
}
