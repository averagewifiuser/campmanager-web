import { Plus, Trash2, Utensils } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Page } from "@/components/layout/Page"
import { Button, ButtonLink } from "@/components/ui/button"
import { FormDialog } from "@/components/ui/dialog"
import { Field, FieldRow, Select } from "@/components/ui/fields"
import { Badge, Bar, Card, Choices, Empty, Hint, Load } from "@/components/ui/kit"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { count, sentence, today, weekday } from "@/lib/format"
import { mealDays } from "@/lib/program"
import type { Camp, Meal, MealTime } from "@/lib/types"

const TIMES: [MealTime, string][] = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["supper", "Supper"], ["snacks", "Snacks"]]


export function MealsPage() {
  const camp = useCamp()
  const meals = useGet<Meal[]>(`${camp.api}/meals`)
  const settings = useGet<Camp>(camp.api)
  const [picked, setPicked] = useState<string>()
  const [editing, setEditing] = useState<Meal | "new">()
  const days = mealDays(camp.start_date, camp.end_date, meals.data ?? [])
  const day = picked ?? (days.includes(today()) ? today() : days[0])
  const plates = settings.data?.plates_per_camper
  return (
    <Page title="Meals" actions={camp.can(["food"]) && <Button icon={Plus} onClick={() => setEditing("new")}>Add meal</Button>}>
      <Choices label="Day" options={days.map((one) => [one, weekday(one)])} value={day} onChange={setPicked} />
      {plates !== undefined && <Hint>Each camper gets {count(plates, "plate")} at each meal. {camp.is_manager ? "Change this in Setup." : ""}</Hint>}
      <Load from={meals}>
        {(rows) => {
          const shown = rows.filter((meal) => meal.date === day).sort((one, two) => order(one) - order(two))
          if (shown.length === 0) return <Card><Empty title="No meals on this day yet" /></Card>
          return <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{shown.map((meal) => <MealCard key={meal.id} meal={meal} onEdit={() => setEditing(meal)} />)}</div>
        }}
      </Load>
      {editing && <MealForm meal={editing === "new" ? undefined : editing} day={day} onClose={() => setEditing(undefined)} />}
    </Page>
  )
}

const order = (meal: Meal) => TIMES.findIndex(([key]) => key === meal.category)

function MealCard({ meal, onEdit }: { meal: Meal; onEdit: () => void }) {
  const camp = useCamp()
  return (
    <Card title={sentence(meal.category)} action={meal.left === 0 && <Badge tone="bad">None left</Badge>}>
      <div><b>{meal.name}</b><Hint>From {meal.vendor}</Hint></div>
      <Bar label={`${meal.served} served`} value={`${meal.left} left of ${meal.quantity}`} part={meal.served} whole={meal.quantity} />
      <div className="mt-auto flex flex-wrap gap-3">
        {camp.can(["food_allocations"]) && <ButtonLink icon={Utensils} className="flex-1" to={camp.to(`meals/${meal.id}/serve`)}>Serve</ButtonLink>}
        {camp.can(["food"]) && <Button kind="line" aria-label={`Edit ${meal.name}`} onClick={onEdit}>Edit</Button>}
      </div>
    </Card>
  )
}

type MealInput = Pick<Meal, "name" | "category" | "vendor" | "date" | "quantity">

function MealForm({ meal, day, onClose }: { meal?: Meal; day: string; onClose: () => void }) {
  const camp = useCamp()
  const { register, handleSubmit, formState: { errors } } = useForm<MealInput>({
    defaultValues: meal ? { name: meal.name, category: meal.category, vendor: meal.vendor, date: meal.date, quantity: meal.quantity } : { category: "lunch", date: day },
  })
  const save = useSave((input: MealInput) => {
    const details = { ...input, date: `${input.date}T00:00:00` }
    return meal ? api.put(`/camps/foods/${meal.id}`, details) : api.post(`${camp.api}/foods`, details)
  }, { done: meal ? "Meal saved" : "Meal added", onDone: onClose, showsOwnError: true })
  const remove = useSave(() => api.remove(`/camps/foods/${meal!.id}`), { done: "Meal deleted", onDone: onClose })
  const long = { required: "Fill this in", minLength: { value: 2, message: "At least 2 letters" } }
  return (
    <FormDialog
      title={meal ? "Edit meal" : "Add a meal"} action={meal ? "Save meal" : "Add meal"} save={save} onClose={onClose}
      onSubmit={handleSubmit((input) => save.mutate(input))}
      extra={meal && meal.served === 0 && <Button kind="danger" icon={Trash2} busy={remove.isPending} onClick={() => remove.mutate()}>Delete</Button>}
    >
      <FieldRow>
        <Select label="Meal" options={TIMES} {...register("category")} />
        <Field label="Day" type="date" error={errors.date} {...register("date", { required: "Choose a day" })} />
      </FieldRow>
      <Field label="Menu" placeholder="Jollof rice and chicken" error={errors.name} {...register("name", long)} />
      <FieldRow>
        <Field label="Cooked by" error={errors.vendor} {...register("vendor", long)} />
        <Field label="Plates prepared" type="number" min={1} hint="All the plates, including any already served." error={errors.quantity} {...register("quantity", { valueAsNumber: true, required: "Fill this in", min: { value: 1, message: "At least 1" } })} />
      </FieldRow>
    </FormDialog>
  )
}
