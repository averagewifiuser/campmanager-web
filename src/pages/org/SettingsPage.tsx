import { Check, Trash2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { History } from "@/components/History"
import { Page } from "@/components/layout/Page"
import { Button } from "@/components/ui/button"
import { Field, FieldRow } from "@/components/ui/fields"
import { FilePick } from "@/components/ui/file-pick"
import { Card, Columns, Empty, Hint, Load, Problem } from "@/components/ui/kit"
import { useGet, useSave } from "@/hooks/useData"
import { API_URL, api } from "@/lib/api"
import { managedOrganisation, useAuth, useUser } from "@/lib/auth"
import { readAsDataUrl } from "@/lib/files"
import type { HistoryEntry, OrganisationSettings } from "@/lib/types"
import { cn } from "@/lib/utils"

const FORM = "organisation"
/** Every one of these is dark enough for white text. */
const COLOURS: [string, string][] = [["#1F4E8C", "Blue"], ["#0F6E6E", "Teal"], ["#6B3FA0", "Purple"], ["#9B2F62", "Plum"], ["#146B3A", "Green"], ["#A04A00", "Orange"]]
const LOGO_TYPES = "image/png,image/jpeg,image/webp"
const LARGEST_LOGO = 300 * 1024

export function SettingsPage() {
  const base = `/organisations/${managedOrganisation(useUser())!.id}`
  const settings = useGet<OrganisationSettings>(base)
  const history = useGet<HistoryEntry[]>(`${base}/history`)
  return (
    <Page title="Settings" actions={<Button type="submit" form={FORM} icon={Check}>Save changes</Button>}>
      <Columns
        main={<Load from={settings}>{(data) => <><Logo base={base} settings={data} /><SettingsForm base={base} settings={data} /></>}</Load>}
        side={
          <Card title="Recent changes">
            <Load from={history}>{(entries) => (entries.length ? <History entries={entries} /> : <Empty title="No changes yet" />)}</Load>
          </Card>
        }
      />
    </Page>
  )
}

type Input = Pick<OrganisationSettings, "name" | "colour" | "sms_sender"> & { reply_to_email: string }

function SettingsForm({ base, settings }: { base: string; settings: OrganisationSettings }) {
  const { reload } = useAuth()
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<Input>({
    defaultValues: { name: settings.name, colour: settings.colour, sms_sender: settings.sms_sender ?? "", reply_to_email: settings.reply_to_email ?? "" },
  })
  const save = useSave((input: Input) => api.put(base, { ...input, reply_to_email: input.reply_to_email || null }), { done: "Settings saved", onDone: () => void reload(), showsOwnError: true })
  const chosen = watch("colour").toUpperCase()
  return (
    <form id={FORM} noValidate onSubmit={handleSubmit((input) => save.mutate(input))} className="flex flex-col gap-5">
      <Card title="Organisation">
        <Field label="Name" error={errors.name} {...register("name", { required: "Fill this in", minLength: { value: 2, message: "At least 2 letters" } })} />
        <div role="group" aria-labelledby="main-colour" className="flex flex-wrap items-end gap-3">
          <span id="main-colour" className="w-full text-[13px] font-semibold">Main colour</span>
          {COLOURS.map(([colour, name]) => (
            <button
              key={colour} type="button" aria-label={name} title={name} aria-pressed={chosen === colour} onClick={() => setValue("colour", colour)}
              className={cn("h-touch w-touch rounded-full border-4", chosen === colour ? "border-ink" : "border-white")} style={{ backgroundColor: colour }}
            />
          ))}
          <Field label="Another colour" type="color" className="w-28" {...register("colour")} />
        </div>
        <Hint>Campers see your name, logo and colour when they register. The colour must be dark enough for white text.</Hint>
      </Card>
      <Card title="Messages">
        <FieldRow>
          <Field label="Name on texts" hint="Up to 11 letters. It must be approved by your text message provider." maxLength={11} error={errors.sms_sender} {...register("sms_sender", { required: "Fill this in" })} />
          <Field label="Replies to emails go to (optional)" type="email" error={errors.reply_to_email} {...register("reply_to_email", { pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a full email address" } })} />
        </FieldRow>
      </Card>
      <Problem error={save.error} />
    </form>
  )
}

function Logo({ base, settings }: { base: string; settings: OrganisationSettings }) {
  const { reload } = useAuth()
  const upload = useSave(async (file: File) => {
    if (file.size > LARGEST_LOGO) throw new Error("Choose a picture smaller than 300 KB")
    return api.put(`${base}/logo`, { picture: await readAsDataUrl(file) })
  }, { done: "Logo saved", onDone: () => void reload(), showsOwnError: true })
  const remove = useSave(() => api.remove(`${base}/logo`), { done: "Logo removed", onDone: () => void reload() })
  return (
    <Card title="Logo">
      <div className="flex flex-wrap items-center gap-4">
        {settings.logo_url && <img src={API_URL + settings.logo_url} alt="Your logo" className="h-20 w-20 rounded-xl border border-line object-contain p-1" />}
        <FilePick label={settings.logo_url ? "Change logo" : "Upload logo"} accept={LOGO_TYPES} onFile={(file) => upload.mutate(file)} />
        {settings.logo_url && <Button kind="danger" icon={Trash2} busy={remove.isPending} onClick={() => remove.mutate()}>Remove</Button>}
      </div>
      <Hint>A PNG, JPG or WebP picture up to 300 KB.</Hint>
      <Problem error={upload.error} />
    </Card>
  )
}
