import type { UseFormReturn } from "react-hook-form"
import type { CampInput } from "@/lib/camp-form"
import { Area, Field, FieldRow } from "../ui/fields"
import { Card } from "../ui/kit"

const needed = { required: "Fill this in" }

/** What every camp needs, on both the new camp page and its details page. */
export function CampFields({ form }: { form: UseFormReturn<CampInput> }) {
  const { register, formState: { errors } } = form
  return (
    <>
      <Card title="Camp details">
        <Field label="Camp name" error={errors.name} {...register("name", { ...needed, minLength: { value: 2, message: "At least 2 letters" } })} />
        <FieldRow>
          <Field label="Starts" type="date" error={errors.start_date} {...register("start_date", needed)} />
          <Field label="Ends" type="date" error={errors.end_date} {...register("end_date", { ...needed, validate: (value, all) => value >= all.start_date || "The camp cannot end before it starts" })} />
        </FieldRow>
        <Field label="Location" error={errors.location} {...register("location", { ...needed, minLength: { value: 2, message: "At least 2 letters" } })} />
        <Area label="About the camp (optional)" hint="People see this on the registration form." maxLength={1000} {...register("description")} />
      </Card>
      <Card title="Places and fee">
        <FieldRow>
          <Field label="Places" type="number" inputMode="numeric" min={1} error={errors.capacity} {...register("capacity", { ...needed, valueAsNumber: true, min: { value: 1, message: "At least 1" } })} />
          <Field label="Fee (GHS)" type="number" inputMode="decimal" min={0} step="0.01" error={errors.base_fee} {...register("base_fee", { ...needed, min: { value: 0, message: "Cannot be below zero" } })} />
          <Field label="Registration closes" type="date" error={errors.closes} {...register("closes", { ...needed, validate: (value, all) => value <= all.start_date || "Choose the day the camp starts, or earlier" })} />
        </FieldRow>
      </Card>
    </>
  )
}
