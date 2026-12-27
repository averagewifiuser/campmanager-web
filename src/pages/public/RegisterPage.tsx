import { Users } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useParams, useSearchParams } from "react-router-dom"
import { Done } from "@/components/register/Done"
import { PersonSteps } from "@/components/register/PersonSteps"
import { Review } from "@/components/register/Review"
import { PublicPage, PublicTitle } from "@/components/layout/PublicPage"
import { type PersonInput, blankPerson, nextPerson } from "@/components/person-form"
import { Button, ButtonLink } from "@/components/ui/button"
import { Field } from "@/components/ui/fields"
import { Card, Hint, Load, Notice, Problem } from "@/components/ui/kit"
import { usePublicGet, useSave } from "@/hooks/useData"
import { publicApi } from "@/lib/api"
import { day, dayRange } from "@/lib/format"
import type { Receipt, SignUpForm } from "@/lib/types"

/** Sign up for a camp: one person, or a family or church with one payer. */
export function RegisterPage() {
  const { door = "" } = useParams()
  const offer = useSearchParams()[0].get("offer") ?? undefined
  const form = usePublicGet<SignUpForm>(`/register/${door}`, { params: { offer } })
  const [receipt, setReceipt] = useState<Receipt>()
  const camp = form.data?.camp
  return (
    <PublicPage title={camp?.name ?? "Camp registration"} detail={camp && `${dayRange(camp.start_date, camp.end_date)}, ${camp.location}`} organisation={form.data?.organisation}>
      {receipt ? <Done receipt={receipt} door={door} /> : (
        <Load from={form}>
          {(data) => {
            if (data.state === "closed") return <Closed form={data} door={door} />
            if (data.state === "full") return <Full door={door} />
            return <SignUp form={data} door={door} offer={offer} onDone={setReceipt} />
          }}
        </Load>
      )}
    </PublicPage>
  )
}

function SignUp({ form, door, offer, onDone }: { form: SignUpForm; door: string; offer?: string; onDone: (receipt: Receipt) => void }) {
  const usual = form.categories.find((one) => one.is_default) ?? (form.categories.length === 1 ? form.categories[0] : undefined)
  const [people, setPeople] = useState<PersonInput[]>([])
  const [at, setAt] = useState<number | null>(0)
  if (form.categories.length === 0) return <Closed form={form} door={door} />
  if (at === null) {
    return <Review form={form} door={door} offer={offer} people={people} onEdit={setAt} onAdd={() => setAt(people.length)} onRemove={(gone) => setPeople(people.filter((_, index) => index !== gone))} onDone={onDone} />
  }
  const blank = people.length ? nextPerson(people[0], usual?.id) : blankPerson(usual?.id)
  return (
    <>
      {at === 0 && !people.length && <Welcome form={form} offer={offer} />}
      <PersonSteps
        key={at} form={form} start={people[at] ?? blank} isFirst={at === 0} onCancel={people.length ? () => setAt(null) : undefined}
        onDone={(person) => {
          setPeople([...people.slice(0, at), person, ...people.slice(at + 1)])
          setAt(null)
        }}
      />
    </>
  )
}

function Welcome({ form, offer }: { form: SignUpForm; offer?: string }) {
  const about = form.link?.description ?? form.camp.description
  return (
    <>
      {offer && <Notice tone="ok" icon={Users}>A place is being held for you. Register now to keep it.</Notice>}
      {about && <p className="whitespace-pre-line">{about}</p>}
      {form.link?.needs_approval && <Hint>The organisers approve each registration. You get your camper code after that.</Hint>}
    </>
  )
}

function Closed({ form, door }: { form: SignUpForm; door: string }) {
  const passed = new Date(form.camp.registration_deadline) < new Date()
  return (
    <>
      <PublicTitle>Registration is closed</PublicTitle>
      <p>{passed ? `It closed on ${day(form.camp.registration_deadline)}.` : "The organisers are not taking registrations here at the moment."} Contact them if you still want to come.</p>
      <ButtonLink big to="/camper-verification">Find my registration</ButtonLink>
      <ButtonLink kind="line" big to={`/register/${door}/program`}>See the program</ButtonLink>
    </>
  )
}

interface WaitInput {
  name: string
  phone: string
}

function Full({ door }: { door: string }) {
  const { register, handleSubmit, formState: { errors } } = useForm<WaitInput>()
  const join = useSave((input: WaitInput) => publicApi.post<WaitInput>(`/register/${door}/waitlist`, input), { showsOwnError: true })
  if (join.data) {
    return <Card><PublicTitle>You are on the waitlist</PublicTitle><p>We will text {join.data.phone} if a place opens. The text has a link to register, and the place is held for 48 hours.</p></Card>
  }
  return (
    <>
      <PublicTitle>This camp is full</PublicTitle>
      <p>Join the waitlist and we will text you if a place opens.</p>
      <form noValidate onSubmit={handleSubmit((input) => join.mutate(input))} className="flex flex-col gap-4">
        <Field label="Name" autoComplete="name" error={errors.name} {...register("name", { required: "Fill this in" })} />
        <Field label="Phone" type="tel" autoComplete="tel" error={errors.phone} {...register("phone", { required: "Fill this in" })} />
        <Problem error={join.error} />
        <Button type="submit" big busy={join.isPending}>Join the waitlist</Button>
      </form>
      <ButtonLink kind="line" big to="/camper-verification">Find my registration</ButtonLink>
    </>
  )
}
