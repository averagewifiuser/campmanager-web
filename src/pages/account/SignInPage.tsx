import { Tent } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link, Navigate, useLocation } from "react-router-dom"
import { CodeEntry } from "@/components/CodeEntry"
import { PublicTitle } from "@/components/layout/PublicPage"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/fields"
import { Hint, Problem } from "@/components/ui/kit"
import { useSave } from "@/hooks/useData"
import { usePageTitle } from "@/hooks/usePageTitle"
import { publicApi } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import type { Session } from "@/lib/types"

type Way = "code" | "password"

export function SignInPage() {
  const { user } = useAuth()
  const { state } = useLocation() as { state: { from?: string } | null }
  const [way, setWay] = useState<Way>("code")
  const [contact, setContact] = useState<string>()
  usePageTitle("Sign in")
  if (user) return <Navigate to={state?.from ?? "/home"} replace />
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-5">
      <div className="flex h-14 w-14 items-center justify-center rounded-card bg-section text-white"><Tent size={30} aria-hidden /></div>
      {contact ? <EnterCode contact={contact} onBack={() => setContact(undefined)} /> : (
        <>
          <PublicTitle>Sign in to CampManager</PublicTitle>
          {way === "code" ? <AskForCode onSent={setContact} /> : <PasswordForm />}
          <Button kind="quiet" onClick={() => setWay(way === "code" ? "password" : "code")}>{way === "code" ? "Use a password instead" : "Send me a code instead"}</Button>
          <Hint>Registered for a camp? <Link to="/camper-verification" className="font-semibold text-section underline">Find my registration</Link></Hint>
        </>
      )}
    </main>
  )
}

const askFor = (contact: string) => publicApi.post("/auth/code/request", { contact })

function AskForCode({ onSent }: { onSent: (contact: string) => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<{ contact: string }>()
  const send = useSave(({ contact }: { contact: string }) => askFor(contact.trim()), { onDone: (_, input) => onSent(input.contact.trim()), showsOwnError: true })
  return (
    <form noValidate onSubmit={handleSubmit((input) => send.mutate(input))} className="flex flex-col gap-4">
      <Hint>We will send you a one-time code.</Hint>
      <Field label="Phone or email" autoComplete="username" error={errors.contact} {...register("contact", { required: "Fill this in" })} />
      <Problem error={send.error} />
      <Button type="submit" big busy={send.isPending}>Send code</Button>
    </form>
  )
}

function EnterCode({ contact, onBack }: { contact: string; onBack: () => void }) {
  const { signIn } = useAuth()
  const check = useSave((code: string) => publicApi.post<Session>("/auth/code/verify", { contact, code }), { onDone: signIn, showsOwnError: true })
  const resend = useSave(() => askFor(contact), { done: "We have sent a new code" })
  return (
    <>
      <PublicTitle>Enter your code</PublicTitle>
      <Hint>If {contact} is on a team, we have sent a code there. It works for 10 minutes.</Hint>
      <CodeEntry action="Sign in" error={check.error} busy={check.isPending} onCode={(code) => check.mutate(code)} onResend={() => resend.mutate()} />
      <Button kind="quiet" onClick={onBack}>Use another phone or email</Button>
      <Hint>Lost your phone? Ask a camp manager to change how you sign in.</Hint>
    </>
  )
}

interface PasswordInput {
  email: string
  password: string
}

function PasswordForm() {
  const { signIn } = useAuth()
  const { register, handleSubmit, formState: { errors } } = useForm<PasswordInput>()
  const save = useSave((input: PasswordInput) => publicApi.post<Session>("/auth/login", input), { onDone: signIn, showsOwnError: true })
  return (
    <form noValidate onSubmit={handleSubmit((input) => save.mutate(input))} className="flex flex-col gap-4">
      <Field label="Email" type="email" autoComplete="username" error={errors.email} {...register("email", { required: "Fill this in" })} />
      <Field label="Password" type="password" autoComplete="current-password" error={errors.password} {...register("password", { required: "Fill this in" })} />
      <Problem error={save.error} />
      <Button type="submit" big busy={save.isPending}>Sign in</Button>
    </form>
  )
}
