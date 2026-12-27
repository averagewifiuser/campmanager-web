import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router-dom"
import { CodeEntry } from "@/components/CodeEntry"
import { PublicPage, PublicTitle } from "@/components/layout/PublicPage"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/fields"
import { Hint, Problem } from "@/components/ui/kit"
import { useSave } from "@/hooks/useData"
import { camperSession, publicApi } from "@/lib/api"
import type { MyRegistration } from "@/lib/types"

const askFor = (camper_code: string) => publicApi.post("/register/otp/request", { camper_code })

/** A camper proves who they are with their code and the phone they registered. */
export function FindMinePage() {
  const go = useNavigate()
  const [code, setCode] = useState<string>()
  const check = useSave((otp_code: string) => publicApi.post<MyRegistration & { access_token: string }>("/register/otp/verify", { camper_code: code, otp_code }), {
    onDone: (mine) => {
      camperSession.save({ id: mine.id, token: mine.access_token })
      go("/my-registration")
    },
    showsOwnError: true,
  })
  const resend = useSave(() => askFor(code!), { done: "We have sent a new code" })
  return (
    <PublicPage title="My registration">
      {code ? (
        <>
          <PublicTitle>Enter your one-time code</PublicTitle>
          <Hint>If {code} is right, we have sent a code to the phone and email on the registration. It works for 10 minutes.</Hint>
          <CodeEntry action="Open my registration" error={check.error} busy={check.isPending} onCode={(otp) => check.mutate(otp)} onResend={() => resend.mutate()} />
          <Button kind="quiet" onClick={() => setCode(undefined)}>Use another camper code</Button>
        </>
      ) : <CamperCode onSent={setCode} />}
    </PublicPage>
  )
}

function CamperCode({ onSent }: { onSent: (code: string) => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<{ code: string }>()
  const send = useSave(({ code }: { code: string }) => askFor(code.trim()), { onDone: (_, input) => onSent(input.code.trim()), showsOwnError: true })
  return (
    <form noValidate onSubmit={handleSubmit((input) => send.mutate(input))} className="flex flex-col gap-4">
      <PublicTitle>Find my registration</PublicTitle>
      <p>Enter your camper code. We will send a one-time code to the phone you registered with.</p>
      <Field label="Camper code" placeholder="For example ROB693" autoComplete="off" hint="It is in the text we sent when you registered. If you lost it, ask the camp organisers." error={errors.code} {...register("code", { required: "Fill this in" })} />
      <Problem error={send.error} />
      <Button type="submit" big busy={send.isPending}>Continue</Button>
      <Hint>Working at the camp? <Link to="/login" className="font-semibold text-section underline">Staff sign-in</Link></Hint>
    </form>
  )
}
