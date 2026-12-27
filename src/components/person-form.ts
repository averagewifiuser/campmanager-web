import type { Answer, PersonDetails, Question, Sex } from "@/lib/types"

/** What the boxes hold. Browsers give text for everything. */
export interface PersonInput {
  surname: string
  middle_name: string
  last_name: string
  age: string
  sex: Sex | ""
  email: string
  phone_number: string
  emergency_contact_name: string
  emergency_contact_phone: string
  church_id: string
  category_id: string
  answers: Record<string, string | string[]>
}

export const ADULT = 18
export const PHONE = { value: /^\+?[\d\s()-]{9,20}$/, message: "Enter a full phone number" }
export const EMAIL = { value: /^\S+@\S+\.\S+$/, message: "Enter a full email address" }

export function blankPerson(category_id = ""): PersonInput {
  return {
    surname: "", middle_name: "", last_name: "", age: "", sex: "", email: "", phone_number: "",
    emergency_contact_name: "", emergency_contact_phone: "", church_id: "", category_id, answers: {},
  }
}

export function inputFrom(person: PersonDetails, questions: Question[]): PersonInput {
  const answers = questions.map((one) => [one.id, answerInput(one, person.custom_field_responses?.[one.id])])
  return {
    ...person, age: String(person.age), middle_name: person.middle_name ?? "", email: person.email ?? "",
    answers: Object.fromEntries(answers),
  }
}

function answerInput(question: Question, answer: Answer | undefined): string | string[] {
  if (question.field_type !== "checkbox") return Array.isArray(answer) ? answer.join(", ") : String(answer ?? "")
  if (Array.isArray(answer)) return answer
  return answer ? [String(answer)] : []
}

/** What the API takes: numbers as numbers, and nothing instead of an empty email. */
export function detailsFrom({ answers, ...input }: PersonInput): PersonDetails {
  // A lone box that is not ticked gives false, which would count as an answer
  const given = Object.entries(answers).map(([id, answer]) => [id, answer || ""])
  return {
    surname: input.surname.trim(), middle_name: input.middle_name.trim(), last_name: input.last_name.trim(),
    age: Number(input.age), sex: input.sex as Sex, email: input.email.trim() || null,
    phone_number: input.phone_number.trim(), emergency_contact_name: input.emergency_contact_name.trim(),
    emergency_contact_phone: input.emergency_contact_phone.trim(), church_id: input.church_id,
    category_id: input.category_id, custom_field_responses: Object.fromEntries(given),
  }
}

/** Families share a phone, a church and a contact, so the next person starts with those. */
export function nextPerson(first: PersonInput, category_id?: string): PersonInput {
  const { phone_number, email, church_id, emergency_contact_name, emergency_contact_phone } = first
  return { ...blankPerson(category_id), phone_number, email, church_id, emergency_contact_name, emergency_contact_phone }
}
