import { Check, LogOut } from "lucide-react"
import { useForm } from "react-hook-form"
import { Page } from "@/components/layout/Page"
import { EMAIL, PHONE } from "@/components/person-form"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/fields"
import { Card, Columns, Hint, Problem } from "@/components/ui/kit"
import { useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useAuth, useUser } from "@/lib/auth"

export function AccountPage() {
  const { signOut } = useAuth()
  return (
    <Page title="My account" actions={<Button kind="line" icon={LogOut} onClick={signOut}>Sign out</Button>}>
      <Columns main={<Details />} side={<Password />} />
    </Page>
  )
}

interface DetailsInput {
  full_name: string
  phone: string
  email: string
}

function Details() {
  const user = useUser()
  const { reload } = useAuth()
  const { register, handleSubmit, formState: { errors } } = useForm<DetailsInput>({ defaultValues: { full_name: user.full_name, phone: user.phone ?? "", email: user.email ?? "" } })
  const save = useSave(({ full_name, phone, email }: DetailsInput) => api.put("/auth/me", { full_name, phone: phone || null, email: email || null }), { done: "Your details are saved", onDone: () => void reload(), showsOwnError: true })
  return (
    <Card title="My details">
      <form noValidate onSubmit={handleSubmit((input) => save.mutate(input))} className="flex flex-col gap-3.5">
        <Field label="Name" autoComplete="name" error={errors.full_name} {...register("full_name", { required: "Fill this in" })} />
        <Field label="Phone" type="tel" autoComplete="tel" error={errors.phone} {...register("phone", { pattern: PHONE })} />
        <Field label="Email" type="email" autoComplete="email" error={errors.email} {...register("email", { pattern: EMAIL, validate: (value, all) => Boolean(value || all.phone) || "Keep a phone or an email, so you can sign in" })} />
        <Hint>We send your sign-in codes to this phone or email.</Hint>
        <Problem error={save.error} />
        <Button type="submit" icon={Check} busy={save.isPending} className="self-start">Save details</Button>
      </form>
    </Card>
  )
}

interface PasswordInput {
  current_password: string
  new_password: string
}
const SHORTEST = 8

function Password() {
  const { has_password } = useUser()
  const { reload } = useAuth()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<PasswordInput>()
  const save = useSave(({ current_password, new_password }: PasswordInput) => api.put("/auth/me/password", { new_password, ...(has_password && { current_password }) }), {
    done: "Your password is saved", showsOwnError: true,
    onDone: () => {
      reset()
      void reload()
    },
  })
  return (
    <Card title={has_password ? "Change password" : "Add a password"}>
      <Hint>{has_password ? "You can also sign in with a code." : "Optional. You can always sign in with a code."}</Hint>
      <form noValidate onSubmit={handleSubmit((input) => save.mutate(input))} className="flex flex-col gap-3.5">
        {has_password && <Field label="Current password" type="password" autoComplete="current-password" error={errors.current_password} {...register("current_password", { required: "Fill this in" })} />}
        <Field label="New password" type="password" autoComplete="new-password" hint={`At least ${SHORTEST} characters`} error={errors.new_password} {...register("new_password", { required: "Fill this in", minLength: { value: SHORTEST, message: `At least ${SHORTEST} characters` } })} />
        <Problem error={save.error} />
        <Button type="submit" busy={save.isPending} className="self-start">Save password</Button>
      </form>
    </Card>
  )
}
