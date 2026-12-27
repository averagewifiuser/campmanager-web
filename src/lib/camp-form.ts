import type { Camp } from "./types"

export interface CampInput {
  name: string
  start_date: string
  end_date: string
  location: string
  description: string
  capacity: number
  base_fee: string
  closes: string
  /** Set once the camp exists. */
  allow_unpaid_checkin?: boolean
  plates_per_camper?: number
}

export function campInput(camp: Camp): CampInput {
  const { name, start_date, end_date, location, capacity, allow_unpaid_checkin, plates_per_camper } = camp
  return {
    name, start_date, end_date, location, capacity, allow_unpaid_checkin, plates_per_camper, description: camp.description ?? "",
    base_fee: String(Number(camp.base_fee)), closes: camp.registration_deadline.slice(0, 10),
  }
}

/** Registration stays open to the end of its last day. */
export const endOfDay = (day: string) => `${day}T23:59:00`

export function campDetails({ closes, ...input }: CampInput) {
  return { ...input, registration_deadline: endOfDay(closes) }
}

export type CampState = "now" | "past" | "open" | "closed"

/** Where a camp is in its life, from its dates and whether registration is open. */
export function campState(camp: Pick<Camp, "start_date" | "end_date" | "is_active" | "registration_deadline">, day: string): CampState {
  if (camp.end_date < day) return "past"
  if (camp.start_date <= day) return "now"
  return camp.is_active && camp.registration_deadline.slice(0, 10) >= day ? "open" : "closed"
}
