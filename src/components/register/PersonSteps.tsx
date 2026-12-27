import { useEffect, useRef, useState } from "react"
import { useForm } from "react-hook-form"
import type { SignUpForm } from "@/lib/types"
import { PublicTitle } from "../layout/PublicPage"
import { CampFields, ContactFields, NameFields } from "../PersonFields"
import type { PersonInput } from "../person-form"
import { Button } from "../ui/button"
import { Hint } from "../ui/kit"

const TITLES = ["Who is coming?", "How do we reach you?", "About the camp"]

interface Props {
  form: SignUpForm
  start: PersonInput
  isFirst: boolean
  onDone: (person: PersonInput) => void
  onCancel?: () => void
}

/** One person's details, a few boxes at a time. */
export function PersonSteps({ form: choices, start, isFirst, onDone, onCancel }: Props) {
  const [step, setStep] = useState(0)
  const form = useForm<PersonInput>({ defaultValues: start })
  const heading = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // The first screen keeps the camp's own introduction in view
    if (step > 0) heading.current?.focus()
  }, [step])
  const isLast = step === TITLES.length - 1
  const back = step > 0 ? () => setStep(step - 1) : onCancel
  const goOn = form.handleSubmit((person) => (isLast ? onDone(person) : setStep(step + 1)))
  return (
    <form noValidate onSubmit={goOn} className="flex flex-col gap-4">
      <div ref={heading} tabIndex={-1} className="flex flex-col gap-1 outline-none">
        <Hint><b>Step {step + 1} of {TITLES.length}</b></Hint>
        <PublicTitle>{step === 0 && !isFirst ? "Who else is coming?" : TITLES[step]}</PublicTitle>
      </div>
      {step === 0 && <NameFields form={form} />}
      {step === 1 && <ContactFields form={form} />}
      {step === 2 && <CampFields form={form} choices={choices} />}
      <Button type="submit" big>Continue</Button>
      {back && <Button kind="quiet" big onClick={back}>Back</Button>}
    </form>
  )
}
