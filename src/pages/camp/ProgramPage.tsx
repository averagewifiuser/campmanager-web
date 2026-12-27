import { Link2, Pencil, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { ProgramList } from "@/components/ProgramList"
import { Page } from "@/components/layout/Page"
import { signUpAddress } from "@/lib/addresses"
import { Button, IconButton } from "@/components/ui/button"
import { FormDialog } from "@/components/ui/dialog"
import { Area, Field, FieldRow, Select } from "@/components/ui/fields"
import { Card, Empty, Load } from "@/components/ui/kit"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { copyText } from "@/lib/files"
import { daysBetween, today } from "@/lib/format"
import { sessionTimes } from "@/lib/program"
import type { ProgramSession, SessionKind } from "@/lib/types"

const KINDS: [SessionKind, string][] = [["service", "Service"], ["teaching", "Teaching"], ["workshop", "Workshop"], ["activity", "Activity"], ["meal", "Meal"], ["free_time", "Free time"]]

export function ProgramPage() {
  const camp = useCamp()
  const sessions = useGet<ProgramSession[]>(`${camp.api}/program`)
  const [editing, setEditing] = useState<ProgramSession | "new">()
  const add = camp.is_manager && <Button icon={Plus} onClick={() => setEditing("new")}>Add session</Button>
  return (
    <Page title="Program" actions={<><Button kind="line" icon={Link2} onClick={() => void copyText(`${signUpAddress(camp.id)}/program`)}>Copy public link</Button>{add}</>}>
      <Load from={sessions}>
        {(rows) => (rows.length === 0
          ? <Card><Empty title="The program is empty">{camp.is_manager ? "Add the first session. Campers see the program on their phones." : "A manager has not added any sessions yet."}</Empty></Card>
          : <ProgramList sessions={rows} action={camp.is_manager ? (session) => <IconButton label={`Edit ${session.title}`} icon={Pencil} onClick={() => setEditing(session)} /> : undefined} />)}
      </Load>
      {editing && <SessionForm session={editing === "new" ? undefined : editing} onClose={() => setEditing(undefined)} />}
    </Page>
  )
}

interface SessionInput {
  title: string
  kind: SessionKind
  day: string
  from: string
  to: string
  venue: string
  audience: string
  notes: string
}

const clock = (moment: string) => moment.slice(11, 16)

function SessionForm({ session, onClose }: { session?: ProgramSession; onClose: () => void }) {
  const camp = useCamp()
  const inCamp = daysBetween(camp.start_date, camp.end_date).includes(today())
  const { register, handleSubmit, formState: { errors } } = useForm<SessionInput>({
    defaultValues: session
      ? { ...session, day: session.starts_at.slice(0, 10), from: clock(session.starts_at), to: clock(session.ends_at), venue: session.venue ?? "", audience: session.audience ?? "", notes: session.notes ?? "" }
      : { kind: "service", day: inCamp ? today() : camp.start_date },
  })
  const save = useSave(({ title, kind, venue, audience, notes, ...when }: SessionInput) => {
    const details = { title, kind, venue: venue || null, audience: audience || null, notes: notes || null, ...sessionTimes(when) }
    return session ? api.put(`${camp.api}/program/${session.id}`, details) : api.post(`${camp.api}/program`, details)
  }, { done: "Program saved", onDone: onClose, showsOwnError: true })
  const remove = useSave(() => api.remove(`${camp.api}/program/${session!.id}`), { done: "Session deleted", onDone: onClose })
  const needed = { required: "Fill this in" }
  return (
    <FormDialog
      title={session ? "Edit session" : "Add a session"} action={session ? "Save session" : "Add session"} save={save} onClose={onClose}
      onSubmit={handleSubmit((input) => save.mutate(input))}
      extra={session && <Button kind="danger" icon={Trash2} busy={remove.isPending} onClick={() => remove.mutate()}>Delete</Button>}
    >
      <FieldRow>
        <Field label="Title" error={errors.title} {...register("title", needed)} />
        <Select label="Kind" options={KINDS} {...register("kind")} />
      </FieldRow>
      <FieldRow>
        <Field label="Day" type="date" error={errors.day} {...register("day", needed)} />
        <Field label="Starts" type="time" error={errors.from} {...register("from", needed)} />
        <Field label="Ends" type="time" hint="A time before the start means the next day." error={errors.to} {...register("to", needed)} />
      </FieldRow>
      <FieldRow>
        <Field label="Where (optional)" {...register("venue")} />
        <Field label="Who for (optional)" placeholder="Everyone" {...register("audience")} />
      </FieldRow>
      <Area label="Notes (optional)" {...register("notes")} />
    </FormDialog>
  )
}
