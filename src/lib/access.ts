/**
 * Which pages each person sees. The server decides what they may do; this only keeps
 * people from being offered pages that would refuse them.
 */
import {
  Banknote, BedDouble, CalendarDays, ChartColumn, LayoutGrid, type LucideIcon, ShoppingBag,
  SlidersHorizontal, Users, Utensils,
} from "lucide-react"
import type { MyCamp, Permission } from "./types"

/** Managers only, or anyone holding one of these permissions. An empty list is everyone. */
export type Needs = "manager" | Permission[]

export interface Tab {
  label: string
  path: string
  needs: Needs
}

export interface Section {
  key: string
  label: string
  icon: LucideIcon
  colour: string
  tabs: Tab[]
}

export const SECTIONS: Section[] = [
  { key: "overview", label: "Overview", icon: LayoutGrid, colour: "#1F4E8C", tabs: [{ label: "Overview", path: "", needs: [] }] },
  {
    key: "people", label: "People", icon: Users, colour: "#6B3FA0", tabs: [
      { label: "Registrations", path: "people", needs: ["registrations"] },
      { label: "Check-in desk", path: "people/desk", needs: ["registrations", "check_in"] },
      { label: "By church", path: "people/churches", needs: ["registrations", "check_in"] },
      { label: "Groups", path: "people/groups", needs: ["registrations", "payments"] },
      { label: "Waitlist", path: "people/waitlist", needs: ["registrations"] },
    ],
  },
  {
    key: "rooms", label: "Rooms", icon: BedDouble, colour: "#0F6E6E", tabs: [
      { label: "Rooms", path: "rooms", needs: ["rooms", "room_allocations"] },
      { label: "Assign campers", path: "rooms/assign", needs: ["room_allocations"] },
    ],
  },
  { key: "meals", label: "Meals", icon: Utensils, colour: "#A04A00", tabs: [{ label: "Meals", path: "meals", needs: ["food", "food_allocations"] }] },
  {
    key: "money", label: "Money", icon: Banknote, colour: "#146B3A", tabs: [
      { label: "Payments", path: "payments", needs: ["payments"] },
      { label: "Ledger", path: "ledger", needs: ["financials"] },
      { label: "Pledges", path: "pledges", needs: ["pledges"] },
    ],
  },
  {
    key: "shop", label: "Shop", icon: ShoppingBag, colour: "#9B2F62", tabs: [
      { label: "Sales", path: "shop", needs: ["purchases"] },
      { label: "Stock", path: "shop/stock", needs: ["inventory"] },
    ],
  },
  { key: "program", label: "Program", icon: CalendarDays, colour: "#3B4BB0", tabs: [{ label: "Program", path: "program", needs: [] }] },
  {
    key: "setup", label: "Setup", icon: SlidersHorizontal, colour: "#4A5A6A", tabs: [
      { label: "Camp details", path: "setup", needs: "manager" },
      { label: "Categories and fees", path: "setup/categories", needs: "manager" },
      { label: "Questions", path: "setup/questions", needs: "manager" },
      { label: "Registration links", path: "setup/links", needs: "manager" },
    ],
  },
  { key: "report", label: "Report", icon: ChartColumn, colour: "#7A5C00", tabs: [{ label: "Report", path: "report", needs: ["financials"] }] },
]

export function sectionOf(key: string): Section {
  const section = SECTIONS.find((one) => one.key === key)
  if (!section) throw new Error(`No section called ${key}`)
  return section
}

export function allows(camp: MyCamp, needs: Needs): boolean {
  if (camp.is_manager) return true
  if (needs === "manager") return false
  return needs.length === 0 || needs.some((permission) => camp.permissions.includes(permission))
}

export function tabsFor(camp: MyCamp, section: Section): Tab[] {
  return section.tabs.filter((tab) => allows(camp, tab.needs))
}

export function sectionsFor(camp: MyCamp): Section[] {
  return SECTIONS.filter((section) => tabsFor(camp, section).length > 0)
}

export function campPath(campId: string, path = ""): string {
  return path ? `/camps/${campId}/${path}` : `/camps/${campId}`
}

/** Someone with one job starts on the page they came to work on. */
export function firstPage(camp: MyCamp): string {
  const own = SECTIONS.flatMap((section) => tabsFor(camp, section)).filter((tab) => tab.needs.length > 0)
  return campPath(camp.id, camp.is_manager ? "" : own[0]?.path)
}

export const JOBS: Record<string, { label: string; opens: string; tone: "purple" | "teal" | "orange" | "ok" | "pink" | "grey" | "blue" }> = {
  manager: { label: "Manager", opens: "Everything, in every camp", tone: "blue" },
  gate: { label: "Gate", opens: "Check-in desk", tone: "purple" },
  rooms: { label: "Rooms", opens: "Rooms and assigning", tone: "teal" },
  kitchen: { label: "Kitchen", opens: "Meals and serving", tone: "orange" },
  finance: { label: "Finance", opens: "Money and report", tone: "ok" },
  shop: { label: "Shop", opens: "Stock and sales", tone: "pink" },
  custom: { label: "Custom", opens: "The pages you choose", tone: "grey" },
}

export const PERMISSION_LABELS: Record<Permission, string> = {
  registrations: "Registrations, groups and waitlist",
  check_in: "Check-in desk",
  payments: "Payments",
  financials: "Ledger and report",
  pledges: "Pledges",
  inventory: "Shop stock",
  purchases: "Shop sales",
  rooms: "Rooms list",
  room_allocations: "Assigning rooms",
  food: "Meal plan",
  food_allocations: "Serving meals",
}
