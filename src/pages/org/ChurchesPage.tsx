import { Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { SearchField } from "@/components/SearchField"
import { Page } from "@/components/layout/Page"
import { Button } from "@/components/ui/button"
import { Dialog, FormDialog } from "@/components/ui/dialog"
import { Field, FieldRow, Select } from "@/components/ui/fields"
import { FilePick } from "@/components/ui/file-pick"
import { Card, Hint, Load, Pager, Problem } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet, useSave } from "@/hooks/useData"
import { useSlices } from "@/hooks/useSlices"
import { api } from "@/lib/api"
import { managedOrganisation, useUser } from "@/lib/auth"
import { type ChurchInput, churchesFromSheet } from "@/lib/churches"
import { readSheet } from "@/lib/files"
import { count } from "@/lib/format"
import type { Church } from "@/lib/types"

type Open = { kind: "church"; church?: Church } | { kind: "import" }

export function ChurchesPage() {
  const base = `/organisations/${managedOrganisation(useUser())!.id}/churches`
  const churches = useGet<Church[]>(base)
  const [open, setOpen] = useState<Open>()
  const close = () => setOpen(undefined)
  return (
    <Page title="Churches" actions={<><Button kind="line" onClick={() => setOpen({ kind: "import" })}>Import a list</Button><Button icon={Plus} onClick={() => setOpen({ kind: "church" })}>Add church</Button></>}>
      <Card><Load from={churches}>{(rows) => <ChurchList churches={rows} onOpen={(church) => setOpen({ kind: "church", church })} />}</Load></Card>
      {open?.kind === "church" && <ChurchForm base={base} church={open.church} onClose={close} />}
      {open?.kind === "import" && <ImportDialog base={base} onClose={close} />}
    </Page>
  )
}

const valuesOf = (churches: Church[], field: "region" | "district"): [string, string][] =>
  [...new Set(churches.map((church) => church[field]))].filter((value): value is string => Boolean(value)).sort().map((value) => [value, value])

function ChurchList({ churches, onOpen }: { churches: Church[]; onOpen: (church: Church) => void }) {
  const [text, setText] = useState("")
  const [region, setRegion] = useState("")
  const [district, setDistrict] = useState("")
  const inRegion = churches.filter((church) => !region || church.region === region)
  const matches = inRegion.filter((church) =>
    `${church.name} ${church.district ?? ""} ${church.area ?? ""}`.toLowerCase().includes(text.trim().toLowerCase()) && (!district || church.district === district))
  const { rows, pager } = useSlices(matches)
  const columns: Column<Church>[] = [
    { head: "Church", cell: (church) => <span className="font-semibold">{church.name}</span> },
    { head: "District", cell: (church) => church.district || "Not given" },
    { head: "Area", cell: (church) => church.area || "Not given" },
    { head: "Region", cell: (church) => church.region || "Not given" },
    { head: "Campers", cell: (church) => church.campers },
    { cell: (church) => <Button kind="line" className="max-md:w-full" aria-label={`Edit ${church.name}`} onClick={() => onOpen(church)}>Edit</Button> },
  ]
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_1fr]">
        <SearchField className="col-span-2 md:col-span-1" label="Search" placeholder="Church, district or area" value={text} onChange={setText} />
        <Select label="Region" blank="All regions" options={valuesOf(churches, "region")} value={region} onChange={(event) => {
          setRegion(event.target.value)
          setDistrict("")
        }} />
        <Select label="District" blank="All districts" options={valuesOf(inRegion, "district")} value={district} onChange={(event) => setDistrict(event.target.value)} />
      </div>
      <Table label="Churches" rows={rows} columns={columns} empty={churches.length ? "No church matches" : "No churches yet"} />
      <Pager {...pager} />
    </>
  )
}

function ChurchForm({ base, church, onClose }: { base: string; church?: Church; onClose: () => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<ChurchInput>({
    defaultValues: { name: church?.name ?? "", district: church?.district ?? "", area: church?.area ?? "", region: church?.region ?? "" },
  })
  const save = useSave((input: ChurchInput) => (church ? api.put(`${base}/${church.id}`, input) : api.post(base, input)), { done: church ? "Church saved" : "Church added", onDone: onClose, showsOwnError: true })
  const remove = useSave(() => api.remove(`${base}/${church!.id}`), { done: "Church deleted", onDone: onClose })
  return (
    <FormDialog
      title={church ? "Edit church" : "Add a church"} action={church ? "Save church" : "Add church"} save={save} onClose={onClose} onSubmit={handleSubmit((input) => save.mutate(input))}
      extra={church?.campers === 0 && <Button kind="danger" icon={Trash2} busy={remove.isPending} onClick={() => remove.mutate()}>Delete</Button>}
    >
      <Field label="Name" error={errors.name} {...register("name", { required: "Fill this in", minLength: { value: 2, message: "At least 2 letters" } })} />
      <FieldRow>
        <Field label="District (optional)" {...register("district")} />
        <Field label="Area (optional)" {...register("area")} />
        <Field label="Region (optional)" {...register("region")} />
      </FieldRow>
    </FormDialog>
  )
}

function ImportDialog({ base, onClose }: { base: string; onClose: () => void }) {
  const [churches, setChurches] = useState<ChurchInput[]>()
  const read = useSave(async (file: File) => churchesFromSheet(await readSheet(file)), { onDone: setChurches, showsOwnError: true })
  const add = useSave(() => api.post<{ added: number; skipped: number }>(`${base}/import`, { churches }), {
    done: ({ added, skipped }) => `${count(added, "church", "churches")} added${skipped ? `, ${skipped} already on your list` : ""}`,
    onDone: onClose, showsOwnError: true,
  })
  return (
    <Dialog title="Import churches" onClose={onClose}>
      <Hint>An Excel or CSV file with a Name column. District, Area and Region are optional. Churches already on your list are skipped.</Hint>
      <FilePick label={churches ? "Choose another file" : "Choose a file"} accept=".csv,.xlsx,.xls" onFile={(file) => read.mutate(file)} />
      <Problem error={read.error ?? add.error} />
      {churches && <Button busy={add.isPending} onClick={() => add.mutate()}>Import {count(churches.length, "church", "churches")}</Button>}
    </Dialog>
  )
}
