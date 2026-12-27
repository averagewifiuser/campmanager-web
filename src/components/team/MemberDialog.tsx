import { Trash2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useGet, useSave } from "@/hooks/useData"
import { JOBS } from "@/lib/access"
import { api } from "@/lib/api"
import { useUser } from "@/lib/auth"
import { day } from "@/lib/format"
import { type JobInput, blankJob, jobDetails, jobInput } from "@/lib/team"
import type { Camp, CampJob, TeamMember } from "@/lib/types"
import { Button, IconButton } from "../ui/button"
import { Confirm, Dialog, FormDialog } from "../ui/dialog"
import { Field } from "../ui/fields"
import { Hint, Row } from "../ui/kit"
import { JobFields } from "./JobFields"

interface Props {
  base: string
  member: TeamMember
  onClose: () => void
}

type Step = { kind: "job"; job?: CampJob } | { kind: "sign-in" } | { kind: "remove" }

/** One person: their jobs, whether they manage everything, and how they sign in. */
export function MemberDialog({ base, member, onClose }: Props) {
  const isMe = useUser().id === member.id
  const [step, setStep] = useState<Step>()
  const path = `${base}/${member.id}`
  const role = useSave((is_manager: boolean) => api.patch(path, { is_manager }), {
    done: (_, isManager) => (isManager ? `${member.full_name} is now a manager` : `${member.full_name} is no longer a manager`),
  })
  const endJob = useSave((campId: string) => api.remove(`${path}/camps/${campId}`), { done: "The job has ended" })
  const back = () => setStep(undefined)
  if (step?.kind === "job") return <JobForm path={path} job={step.job} onClose={back} />
  if (step?.kind === "sign-in") return <SignInForm path={path} member={member} onClose={back} />
  if (step?.kind === "remove") return <RemoveMember path={path} member={member} onBack={back} onClose={onClose} />
  return (
    <Dialog title={member.full_name} description={[member.phone, member.email].filter(Boolean).join(", ")} onClose={onClose}>
      <Hint>{member.last_sign_in_at ? `Last signed in on ${day(member.last_sign_in_at)}` : "Has not signed in yet"}</Hint>
      {member.is_manager && <Row>Manager of every camp</Row>}
      {member.jobs.map((job) => (
        <Row key={job.camp_id} end={<>
          <Button kind="line" aria-label={`Change the job in ${job.camp_name}`} onClick={() => setStep({ kind: "job", job })}>Change</Button>
          <IconButton label={`End the job in ${job.camp_name}`} icon={Trash2} disabled={endJob.isPending} onClick={() => endJob.mutate(job.camp_id)} />
        </>}>
          <div className="font-semibold">{JOBS[job.job]?.label ?? job.job}</div>
          <div className="text-[13px] text-sub">{job.camp_name}, {job.has_ended ? "ended" : "until"} {day(job.access_ends)}</div>
        </Row>
      ))}
      <div className="flex flex-col gap-3 border-t border-hair pt-4">
        {!member.is_manager && <Button kind="line" onClick={() => setStep({ kind: "job" })}>Give a job in a camp</Button>}
        {!isMe && <Button kind="line" busy={role.isPending} onClick={() => role.mutate(!member.is_manager)}>{member.is_manager ? "Stop being a manager" : "Make a manager of every camp"}</Button>}
        {!isMe && <Button kind="line" onClick={() => setStep({ kind: "sign-in" })}>Change how they sign in</Button>}
        {!isMe && <Button kind="danger" onClick={() => setStep({ kind: "remove" })}>Remove from the team</Button>}
        {isMe && <Hint>This is you. Change your own details on your account page.</Hint>}
      </div>
    </Dialog>
  )
}

function JobForm({ path, job, onClose }: { path: string; job?: CampJob; onClose: () => void }) {
  const camps = useGet<Camp[]>("/camps")
  const campEnds = camps.data?.find((camp) => camp.id === job?.camp_id)?.end_date
  const form = useForm<JobInput>({ defaultValues: job ? jobInput(job, campEnds) : blankJob })
  const save = useSave(({ camp_id, ...input }: JobInput) => api.put(`${path}/camps/${camp_id}`, jobDetails(input)), { done: "Job saved", onDone: onClose, showsOwnError: true })
  return (
    <FormDialog title={job ? `Job in ${job.camp_name}` : "Give a job"} action="Save job" save={save} onClose={onClose} onSubmit={form.handleSubmit((input) => save.mutate(input))}>
      <JobFields form={form} fixedCamp={Boolean(job)} />
    </FormDialog>
  )
}

function SignInForm({ path, member, onClose }: { path: string; member: TeamMember; onClose: () => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<{ contact: string }>()
  const save = useSave((input: { contact: string }) => api.post(`${path}/reset-sign-in`, input), { done: "They can sign in with a code sent there", onDone: onClose, showsOwnError: true })
  return (
    <FormDialog title={`How ${member.full_name} signs in`} action="Save and sign them out" save={save} onClose={onClose} onSubmit={handleSubmit((input) => save.mutate(input))}>
      <Hint>Use this when someone has a new phone or email. Their old password stops working, and they are signed out everywhere.</Hint>
      <Field label="New phone or email" error={errors.contact} {...register("contact", { required: "Fill this in", minLength: { value: 5, message: "Enter a full phone number or email" } })} />
    </FormDialog>
  )
}

function RemoveMember({ path, member, onBack, onClose }: { path: string; member: TeamMember; onBack: () => void; onClose: () => void }) {
  const remove = useSave(() => api.remove(path), { done: `${member.full_name} is off the team`, onDone: onClose, showsOwnError: true })
  return (
    <Confirm title={`Remove ${member.full_name}?`} action="Remove" save={{ ...remove, mutate: () => remove.mutate() }} onClose={onBack}>
      They can no longer open any of your camps. What they recorded stays.
    </Confirm>
  )
}
