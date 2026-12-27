import { Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button } from "@/components/ui/button"
import { FormDialog } from "@/components/ui/dialog"
import { Field, FieldRow, Select, Tick } from "@/components/ui/fields"
import { Badge, Card, Hint, Load } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { type CategoryInput, categoryDetails, categoryInput, discountText, priceAfter } from "@/lib/fees"
import { money } from "@/lib/format"
import type { Camp, Category } from "@/lib/types"

export function CategoriesPage() {
  const camp = useCamp()
  const settings = useGet<Camp>(camp.api)
  const categories = useGet<Category[]>(`${camp.api}/categories`)
  const [editing, setEditing] = useState<Category | "new">()
  const fee = Number(settings.data?.base_fee ?? 0)
  const columns: Column<Category>[] = [
    { head: "Category", cell: (one) => <span className="flex flex-wrap items-center gap-2 font-semibold">{one.name}{one.is_default && <Badge tone="blue">Default</Badge>}</span> },
    { head: "Discount", cell: discountText },
    { head: "Camper pays", cell: (one) => <span className="font-semibold">{money(priceAfter(fee, one))}</span> },
    { cell: (one) => <Button kind="line" className="max-md:w-full" aria-label={`Edit ${one.name}`} onClick={() => setEditing(one)}>Edit</Button> },
  ]
  return (
    <Page title="Setup" actions={<Button icon={Plus} onClick={() => setEditing("new")}>Add category</Button>}>
      <SectionTabs section="setup" />
      <Load from={settings}>
        {() => (
          <Card title="Categories and fees">
            <Hint>The camp fee is {money(fee)}. A category can lower it. People already registered keep the fee they signed up with.</Hint>
            <Load from={categories}>{(rows) => <Table label="Categories" rows={rows} columns={columns} empty="Add at least one category so people can register" />}</Load>
          </Card>
        )}
      </Load>
      {editing && <CategoryForm category={editing === "new" ? undefined : editing} fee={fee} onClose={() => setEditing(undefined)} />}
    </Page>
  )
}

function CategoryForm({ category, fee, onClose }: { category?: Category; fee: number; onClose: () => void }) {
  const camp = useCamp()
  const { register, handleSubmit, watch, formState: { errors } } = useForm<CategoryInput>({ defaultValues: categoryInput(category) })
  const save = useSave((input: CategoryInput) => (category ? api.put(`/camps/categories/${category.id}`, categoryDetails(input)) : api.post(`${camp.api}/categories`, categoryDetails(input))), {
    done: category ? "Category saved" : "Category added", onDone: onClose, showsOwnError: true,
  })
  const remove = useSave(() => api.remove(`/camps/categories/${category!.id}`), { done: "Category deleted", onDone: onClose })
  const input = watch()
  const most = input.kind === "percent" ? 100 : fee
  return (
    <FormDialog
      title={category ? `Edit ${category.name}` : "Add a category"} action={category ? "Save category" : "Add category"} save={save} onClose={onClose} onSubmit={handleSubmit((values) => save.mutate(values))}
      extra={category && <Button kind="danger" icon={Trash2} busy={remove.isPending} onClick={() => remove.mutate()}>Delete</Button>}
    >
      <Field label="Name" placeholder="Youth" error={errors.name} {...register("name", { required: "Fill this in", minLength: { value: 2, message: "At least 2 letters" } })} />
      <FieldRow>
        <Select label="Discount" options={[["none", "None"], ["percent", "Percentage"], ["amount", "Amount off"]]} {...register("kind")} />
        {input.kind !== "none" && <Field label={input.kind === "percent" ? "Percent off" : "GHS off"} type="number" inputMode="decimal" min={0} step="0.01" error={errors.value} {...register("value", { required: "Fill this in", min: { value: 0, message: "Cannot be below zero" }, max: { value: most, message: `At most ${most}` } })} />}
      </FieldRow>
      <Hint>Campers in this category pay {money(priceAfter(fee, categoryDetails(input)))}.</Hint>
      <Tick label="Chosen first on the form" {...register("is_default")} />
    </FormDialog>
  )
}
