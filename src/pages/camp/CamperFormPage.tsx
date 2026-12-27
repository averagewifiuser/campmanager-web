import { Check } from "lucide-react"
import { useForm } from "react-hook-form"
import { useNavigate, useParams } from "react-router-dom"
import { CampFields, ContactFields, NameFields } from "@/components/PersonFields"
import { Page } from "@/components/layout/Page"
import { type PersonInput, blankPerson, detailsFrom, inputFrom } from "@/components/person-form"
import { Button } from "@/components/ui/button"
import { Card, Load, Notice, Problem } from "@/components/ui/kit"
import { useGet, usePublicGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { fullName } from "@/lib/format"
import type { CamperDetail, SignUpForm } from "@/lib/types"

/** Add someone at the desk, or correct a camper's details. */
export function CamperFormPage() {
  const { camperId } = useParams()
  const camp = useCamp()
  const form = usePublicGet<SignUpForm>(`/register/${camp.id}`)
  const camper = useGet<CamperDetail>(`/camps/registrations/${camperId}`, { enabled: Boolean(camperId) })
  const back = camperId ? { to: camp.to(`people/${camperId}`), label: "Back to the camper" } : { to: camp.to("people"), label: "Registrations" }
  return (
    <Page title={camperId ? "Edit camper" : "Add a camper"} back={back}>
      <Load from={form}>
        {(choices) => (camperId
          ? <Load from={camper}>{(data) => <PersonForm choices={choices} camper={data} />}</Load>
          : <PersonForm choices={choices} />)}
      </Load>
    </Page>
  )
}

function PersonForm({ choices, camper }: { choices: SignUpForm; camper?: CamperDetail }) {
  const camp = useCamp()
  const go = useNavigate()
  const usual = choices.categories.find((one) => one.is_default)?.id
  const form = useForm<PersonInput>({ defaultValues: camper ? inputFrom(camper, choices.questions) : blankPerson(usual) })
  const save = useSave((input: PersonInput) => {
    const details = detailsFrom(input)
    return camper ? api.put<CamperDetail>(`/camps/registrations/${camper.id}`, details) : api.post<CamperDetail>(`${camp.api}/registrations`, details)
  }, {
    done: (saved) => (camper ? "Changes saved" : `${fullName(saved)} is registered. Their code is ${saved.camper_code}.`),
    onDone: (saved) => go(camp.to(`people/${saved.id}`), { replace: true }),
    showsOwnError: true,
  })
  return (
    <form noValidate onSubmit={form.handleSubmit((input) => save.mutate(input))} className="flex max-w-2xl flex-col gap-5">
      {camper && camper.total_payments > 0 && <Notice tone="blue">Changing the category also changes what this camper owes.</Notice>}
      <Card title="Who is it?"><NameFields form={form} /></Card>
      <Card title="Contact"><ContactFields form={form} /></Card>
      <Card title="At camp"><CampFields form={form} choices={choices} /></Card>
      <Problem error={save.error} />
      <Button type="submit" icon={Check} busy={save.isPending} className="self-start">{camper ? "Save changes" : "Add camper"}</Button>
    </form>
  )
}
