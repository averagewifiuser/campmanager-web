import * as Radix from "@radix-ui/react-dialog"
import type { LucideIcon } from "lucide-react"
import { type CSSProperties, type ReactNode, useState } from "react"
import { Link, NavLink } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useAuth, useUser } from "@/lib/auth"
import { cn } from "@/lib/utils"
import { MenuContext } from "./menu-context"

export interface MenuItem {
  label: string
  to: string
  icon: LucideIcon
  colour: string
  isActive: boolean
}

interface Props {
  label: string
  top: ReactNode
  items: MenuItem[]
  children: ReactNode
}

/** The side menu and the page beside it. On phones the menu slides in from the left. */
export function Shell({ label, top, items, children }: Props) {
  const [isOpen, setOpen] = useState(false)
  const colour = items.find((item) => item.isActive)?.colour
  const menu = <Menu label={label} top={top} items={items} onPick={() => setOpen(false)} />
  return (
    <MenuContext value={() => setOpen(true)}>
      <div className="min-h-dvh md:flex" style={{ "--section": colour } as CSSProperties}>
        <div className="sticky top-0 hidden h-dvh w-[226px] flex-none overflow-y-auto border-r border-line bg-white md:block print:hidden">{menu}</div>
        <Radix.Root open={isOpen} onOpenChange={setOpen}>
          <Radix.Portal>
            <Radix.Overlay className="fixed inset-0 z-40 bg-ink/50 md:hidden" />
            <Radix.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 w-[290px] max-w-[85vw] overflow-y-auto bg-white md:hidden">
              <Radix.Title className="sr-only">{label}</Radix.Title>
              {menu}
            </Radix.Content>
          </Radix.Portal>
        </Radix.Root>
        {children}
      </div>
    </MenuContext>
  )
}

function Menu({ label, top, items, onPick }: Omit<Props, "children"> & { onPick: () => void }) {
  return (
    <nav aria-label={label} className="flex min-h-full flex-col gap-1 px-3 py-5">
      {top}
      {items.map(({ label: text, to, icon: Icon, colour, isActive }) => (
        <Link
          key={to}
          to={to}
          onClick={onPick}
          aria-current={isActive ? "page" : undefined}
          style={isActive ? { background: colour } : undefined}
          className={cn("flex min-h-touch items-center gap-3 rounded-control px-3.5 text-[15px]", isActive ? "font-extrabold text-white" : "hover:bg-page")}
        >
          <Icon size={20} aria-hidden color={isActive ? "#FFFFFF" : colour} />
          {text}
        </Link>
      ))}
      <Account onPick={onPick} />
    </nav>
  )
}

function Account({ onPick }: { onPick: () => void }) {
  const { signOut } = useAuth()
  const user = useUser()
  return (
    <div className="mt-5 flex flex-col gap-2 border-t border-hair px-2 pt-3.5">
      <NavLink to="/account" onClick={onPick} className="flex min-h-touch items-center break-words text-sm font-semibold underline underline-offset-4">{user.full_name}</NavLink>
      <Button kind="quiet" onClick={signOut}>Sign out</Button>
    </div>
  )
}
