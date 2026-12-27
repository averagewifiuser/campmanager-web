import type { UseFormReturn } from "react-hook-form"
import { useGet } from "@/hooks/useData"
import { JOBS, PERMISSION_LABELS } from "@/lib/access"
import type { JobInput } from "@/lib/team"
import type { Camp } from "@/lib/types"
import { Field, FieldRow, type Option, Select, Tick } from "../ui/fields"

const ALL_JOBS: Option[] = Object.entries(JOBS).map(([key, { label }]) => [key, label])
const CAMP_JOBS = ALL_JOBS.filter(([key]) => key !== "manager")

/** Which job, in which camp, and until when. Jobs end with the camp unless a day is given. */
export function JobFields<T extends JobInput>({ form, canManage, fixedCamp }: { form: UseFormReturn<T>; canManage?: boolean; fixedCamp?: boolean }) {
  // These boxes are part of every form that uses them, whatever else it holds
  const { register, watch, formState: { errors } } = form as unknown as UseFormReturn<JobInput>
  const camps = useGet<Camp[]>("/camps")
  const job = watch("job")
  return (
    <>
      <FieldRow>
        <Select label="Job" options={canManage ? ALL_JOBS : CAMP_JOBS} {...register("job")} />
        {job !== "manager" && !fixedCamp && <Select label="Camp" blank="Choose a camp" options={(camps.data ?? []).map((camp) => [camp.id, camp.name])} error={errors.camp_id} {...register("camp_id", { required: "Choose a camp" })} />}
        {job !== "manager" && <Field label="Access ends (optional)" type="date" hint="Empty means when the camp ends" {...register("access_ends")} />}
      </FieldRow>
      {job === "custom" && (
        <fieldset>
          <legend className="text-[13px] font-semibold">Pages they can open</legend>
          <div className="grid sm:grid-cols-2">
            {Object.entries(PERMISSION_LABELS).map(([key, label]) => <Tick key={key} label={label} value={key} {...register("permissions", { validate: (chosen) => chosen.length > 0 || "Choose at least one page" })} />)}
          </div>
          {errors.permissions && <p role="alert" className="text-[13px] font-semibold text-danger">{errors.permissions.message}</p>}
        </fieldset>
      )}
    </>
  )
}
