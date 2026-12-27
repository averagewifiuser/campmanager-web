import type { UseFormReturn } from "react-hook-form"
import { money } from "@/lib/format"
import type { Question, SignUpForm } from "@/lib/types"
import { ADULT, EMAIL, PHONE, type PersonInput } from "./person-form"
import { Field, FieldRow, Select, Tick } from "./ui/fields"

type Form = UseFormReturn<PersonInput>
type Choices = Pick<SignUpForm, "churches" | "categories" | "questions">

const SEXES: [string, string][] = [["female", "Female"], ["male", "Male"], ["other", "Other"]]
const NEEDED = "Fill this in"

export function NameFields({ form }: { form: Form }) {
  const { register, formState: { errors } } = form
  return (
    <>
      <FieldRow>
        <Field label="First name" autoComplete="given-name" error={errors.surname} {...register("surname", { required: NEEDED })} />
        <Field label="Middle name (optional)" autoComplete="additional-name" {...register("middle_name")} />
      </FieldRow>
      <Field label="Surname" autoComplete="family-name" error={errors.last_name} {...register("last_name", { required: NEEDED })} />
      <div className="grid grid-cols-2 items-start gap-3">
        <Field label="Age" type="number" inputMode="numeric" min={1} max={150} error={errors.age} {...register("age", { required: NEEDED, min: { value: 1, message: "Enter an age in years" }, max: { value: 150, message: "Enter an age in years" } })} />
        <Select label="Sex" blank="Choose" options={SEXES} error={errors.sex} {...register("sex", { required: "Choose one" })} />
      </div>
    </>
  )
}

export function ContactFields({ form }: { form: Form }) {
  const { register, watch, formState: { errors } } = form
  const age = Number(watch("age"))
  const isChild = age > 0 && age < ADULT
  const who = isChild ? "Parent or guardian" : "Emergency contact"
  return (
    <>
      <FieldRow>
        <Field label="Phone" type="tel" autoComplete="tel" hint="Codes and updates go to this phone." error={errors.phone_number} {...register("phone_number", { required: NEEDED, pattern: PHONE })} />
        <Field label="Email (optional)" type="email" autoComplete="email" error={errors.email} {...register("email", { pattern: EMAIL })} />
      </FieldRow>
      <FieldRow>
        <Field label={`${who} name`} error={errors.emergency_contact_name} {...register("emergency_contact_name", { required: NEEDED, minLength: { value: 2, message: "Enter their full name" } })} />
        <Field label={`${who} phone`} type="tel" error={errors.emergency_contact_phone} {...register("emergency_contact_phone", { required: NEEDED, pattern: PHONE })} />
      </FieldRow>
    </>
  )
}

export function CampFields({ form, choices, fixedCategory }: { form: Form; choices: Choices; fixedCategory?: boolean }) {
  const { register, formState: { errors } } = form
  const categories = choices.categories.map((one): [string, string] => [one.id, `${one.name}, ${Number(one.price) > 0 ? money(one.price) : "free"}`])
  return (
    <>
      <Select label="Church" blank="Choose your church" options={choices.churches.map((one) => [one.id, [one.name, one.district].filter(Boolean).join(", ")])} error={errors.church_id} {...register("church_id", { required: "Choose a church" })} />
      {!fixedCategory && <Select label="Category" blank="Choose a category" options={categories} error={errors.category_id} {...register("category_id", { required: "Choose a category" })} />}
      {choices.questions.map((question) => <QuestionField key={question.id} form={form} question={question} />)}
    </>
  )
}

function QuestionField({ form, question }: { form: Form; question: Question }) {
  const { register, formState: { errors } } = form
  const error = errors.answers?.[question.id] as Parameters<typeof Field>[0]["error"]
  const label = question.is_required ? question.field_name : `${question.field_name} (optional)`
  const rules = register(`answers.${question.id}`, { validate: (value) => !question.is_required || Boolean(value?.length) || "Answer this question" })
  const options = question.options ?? []
  if (question.field_type === "dropdown") return <Select label={label} blank="Choose" options={options.map((one) => [one, one])} error={error} {...rules} />
  if (question.field_type !== "checkbox") return <Field label={label} type={question.field_type} error={error} {...rules} />
  return (
    <fieldset>
      <legend className="mb-1 text-[13px] font-semibold">{label}</legend>
      {(options.length ? options : ["Yes"]).map((one) => <Tick key={one} label={one} value={one} {...rules} />)}
      {error && <p role="alert" className="text-[13px] font-semibold text-danger">{error.message}</p>}
    </fieldset>
  )
}
