import { useForm } from "react-hook-form"
import { useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { type JobInput, blankJob, jobDetails } from "@/lib/team"
import { Button } from "../ui/button"
import { Field, FieldRow } from "../ui/fields"
import { Card, Hint, Problem } from "../ui/kit"
import { JobFields } from "./JobFields"

interface PersonInput extends JobInput {
  full_name: string
  contact: string
}

export function AddSomeone({ base }: { base: string }) {
  const form = useForm<PersonInput>({ defaultValues: { ...blankJob, full_name: "", contact: "" } })
  const { register, handleSubmit, reset, formState: { errors } } = form
  const save = useSave(({ full_name, contact, camp_id, ...job }: PersonInput) => api.post(base, {
    full_name, contact, ...jobDetails(job), ...(job.job !== "manager" && { camp_id }),
  }), { done: (_, input) => `${input.full_name} has been invited`, onDone: () => reset(), showsOwnError: true })
  return (
    <Card title="Add someone">
      <form noValidate onSubmit={handleSubmit((input) => save.mutate(input))} className="flex flex-col gap-3.5">
        <FieldRow>
          <Field label="Name" error={errors.full_name} {...register("full_name", { required: "Fill this in", minLength: { value: 2, message: "At least 2 letters" } })} />
          <Field label="Phone or email" error={errors.contact} {...register("contact", { required: "Fill this in", minLength: { value: 5, message: "Enter a full phone number or email" } })} />
        </FieldRow>
        <JobFields form={form} canManage />
        <Hint>They sign in with a one-time code, so there is no password to share.</Hint>
        <Problem error={save.error} />
        <Button type="submit" busy={save.isPending} className="self-start">Send invitation</Button>
      </form>
    </Card>
  )
}
