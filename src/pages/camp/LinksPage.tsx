import { Check, Clock, Copy, Plus, QrCode, Trash2, X } from "lucide-react"
import { useEffect, useState } from "react"
import { type UseFormReturn, useForm } from "react-hook-form"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button, IconButton } from "@/components/ui/button"
import { Dialog, FormDialog } from "@/components/ui/dialog"
import { Area, Field, FieldRow, Tick } from "@/components/ui/fields"
import { Badge, Card, Hint, Load, Row } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet, useSave } from "@/hooks/useData"
import { signUpAddress } from "@/lib/addresses"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { copyText } from "@/lib/files"
import { day, money } from "@/lib/format"
import { type LinkInput, linkDetails, linkInput, linkState } from "@/lib/links"
import type { Category, Question, RegistrationLink } from "@/lib/types"

const STATES = {
  open: <Badge tone="ok" icon={Check}>Open</Badge>,
  off: <Badge tone="grey" icon={X}>Off</Badge>,
  full: <Badge tone="bad" icon={X}>Full</Badge>,
  expired: <Badge tone="grey" icon={Clock}>Closed</Badge>,
}

export function LinksPage() {
  const camp = useCamp()
  const links = useGet<RegistrationLink[]>(`${camp.api}/registration-links`)
  const categories = useGet<Category[]>(`${camp.api}/categories`)
  const [editing, setEditing] = useState<RegistrationLink | "new">()
  const [shown, setShown] = useState<{ name: string; door: string }>()
  const names = (ids: string[]) => (categories.data ?? []).filter((one) => ids.includes(one.id)).map((one) => one.name).join(", ")
  const share = (name: string, door: string) => (
    <>
      <Button kind="line" icon={Copy} aria-label={`Copy ${name}`} onClick={() => void copyText(signUpAddress(door))}>Copy</Button>
      <IconButton label={`QR code for ${name}`} icon={QrCode} onClick={() => setShown({ name, door })} />
    </>
  )
  const columns: Column<RegistrationLink>[] = [
    { head: "Link", cell: (link) => <span className="font-semibold">{link.name}</span> },
    { head: "Who can use it", cell: (link) => names(link.allowed_categories) },
    { head: "Used", cell: (link) => (link.usage_limit ? `${link.usage_count} of ${link.usage_limit}` : link.usage_count) },
    { head: "Closes", cell: (link) => (link.expires_at ? day(link.expires_at) : "With the camp") },
    { head: "Fee", cell: (link) => (link.fee === null ? "Camp fee" : money(link.fee)) },
    { head: "Status", isPlain: true, cell: (link) => STATES[linkState(link, new Date())] },
    { cell: (link) => <div className="flex flex-wrap justify-end gap-2">{share(link.name, link.link_token)}<Button kind="line" aria-label={`Edit ${link.name}`} onClick={() => setEditing(link)}>Edit</Button></div> },
  ]
  return (
    <Page title="Setup" actions={<Button icon={Plus} onClick={() => setEditing("new")}>New link</Button>}>
      <SectionTabs section="setup" />
      <Card title="General form"><Row end={share("General form", camp.id)}>Open to every category, at the camp fee.</Row></Card>
      <Card title="Special links">
        <Hint>Use these for one group of people, a different fee, or registrations you want to approve first.</Hint>
        <Load from={links}>{(rows) => <Table label="Registration links" rows={rows} columns={columns} empty="No special links yet" />}</Load>
      </Card>
      {editing && categories.data && <LinkForm link={editing === "new" ? undefined : editing} categories={categories.data} onClose={() => setEditing(undefined)} />}
      {shown && <QrDialog {...shown} onClose={() => setShown(undefined)} />}
    </Page>
  )
}

function QrDialog({ name, door, onClose }: { name: string; door: string; onClose: () => void }) {
  const address = signUpAddress(door)
  const [picture, setPicture] = useState<string>()
  useEffect(() => {
    void import("qrcode").then((library) => library.default.toDataURL(address, { width: 600, margin: 2 })).then(setPicture)
  }, [address])
  return (
    <Dialog title={name} onClose={onClose}>
      {picture && <img src={picture} alt={`QR code that opens ${address}`} className="mx-auto w-full max-w-72" />}
      <Hint><span className="break-all">{address}</span></Hint>
      {picture && <a href={picture} download={`${name} QR code.png`} className="self-start font-semibold text-section underline">Save the picture</a>}
    </Dialog>
  )
}

function LinkForm({ link, categories, onClose }: { link?: RegistrationLink; categories: Category[]; onClose: () => void }) {
  const camp = useCamp()
  const form = useForm<LinkInput>({ defaultValues: linkInput(link) })
  const { register, handleSubmit, formState: { errors } } = form
  const save = useSave((input: LinkInput) => (link ? api.put(`/camps/registration-links/${link.id}`, linkDetails(input)) : api.post(`${camp.api}/registration-links`, linkDetails(input))), {
    done: link ? "Link saved" : "Link added", onDone: onClose, showsOwnError: true,
  })
  const remove = useSave(() => api.remove(`/camps/registration-links/${link!.id}`), { done: "Link deleted", onDone: onClose })
  const toggle = useSave(() => api.patch(`/camps/registration-links/${link!.id}/toggle`), { done: link?.is_active ? "Link is off" : "Link is on", onDone: onClose })
  return (
    <FormDialog
      title={link ? `Edit ${link.name}` : "New link"} action={link ? "Save link" : "Add link"} save={save} onClose={onClose} onSubmit={handleSubmit((input) => save.mutate(input))}
      extra={link && <>
        {link.usage_count === 0 && <Button kind="danger" icon={Trash2} busy={remove.isPending} onClick={() => remove.mutate()}>Delete</Button>}
        <Button kind="line" busy={toggle.isPending} onClick={() => toggle.mutate()}>{link.is_active ? "Turn off" : "Turn on"}</Button>
      </>}
    >
      <Field label="Name" placeholder="Workers" error={errors.name} {...register("name", { required: "Fill this in", minLength: { value: 2, message: "At least 2 letters" } })} />
      <fieldset>
        <legend className="text-[13px] font-semibold">Who can use it</legend>
        <div className="grid sm:grid-cols-2">
          {categories.map((one) => <Tick key={one.id} label={one.name} value={one.id} {...register("allowed_categories", { validate: (ids) => ids.length > 0 || "Choose at least one" })} />)}
        </div>
        {errors.allowed_categories && <p role="alert" className="text-[13px] font-semibold text-danger">{errors.allowed_categories.message}</p>}
      </fieldset>
      <FieldRow>
        <Field label="Closes (optional)" type="date" {...register("closes")} />
        <Field label="Most people (optional)" type="number" min={1} error={errors.usage_limit} {...register("usage_limit", { min: { value: 1, message: "At least 1" } })} />
        <Field label="Fee, GHS (optional)" type="number" min={0} step="0.01" error={errors.fee} {...register("fee", { min: { value: 0, message: "Cannot be below zero" } })} />
      </FieldRow>
      <Tick label="A manager approves each person" hint="They get their code after you approve them" {...register("requires_approval")} />
      <Area label="Message on the form (optional)" {...register("form_description")} />
      <QuestionChoice form={form} />
    </FormDialog>
  )
}

function QuestionChoice({ form: { register, watch } }: { form: UseFormReturn<LinkInput> }) {
  const camp = useCamp()
  const questions = useGet<Question[]>(`${camp.api}/custom-fields`).data ?? []
  if (questions.length === 0) return null
  return (
    <fieldset>
      <legend className="text-[13px] font-semibold">Extra questions</legend>
      <Tick label="Ask all of them" {...register("asks_all")} />
      {!watch("asks_all") && questions.map((one) => <Tick key={one.id} label={one.field_name} value={one.id} {...register("question_ids")} />)}
    </fieldset>
  )
}
