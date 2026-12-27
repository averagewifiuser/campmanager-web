import { useEffect } from "react"
import { ChevronsUpDown } from "lucide-react"
import * as Dropdown from "@radix-ui/react-dropdown-menu"
import { Link, Outlet, useLocation, useNavigate, useParams } from "react-router-dom"
import { ButtonLink } from "@/components/ui/button"
import { Empty, TabLinks } from "@/components/ui/kit"
import { usePageTitle } from "@/hooks/usePageTitle"
import { type Needs, SECTIONS, type Section, campPath, firstPage, sectionsFor, tabsFor } from "@/lib/access"
import { useAuth, useUser } from "@/lib/auth"
import { CampContext, useCamp } from "@/lib/camp"
import { dayRange } from "@/lib/format"
import type { MyCamp } from "@/lib/types"
import { Page } from "./Page"
import { type MenuItem, Shell } from "./Shell"

function sectionAt(pathname: string): Section | undefined {
  const key = pathname.split("/")[3] ?? ""
  return SECTIONS.find((section) => section.tabs.some((tab) => tab.path.split("/")[0] === key))
}

/** Everything about one camp sits inside this. */
export function CampLayout() {
  const { campId = "" } = useParams()
  const user = useUser()
  const { pathname } = useLocation()
  const camp = user.camps.find((one) => one.id === campId)
  if (!camp) return <NotYourCamp />
  const active = sectionAt(pathname)
  const items: MenuItem[] = sectionsFor(camp).map((section) => ({
    label: section.label,
    icon: section.icon,
    colour: section.colour,
    to: campPath(camp.id, tabsFor(camp, section)[0].path),
    isActive: section === active,
  }))
  return (
    <CampContext value={camp}>
      <Shell label="Camp menu" top={<CampSwitch camp={camp} camps={user.camps} />} items={items}><Outlet /></Shell>
    </CampContext>
  )
}

function CampSwitch({ camp, camps }: { camp: MyCamp; camps: MyCamp[] }) {
  const go = useNavigate()
  return (
    <Dropdown.Root>
      <Dropdown.Trigger className="mb-3 flex min-h-touch items-center justify-between gap-2 rounded-control border border-line bg-white px-3 py-2 text-left text-[15px] font-extrabold" aria-label={`${camp.name}. Switch camp`}>
        <span className="min-w-0 break-words">{camp.name}</span>
        <ChevronsUpDown size={16} aria-hidden className="flex-none" />
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="start" sideOffset={4} className="z-[60] max-h-[60vh] w-72 overflow-y-auto rounded-card border border-line bg-white p-1.5 shadow-lg">
          {camps.map((one) => (
            <Dropdown.Item key={one.id} onSelect={() => go(firstPage(one))} className="cursor-pointer rounded-control px-3 py-2.5 outline-none data-[highlighted]:bg-page">
              <span className="block text-[15px] font-semibold">{one.name}</span>
              <span className="text-[13px] text-sub">{dayRange(one.start_date, one.end_date)}</span>
            </Dropdown.Item>
          ))}
          <Dropdown.Separator className="my-1 h-px bg-hair" />
          <Dropdown.Item onSelect={() => go("/camps")} className="cursor-pointer rounded-control px-3 py-2.5 text-[15px] font-semibold outline-none data-[highlighted]:bg-page">All camps</Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}

function NotYourCamp() {
  const { reload } = useAuth()
  usePageTitle("Camp not available")
  // The camp may have been added after this page was opened
  useEffect(() => void reload().catch(() => undefined), [reload])
  return (
    <main className="p-6">
      <h1 className="sr-only">Camp not available</h1>
      <Empty title="This camp is not on your list" action={<ButtonLink to="/camps">See my camps</ButtonLink>}>
        Your job there may have ended. A manager can give you access.
      </Empty>
    </main>
  )
}

/** Keeps a page to the people whose job includes it. */
export function Only({ needs }: { needs: Needs }) {
  const camp = useCamp()
  if (camp.can(needs)) return <Outlet />
  return (
    <Page title="Not part of your job">
      <Empty title="Your job in this camp does not include this page" action={<Link className="font-semibold text-section underline" to={firstPage(camp)}>Go to my page</Link>}>
        Ask a manager if you need it.
      </Empty>
    </Page>
  )
}

/** The tabs of one section, leaving out the ones this person cannot open. */
export function SectionTabs({ section }: { section: string }) {
  const camp = useCamp()
  const found = SECTIONS.find((one) => one.key === section)!
  return <TabLinks label={`${found.label} pages`} items={tabsFor(camp, found).map((tab) => ({ to: camp.to(tab.path), label: tab.label }))} />
}
