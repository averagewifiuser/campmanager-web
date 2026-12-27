/** Made-up records in the shapes the API sends. */
import type { Camp, CamperDetail, Category, LedgerEntry, Meal, MyCamp, Overview, Payment, Permission, Room, SignUpForm, User } from "@/lib/types"

export const CAMP = "/camps/c1"
export const myCamp: MyCamp = {
  id: "c1", name: "Sample Camp", organisation_id: "o1", start_date: "2026-12-27", end_date: "2026-12-30",
  is_active: true, is_manager: true, job: null, permissions: [],
}
export const manager: User = {
  id: "u1", email: "manager@example.com", phone: null, full_name: "Efua Mensah", has_password: true,
  organisations: [{ id: "o1", name: "Sample Church", colour: "#1F4E8C", logo_url: null, is_manager: true }], camps: [myCamp],
}
export const volunteer = (...permissions: Permission[]): User => ({
  ...manager, id: "u2", full_name: "Kojo Addo", organisations: [{ ...manager.organisations[0], is_manager: false }],
  camps: [{ ...myCamp, is_manager: false, job: "custom", permissions }],
})
export const camp: Camp = {
  ...myCamp, location: "Accra", base_fee: "300.00", capacity: 120, description: "Four days", registration_deadline: "2026-12-26T23:59:00",
  allow_unpaid_checkin: true, plates_per_camper: 1, registered: 65,
}
export const churches = [{ id: "ch1", name: "Bethel", district: "Tema", area: null, region: "Greater Accra", campers: 3 }]

export const camper = (changes: Partial<CamperDetail> = {}): CamperDetail => ({
  id: "p1", camp_id: "c1", camper_code: "ABC123", surname: "Ama", middle_name: null, last_name: "Mensah", age: 16, sex: "female", email: null,
  phone_number: "0240000001", emergency_contact_name: "Efua Mensah", emergency_contact_phone: "0240000002", church_id: "ch1", category_id: "youth",
  custom_field_responses: { q1: "M" }, status: "registered", group_id: null, has_checked_in: false, checked_in_at: null, registration_date: "2026-12-01T10:00:00",
  total_amount: 300, total_payments: 0, outstanding_balance: 300, church_name: "Bethel", category_name: "Youth", room: null,
  group_name: null, link_name: null, checked_in_by_name: null, answers: [{ question: "T-shirt size", answer: "M" }], ...changes,
})

export const signUpForm: SignUpForm = {
  state: "open", organisation: { id: "o1", name: "Sample Church", colour: "#0F6E6E", logo_url: null }, link: null, churches,
  camp: { id: "c1", name: "Sample Camp", location: "Accra", description: "Four days of worship", start_date: "2026-12-27", end_date: "2026-12-30", registration_deadline: "2099-12-26T23:59:00" },
  categories: [{ id: "youth", name: "Youth", is_default: true, price: "300.00" }, { id: "child", name: "Children", is_default: false, price: "150.00" }],
  questions: [
    { id: "q1", field_name: "T-shirt size", field_type: "dropdown", is_required: true, options: ["S", "M"], order: 0 },
    { id: "q2", field_name: "Workshops", field_type: "checkbox", is_required: false, options: ["Music", "Media"], order: 1 },
  ],
}

export const overview: Overview = {
  capacity: 120, places_left: 55, registered: 65, checked_in: 20, pending: 2, waiting: 3, churches: 4, without_room: 5, beds: 80, day: "2026-12-27",
  meals: [], sessions: [], newest: [camper()], money: { expected: 19500, received: 12000, owing: 7500, campers_owing: 25 },
}
export const rice: Meal = { id: "m1", name: "Jollof rice", category: "lunch", vendor: "Auntie Akos", date: "2026-12-27", quantity: 70, served: 20, left: 50 }
export const payment = (changes: Partial<Payment> = {}): Payment => ({
  id: "pay1", amount: 300, payment_date: "2026-12-02T10:00:00", payment_channel: "momo", payment_reference: "PAY-1", recorded_by: "Efua Mensah",
  is_void: false, void_reason: null, registrations: [{ id: "p1", camper_name: "Ama Mensah" }], ...changes,
})
export const entry = (changes: Partial<LedgerEntry> = {}): LedgerEntry => ({
  id: "e1", amount: "250.00", transaction_type: "expense", transaction_category: "camp_expense", date: "2026-12-03T00:00:00", description: "Bus hire",
  reference_number: "TX-1", payment_method: "check", received_by: "Kofi", recorded_by: "Efua Mensah", approved_by: null, from_payment: false, ...changes,
})
export const room = (changes: Partial<Room> = {}): Room => ({
  id: "r1", hostel_name: "Hostel A", block: null, room_number: "1", room_gender: "female", room_capacity: 4, extra_beds: 0, is_special_room: false,
  is_damaged: false, misc_info: null, current_occupancy: 3, available_capacity: 1, is_full: false, ...changes,
})
export const categories: Category[] = [
  { id: "youth", name: "Youth", discount_amount: "0", discount_percentage: "0", is_default: true },
  { id: "child", name: "Children", discount_amount: "0", discount_percentage: "50", is_default: false },
]
