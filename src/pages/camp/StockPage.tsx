import { Check, Minus, Plus, Trash2, X } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button } from "@/components/ui/button"
import { Confirm, FormDialog } from "@/components/ui/dialog"
import { Area, Field, FieldRow, type Option, Select } from "@/components/ui/fields"
import { Badge, Card, Load } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { money } from "@/lib/format"
import type { StockItem } from "@/lib/types"

const KINDS: Option[] = [["shirts", "T-shirts"], ["hoodies", "Hoodies"], ["sweat-shirts", "Sweatshirts"], ["caps", "Caps"], ["wristbands", "Wristbands"], ["keychain", "Keychains"], ["other", "Other"]]
const LOW = 5

export function StockPage() {
  const camp = useCamp()
  const items = useGet<StockItem[]>(`${camp.api}/inventory`)
  const [editing, setEditing] = useState<StockItem | "new">()
  const columns: Column<StockItem>[] = [
    { head: "Item", cell: (item) => <span><span className="font-semibold">{item.name}</span>{item.description && <span className="block text-[13px] font-normal text-sub">{item.description}</span>}</span> },
    { head: "Kind", cell: (item) => KINDS.find(([key]) => key === item.inventory_type)?.[1] },
    { head: "Price", cell: (item) => money(item.cost) },
    { head: "In stock", cell: (item) => item.quantity },
    { head: "Status", cell: (item) => <StockBadge left={item.quantity} /> },
    { cell: (item) => <Button kind="line" className="max-md:w-full" aria-label={`Edit ${item.name}`} onClick={() => setEditing(item)}>Edit</Button> },
  ]
  return (
    <Page title="Stock" actions={<Button icon={Plus} onClick={() => setEditing("new")}>Add item</Button>}>
      <SectionTabs section="shop" />
      <Card><Load from={items}>{(rows) => <Table label="Stock" rows={rows} columns={columns} empty="Nothing in stock yet" />}</Load></Card>
      {editing && <ItemForm item={editing === "new" ? undefined : editing} onClose={() => setEditing(undefined)} />}
    </Page>
  )
}

function StockBadge({ left }: { left: number }) {
  if (left <= 0) return <Badge tone="bad" icon={X}>Sold out</Badge>
  return left <= LOW ? <Badge tone="warn" icon={Minus}>Low</Badge> : <Badge tone="ok" icon={Check}>In stock</Badge>
}

interface ItemInput {
  name: string
  inventory_type: string
  cost: string
  quantity: number
  description: string
}

function ItemForm({ item, onClose }: { item?: StockItem; onClose: () => void }) {
  const camp = useCamp()
  const [isDeleting, setDeleting] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<ItemInput>({
    defaultValues: item
      ? { name: item.name, inventory_type: item.inventory_type, cost: String(Number(item.cost)), quantity: item.quantity, description: item.description ?? "" }
      : { inventory_type: "shirts" },
  })
  const save = useSave((input: ItemInput) => (item ? api.put(`/camps/inventory/${item.id}`, input) : api.post(`${camp.api}/inventory`, input)), { done: item ? "Item saved" : "Item added", onDone: onClose, showsOwnError: true })
  const remove = useSave(() => api.remove(`/camps/inventory/${item!.id}`), { done: "Item deleted", onDone: onClose, showsOwnError: true })
  if (isDeleting) return <Confirm title={`Delete ${item!.name}?`} action="Delete item" save={{ ...remove, mutate: () => remove.mutate() }} onClose={() => setDeleting(false)}>Past sales of it are kept.</Confirm>
  const needed = { required: "Fill this in" }
  return (
    <FormDialog
      title={item ? `Edit ${item.name}` : "Add an item"} action={item ? "Save item" : "Add item"} save={save} onClose={onClose} onSubmit={handleSubmit((input) => save.mutate(input))}
      extra={item && <Button kind="danger" icon={Trash2} onClick={() => setDeleting(true)}>Delete</Button>}
    >
      <FieldRow>
        <Field label="Name" error={errors.name} {...register("name", needed)} />
        <Select label="Kind" options={KINDS} {...register("inventory_type")} />
      </FieldRow>
      <FieldRow>
        <Field label="Price (GHS)" type="number" inputMode="decimal" step="0.01" min={0} error={errors.cost} {...register("cost", { ...needed, min: { value: 0, message: "Cannot be below zero" } })} />
        <Field label="In stock" type="number" inputMode="numeric" min={0} error={errors.quantity} {...register("quantity", { ...needed, valueAsNumber: true, min: { value: 0, message: "Cannot be below zero" } })} />
      </FieldRow>
      <Area label="Description (optional)" placeholder="Sizes, colours" {...register("description")} />
    </FormDialog>
  )
}
