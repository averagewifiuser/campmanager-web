import { ArrowLeft, Menu } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { IconButton } from "@/components/ui/button"
import { usePageTitle } from "@/hooks/usePageTitle"
import { cn } from "@/lib/utils"
import { useMenu } from "./menu-context"

interface Props {
  title: string
  actions?: ReactNode
  back?: { to: string; label: string }
  children: ReactNode
}

/** One page: its title, its main buttons, and everything below. */
export function Page({ title, actions, back, children }: Props) {
  const openMenu = useMenu()
  usePageTitle(title)
  return (
    <main className="min-w-0 flex-1">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white px-4 py-2.5 md:hidden print:hidden">
        <IconButton label="Open menu" icon={Menu} onClick={openMenu} />
        <span aria-hidden className="truncate text-xl font-extrabold">{title}</span>
      </header>
      <div className="flex flex-col gap-4 p-4 md:gap-5 md:p-7">
        {back && (
          <Link to={back.to} className="inline-flex min-h-touch items-center gap-1.5 self-start font-semibold text-section print:hidden">
            <ArrowLeft size={18} aria-hidden />{back.label}
          </Link>
        )}
        <div className={cn("flex-wrap items-center justify-between gap-3", actions ? "flex" : "contents md:flex")}>
          <h1 className="sr-only text-[28px] font-extrabold leading-tight md:not-sr-only">{title}</h1>
          {actions && <div className="flex w-full flex-wrap gap-2 md:w-auto md:gap-3 print:hidden max-md:[&>*]:px-2.5 [&>*]:flex-1 [&>*]:whitespace-nowrap md:[&>*]:flex-none">{actions}</div>}
        </div>
        {children}
      </div>
    </main>
  )
}
