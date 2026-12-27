import { api } from "./api"
import type { Cell } from "./files"
import { count, day, fullName, sentence } from "./format"
import type { Answer, CamperRow, Church, Question } from "./types"

const MOST_PER_PAGE = 200

/** Every camper the filters match, however many pages that takes. */
export async function allCampers(campPath: string, filters: object): Promise<CamperRow[]> {
  const rows: CamperRow[] = []
  for (let page = 1; ; page += 1) {
    const { data, pagination } = await api.page<CamperRow>(`${campPath}/registrations`, { ...filters, page, per_page: MOST_PER_PAGE })
    rows.push(...data)
    if (data.length === 0 || rows.length >= pagination.total) return rows
  }
}

/** By church, then family name, so printed cards can be handed out a church at a time. */
export const byChurch = (campers: CamperRow[]) => [...campers].sort((one, other) =>
  (one.church_name ?? "").localeCompare(other.church_name ?? "") || one.last_name.localeCompare(other.last_name) || one.surname.localeCompare(other.surname))

export function answerText(answer: Answer | undefined): string {
  if (answer === null || answer === undefined) return ""
  if (typeof answer === "boolean") return answer ? "Yes" : "No"
  return Array.isArray(answer) ? answer.join(", ") : String(answer)
}

/** One row of the spreadsheet: details, money, and a column for every question. */
export function sheetRow(camper: CamperRow, churches: Church[], questions: Question[]): Record<string, Cell> {
  const church = churches.find((one) => one.id === camper.church_id)
  const answers = questions.map((one) => [one.field_name, answerText(camper.custom_field_responses?.[one.id])])
  return {
    Code: camper.camper_code, Name: fullName(camper), Age: camper.age, Sex: sentence(camper.sex),
    Phone: camper.phone_number, Email: camper.email, Church: camper.church_name, District: church?.district,
    Region: church?.region, Category: camper.category_name,
    "Emergency contact": camper.emergency_contact_name, "Emergency phone": camper.emergency_contact_phone,
    Room: camper.room, "Fee (GHS)": camper.total_amount, "Paid (GHS)": camper.total_payments,
    "Owes (GHS)": Math.max(camper.outstanding_balance, 0), Arrived: camper.has_checked_in ? "Yes" : "No",
    Registered: day(camper.registration_date), ...Object.fromEntries(answers),
  }
}

export const sexAndAge = (camper: Pick<CamperRow, "sex" | "age">) => `${sentence(camper.sex)}, ${camper.age}`

export const places = (left: number) => (left <= 0 ? "No places left" : `${count(left, "place")} left`)
