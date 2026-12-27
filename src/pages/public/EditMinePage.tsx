import { useForm } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { CampFields, ContactFields, NameFields } from "@/components/PersonFields"
import { PublicPage, PublicTitle } from "@/components/layout/PublicPage"
import { type PersonInput, detailsFrom, inputFrom } from "@/components/person-form"
import { Button, ButtonLink } from "@/components/ui/button"
import { Load, Problem } from "@/components/ui/kit"
import { usePublicGet, useSave } from "@/hooks/useData"
import { useMine } from "@/hooks/useMine"
import { publicApi } from "@/lib/api"
import type { MyRegistration, SignUpForm } from "@/lib/types"

const HOME = "/my-registration"

export function EditMinePage() {
  const mine = useMine()
  const id = mine.data?.id
  const form = usePublicGet<SignUpForm>(`/register/registration/${id}/form`, { enabled: Boolean(id) })
  return (
    <PublicPage title={mine.data?.camp.name ?? "My registration"} organisation={mine.data?.camp.organisation}>
      <PublicTitle>Edit my details</PublicTitle>
      <Load from={mine}>{(data) => <Load from={form}>{(choices) => <EditForm mine={data} choices={choices} />}</Load>}</Load>
    </PublicPage>
  )
}

function EditForm({ mine, choices }: { mine: MyRegistration; choices: SignUpForm }) {
  const go = useNavigate()
  const form = useForm<PersonInput>({ defaultValues: inputFrom(mine, choices.questions) })
  const save = useSave((input: PersonInput) => publicApi.put(`/register/registration/${mine.id}`, detailsFrom(input)), { done: "Your details are saved", onDone: () => go(HOME), showsOwnError: true })
  return (
    <form noValidate onSubmit={form.handleSubmit((input) => save.mutate(input))} className="flex flex-col gap-4">
      <NameFields form={form} />
      <ContactFields form={form} />
      <CampFields form={form} choices={choices} fixedCategory />
      <Problem error={save.error} />
      <Button type="submit" big busy={save.isPending}>Save my details</Button>
      <ButtonLink kind="quiet" big to={HOME}>Go back</ButtonLink>
    </form>
  )
}
