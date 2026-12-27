import { type FormEvent, useEffect, useState } from "react"
import { Button } from "./ui/button"
import { Field } from "./ui/fields"
import { Problem } from "./ui/kit"

const DIGITS = 6
const WAIT_SECONDS = 60

interface Props {
  action: string
  error: unknown
  busy: boolean
  onCode: (code: string) => void
  onResend: () => void
}

/** The six digits we sent, and a way to ask for new ones after a minute. */
export function CodeEntry({ action, error, busy, onCode, onResend }: Props) {
  const [code, setCode] = useState("")
  const [wait, setWait] = useState(WAIT_SECONDS)
  useEffect(() => {
    if (wait === 0) return
    const timer = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (code.length === DIGITS) onCode(code)
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field
        label="Six-digit code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={DIGITS} value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} className="[&_input]:min-h-big [&_input]:text-center [&_input]:text-2xl [&_input]:font-extrabold [&_input]:tracking-[0.4em]"
      />
      <Problem error={error} />
      <Button type="submit" big busy={busy} disabled={code.length < DIGITS}>{action}</Button>
      <Button kind="quiet" disabled={wait > 0} onClick={() => {
        setCode("")
        setWait(WAIT_SECONDS)
        onResend()
      }}>{wait > 0 ? `Send a new code in ${wait} seconds` : "Send a new code"}</Button>
    </form>
  )
}
