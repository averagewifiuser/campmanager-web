import { describe, expect, it } from "vitest"
import { camper, signUpForm } from "@/test/data"
import { EMAIL, PHONE, blankPerson, detailsFrom, inputFrom, nextPerson } from "./person-form"

const ama = { ...blankPerson("youth"), surname: " Ama ", last_name: "Mensah", age: "16", sex: "female" as const, phone_number: "0240000001", church_id: "ch1", emergency_contact_name: "Efua", emergency_contact_phone: "0240000002" }

describe("what the form sends", () => {
  it("trims, uses numbers, and sends nothing for an empty email", () => {
    expect(detailsFrom(ama)).toMatchObject({ surname: "Ama", age: 16, email: null, category_id: "youth" })
  })
  it("does not count an unticked box as an answer", () => {
    expect(detailsFrom({ ...ama, answers: { q: false as never, r: [], s: "M" } }).custom_field_responses).toEqual({ q: "", r: [], s: "M" })
  })
})

describe("editing someone", () => {
  it("fills every box from the record, and saves back the same record", () => {
    const { questions } = signUpForm
    const before = camper({ custom_field_responses: { q1: "M", q2: ["Music"] } })
    expect(inputFrom(before, questions).answers).toEqual({ q1: "M", q2: ["Music"] })
    expect(detailsFrom(inputFrom(before, questions))).toMatchObject({ surname: "Ama", age: 16, email: null, custom_field_responses: { q1: "M", q2: ["Music"] } })
  })
  it("copes with answers saved before a question changed its kind", () => {
    const answers = (q1: never, q2: never) => inputFrom(camper({ custom_field_responses: { q1, q2 } }), signUpForm.questions).answers
    expect(answers(["S", "M"] as never, "Music" as never)).toEqual({ q1: "S, M", q2: ["Music"] })
    expect(answers(undefined as never, undefined as never)).toEqual({ q1: "", q2: [] })
  })
})

it("starts the next family member with what families share", () => {
  expect(nextPerson(ama, "child")).toEqual({ ...blankPerson("child"), phone_number: "0240000001", church_id: "ch1", emergency_contact_name: "Efua", emergency_contact_phone: "0240000002" })
})

it("knows a phone number and an email from a mistake", () => {
  expect(["0240000001", "+233 24 000 0001", "024", "phone"].map((one) => PHONE.value.test(one))).toEqual([true, true, false, false])
  expect(["a@b.co", "a@b", "a b@c.d"].map((one) => EMAIL.value.test(one))).toEqual([true, false, false])
})
