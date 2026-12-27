import { Church, Settings, Tent, Users } from "lucide-react"
import { Navigate, Outlet, useLocation } from "react-router-dom"
import { API_URL } from "@/lib/api"
import { managedOrganisation, useUser } from "@/lib/auth"
import type { Brand } from "@/lib/types"
import { type MenuItem, Shell } from "./Shell"

const BRAND = "#1F4E8C"
const PAGES = [
  { label: "Camps", to: "/camps", icon: Tent, managersOnly: false },
  { label: "Churches", to: "/churches", icon: Church, managersOnly: true },
  { label: "Team", to: "/team", icon: Users, managersOnly: true },
  { label: "Settings", to: "/settings", icon: Settings, managersOnly: true },
]

/** The pages above any one camp. */
export function OrgLayout() {
  const user = useUser()
  const { pathname } = useLocation()
  const managed = managedOrganisation(user)
  const organisation = managed ?? user.organisations[0]
  const items: MenuItem[] = PAGES.filter((page) => managed || !page.managersOnly).map((page) => ({
    ...page,
    colour: organisation?.colour ?? BRAND,
    isActive: pathname.startsWith(page.to),
  }))
  return <Shell label="Organisation menu" top={organisation && <OrgName organisation={organisation} />} items={items}><Outlet /></Shell>
}

export function OrgName({ organisation }: { organisation: Brand }) {
  return (
    <div className="flex items-center gap-3 px-3.5 pb-4 text-base font-extrabold">
      {organisation.logo_url && <img src={API_URL + organisation.logo_url} alt="" className="h-10 w-10 flex-none rounded-lg object-contain" />}
      <span className="min-w-0 break-words">{organisation.name}</span>
    </div>
  )
}

export function ManagersOnly() {
  return managedOrganisation(useUser()) ? <Outlet /> : <Navigate to="/camps" replace />
}
