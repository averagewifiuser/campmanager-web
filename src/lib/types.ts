/** What the API sends. Amounts from older routes arrive as text, so they are string | number. */

export type Amount = string | number

export type Permission =
  | "registrations" | "check_in" | "payments" | "financials" | "pledges" | "inventory"
  | "purchases" | "rooms" | "room_allocations" | "food" | "food_allocations"

export interface Brand {
  id: string
  name: string
  colour: string
  logo_url: string | null
}

export interface MyOrganisation extends Brand {
  is_manager: boolean
}

export interface OrganisationSettings extends Brand {
  sms_sender: string
  reply_to_email: string | null
}

export interface MyCamp {
  id: string
  name: string
  organisation_id: string
  start_date: string
  end_date: string
  is_active: boolean
  is_manager: boolean
  job: string | null
  permissions: Permission[]
}

export interface User {
  id: string
  email: string | null
  phone: string | null
  full_name: string
  has_password: boolean
  organisations: MyOrganisation[]
  camps: MyCamp[]
}

export interface Session {
  access_token: string
  refresh_token: string
  user: User
}

export interface Camp {
  id: string
  name: string
  organisation_id: string
  start_date: string
  end_date: string
  location: string
  base_fee: Amount
  capacity: number
  description: string | null
  registration_deadline: string
  is_active: boolean
  allow_unpaid_checkin: boolean
  plates_per_camper: number
  registered?: number
}

export interface Church {
  id: string
  name: string
  district: string | null
  area: string | null
  region: string | null
  campers?: number
}

export interface Category {
  id: string
  name: string
  discount_percentage: Amount
  discount_amount: Amount
  is_default: boolean
}

export type QuestionType = "text" | "number" | "dropdown" | "checkbox" | "date"

export interface Question {
  id: string
  field_name: string
  field_type: QuestionType
  is_required: boolean
  options: string[] | null
  order: number
}

export interface RegistrationLink {
  id: string
  link_token: string
  name: string
  form_description: string | null
  allowed_categories: string[]
  is_active: boolean
  expires_at: string | null
  usage_limit: number | null
  usage_count: number
  requires_approval: boolean
  fee: Amount | null
  question_ids: string[] | null
}

export type Sex = "male" | "female" | "other"
export type CamperStatus = "registered" | "pending" | "cancelled"
export type Answer = string | string[] | number | boolean | null

export interface PersonDetails {
  surname: string
  middle_name: string | null
  last_name: string
  age: number
  sex: Sex
  email: string | null
  phone_number: string
  emergency_contact_name: string
  emergency_contact_phone: string
  church_id: string
  category_id: string
  custom_field_responses: Record<string, Answer>
}

export interface CamperRow extends PersonDetails {
  id: string
  camp_id: string
  camper_code: string
  status: CamperStatus
  group_id: string | null
  has_checked_in: boolean
  checked_in_at: string | null
  registration_date: string
  total_amount: number
  total_payments: number
  outstanding_balance: number
  church_name: string | null
  category_name: string | null
  room: string | null
}

export interface ChurchProgress {
  id: string
  name: string
  registered: number
  arrived: number
  without_room: number
  owing: number
}

/** Someone a change for many people could not include, and why. */
export interface LeftOut {
  id: string
  name: string
  reason: string
}

export interface CamperDetail extends CamperRow {
  group_name: string | null
  link_name: string | null
  checked_in_by_name: string | null
  answers: { question: string; answer: Answer }[]
}

export interface Group {
  id: string
  name: string
  payer_name: string
  payer_phone: string
  members: CamperRow[]
  total_amount: number
  outstanding_balance: number
}

export interface WaitlistEntry {
  id: string
  name: string
  phone: string
  status: "waiting" | "offered" | "expired" | "joined"
  link_name: string | null
  joined_list_at: string
  offer_expires_at: string | null
}

export type MealTime = "breakfast" | "lunch" | "supper" | "snacks"

export interface Meal {
  id: string
  name: string
  category: MealTime
  vendor: string
  date: string
  quantity: number
  served: number
  left: number
}

export interface ServeResult {
  result: "served" | "already_served" | "none_left" | "not_registered" | "unknown"
  camper: CamperRow | null
  served: number
  left: number
}

export interface Plate {
  id: string
  camper_name: string
  camper_code: string
  served_at: string
}

export type SessionKind = "service" | "teaching" | "workshop" | "activity" | "meal" | "free_time"

export interface ProgramSession {
  id: string
  title: string
  kind: SessionKind
  venue: string | null
  audience: string | null
  notes: string | null
  starts_at: string
  ends_at: string
}

export interface Overview {
  capacity: number
  places_left: number
  registered: number
  checked_in: number
  pending: number
  waiting: number
  churches: number
  without_room: number
  beds: number
  day: string
  meals: Meal[]
  sessions: ProgramSession[]
  newest: CamperRow[]
  money: { expected: number; received: number; owing: number; campers_owing: number } | null
}

export interface Payment {
  id: string
  amount: number
  payment_date: string
  payment_channel: string
  payment_reference: string | null
  recorded_by: string
  is_void: boolean
  void_reason: string | null
  registrations: { id: string; camper_name: string }[]
}

export interface LedgerEntry {
  id: string
  amount: Amount
  transaction_type: "income" | "expense"
  transaction_category: string
  date: string
  description: string
  reference_number: string
  payment_method: string
  received_by: string
  recorded_by: string | null
  approved_by: string | null
  /** Made by a camper payment, so it is undone by voiding that payment */
  from_payment: boolean
  delete_reason?: string | null
  deleted_by?: string | null
  deleted_at?: string | null
}

export interface CountedTwice {
  repeat: LedgerEntry
  original: LedgerEntry
}

export interface Pledge {
  id: string
  amount: Amount
  fulfilled_amount: Amount
  outstanding_balance: Amount
  fulfillment_percentage: number
  pledge_date: string
  camper_id: string
  camper_name: string
  camper_code: string
  camper_phone_number: string
  status: "pending" | "fulfilled" | "cancelled"
  notes: string | null
}

export interface PledgePayment {
  id: string
  amount: Amount
  fulfillment_date: string
  payment_method: string
  reference_number: string | null
}

export interface StockItem {
  id: string
  name: string
  description: string | null
  inventory_type: string
  cost: Amount
  quantity: number
}

export interface Sale {
  id: string
  amount: Amount
  purchase_date: string
  items: { inventory_id: string; quantity: number }[]
  sold_by: string
  camper_name: string | null
  is_item_supplied: boolean
}

export interface NewRoom {
  hostel_name: string
  block?: string | null
  room_number: string
  room_gender: Sex
  room_capacity: number
  extra_beds?: number
}

export interface Room extends NewRoom {
  id: string
  extra_beds: number
  is_special_room: boolean
  is_damaged: boolean
  misc_info: string | null
  current_occupancy: number
  available_capacity: number
  is_full: boolean
}

export interface RoomAllocation {
  id: string
  room_id: string
  registration_id: string
  is_active: boolean
  registration?: { surname: string; last_name: string; camper_code: string; sex: Sex }
}

export interface CampJob {
  camp_id: string
  camp_name: string
  job: string
  permissions: Permission[]
  access_ends: string
  has_ended: boolean
}

export interface TeamMember {
  id: string
  full_name: string
  phone: string | null
  email: string | null
  is_manager: boolean
  is_invited: boolean
  last_sign_in_at: string | null
  jobs: CampJob[]
}

export interface HistoryEntry {
  id: string
  action: string
  subject_id: string
  reason: string | null
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  by: string | null
  at: string
}

export interface SignUpForm {
  state: "open" | "closed" | "full"
  camp: Pick<Camp, "id" | "name" | "location" | "description" | "start_date" | "end_date" | "registration_deadline">
  organisation: Brand
  link: { name: string; description: string | null; needs_approval: boolean } | null
  churches: Church[]
  categories: { id: string; name: string; is_default: boolean; price: string }[]
  questions: Question[]
}

export interface Receipt {
  campers: { name: string; camper_code: string | null; status: CamperStatus; total_amount: number }[]
  total_amount: number
}

/** What a camper sees about themselves. */
export interface MyRegistration extends PersonDetails {
  id: string
  camper_code: string
  status: CamperStatus
  has_checked_in: boolean
  total_amount: Amount
  total_payments: number
  outstanding_balance: number
  church: Church
  category_name: string
  room: string | null
  program: ProgramSession[]
  payments: { id: string; amount: number; payment_date: string; payment_channel: string; payment_reference: string | null }[]
  camp: Pick<Camp, "id" | "name" | "location" | "start_date" | "end_date"> & { organisation: Brand }
}
