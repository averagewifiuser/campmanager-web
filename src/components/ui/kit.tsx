/** The pieces every page is built from. */
import { Check, Clock, type LucideIcon, TriangleAlert } from "lucide-react"
import type { ReactNode } from "react"
import { NavLink } from "react-router-dom"
import { errorText } from "@/lib/api"
import { count, initials, percent } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Button } from "./button"
import { TONES, type Tone } from "./tones"

export function Card({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-3.5 rounded-card border border-line bg-white p-[18px]", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[17px] font-extrabold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** A wide column and a narrow one, stacked on phones. */
export function Columns({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
      <div className="flex min-w-0 flex-col gap-5">{main}</div>
      <div className="flex min-w-0 flex-col gap-5">{side}</div>
    </div>
  )
}

export function Tiles({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3.5 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">{children}</div>
}

export function Tile({ value, label, tone, icon: Icon }: { value: ReactNode; label: string; tone: Tone; icon: LucideIcon }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3.5 rounded-card p-4", TONES[tone])}>
      <Icon size={30} aria-hidden className="hidden flex-none sm:block" />
      <div className="min-w-0">
        <div className="break-words text-xl font-extrabold leading-tight sm:text-[26px]">{value}</div>
        <div className="text-sm font-semibold">{label}</div>
      </div>
    </div>
  )
}

export function Badge({ children, tone, icon: Icon }: { children: ReactNode; tone: Tone; icon?: LucideIcon }) {
  return (
    <span className={cn("badge inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-extrabold", TONES[tone])}>
      {Icon && <Icon size={14} aria-hidden />}
      {children}
    </span>
  )
}

/** Done or not done, in words and a picture as well as colour. */
export function StateBadge({ done, yes, no, waiting = "grey" }: { done: boolean; yes: string; no: string; waiting?: Tone }) {
  return done ? <Badge tone="ok" icon={Check}>{yes}</Badge> : <Badge tone={waiting} icon={Clock}>{no}</Badge>
}

const tabClass = (on: boolean) => cn(
  "inline-flex min-h-touch flex-none items-center gap-2 rounded-control border px-4 text-[15px] font-semibold",
  on ? "border-section bg-section text-white" : "border-line bg-white text-ink hover:bg-page",
)

export function TabLinks({ items, label }: { items: { to: string; label: string }[]; label: string }) {
  if (items.length < 2) return null
  return (
    <nav aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:py-1 md:flex-wrap md:px-0">
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} end className={({ isActive }) => tabClass(isActive)}>{item.label}</NavLink>
      ))}
    </nav>
  )
}

/** Buttons that choose one view of the list below them. */
export function Choices<T extends string>({ options, value, onChange, label }: { options: [T, string][]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto py-1 md:flex-wrap">
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={key === value} className={tabClass(key === value)} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  )
}

export function Notice({ children, tone, icon: Icon = TriangleAlert, action }: { children: ReactNode; tone: Tone; icon?: LucideIcon; action?: ReactNode }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-3 rounded-xl p-3.5 text-[15px] font-semibold", TONES[tone])}>
      <Icon size={20} aria-hidden className="flex-none" />
      <div className="min-w-0 flex-1 basis-44">{children}</div>
      {action}
    </div>
  )
}

/** What went wrong, read out as soon as it appears. */
export function Problem({ error, retry }: { error: unknown; retry?: () => void }) {
  if (!error) return null
  return (
    <div role="alert">
      <Notice tone="bad" action={retry && <Button kind="danger" onClick={retry}>Try again</Button>}>{errorText(error)}</Notice>
    </div>
  )
}

export function Bar({ label, value, part, whole, className = "bg-section" }: { label: ReactNode; value?: ReactNode; part: number; whole: number; className?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between gap-3 text-sm">
        <span className="font-semibold">{label}</span>
        <span className="text-sub">{value}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-md bg-hair">
        <div className={cn("h-3 rounded-md", className)} style={{ width: `${percent(part, whole)}%` }} />
      </div>
    </div>
  )
}

export function Person({ name, detail, tone = "purple" }: { name: string; detail?: ReactNode; tone?: Tone }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div aria-hidden className={cn("face flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full text-[13px] font-extrabold", TONES[tone])}>{initials(name)}</div>
      <div className="min-w-0 text-left">
        <div className="break-words text-[15px] font-semibold">{name}</div>
        {detail && <div className="text-[13px] font-normal text-sub">{detail}</div>}
      </div>
    </div>
  )
}

/** Something on the left, its value or button on the right, with a line above. */
export function Row({ children, end }: { children: ReactNode; end?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-hair pt-3.5">
      <div className="min-w-0">{children}</div>
      {end !== undefined && <div className="flex flex-none items-center gap-2 text-right">{end}</div>}
    </div>
  )
}

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {items.map(([term, value]) => (
        <div key={term} className="min-w-0">
          <dt className="text-[13px] text-sub">{term}</dt>
          <dd className="break-words text-base font-semibold">{value || "Not given"}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="text-sm leading-snug text-sub">{children}</p>
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <p className="text-[17px] font-extrabold">{title}</p>
      {children && <Hint>{children}</Hint>}
      {action}
    </div>
  )
}

export function Loading({ what = "Loading" }: { what?: string }) {
  return (
    <div role="status" className="flex flex-col gap-3 py-2">
      <span className="text-sm text-sub">{what}…</span>
      {[90, 75, 82].map((width) => <div key={width} className="h-4 animate-pulse rounded bg-hair" style={{ width: `${width}%` }} />)}
    </div>
  )
}

interface Loaded<T> {
  data: T | undefined
  error: unknown
  refetch: () => unknown
}

/** Shows a list or page once it has loaded, and says so when it could not. */
export function Load<T>({ from, children }: { from: Loaded<T>; children: (data: T) => ReactNode }) {
  if (from.data !== undefined) return <>{children(from.data)}</>
  if (from.error) return <Problem error={from.error} retry={() => void from.refetch()} />
  return <Loading />
}

export interface PagerProps {
  page: number
  perPage: number
  total: number
  onPage: (page: number) => void
  /** Leave out where the number shown is fixed. */
  onPerPage?: (perPage: number) => void
}

const PAGE_SIZES = [25, 50, 100]
const pagerControl = "min-h-touch rounded-control border border-control bg-white px-3 text-sm font-semibold disabled:opacity-50"

export function Pager({ page, perPage, total, onPage, onPerPage }: PagerProps) {
  if (total <= Math.min(perPage, PAGE_SIZES[0])) return <Hint>{count(total, "result")}</Hint>
  const last = Math.ceil(total / perPage)
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Hint>{(page - 1) * perPage + 1} to {Math.min(page * perPage, total)} of {total}</Hint>
        {onPerPage && (
          <select aria-label="How many to show" className={pagerControl} value={perPage} onChange={(event) => onPerPage(Number(event.target.value))}>
            {PAGE_SIZES.map((size) => <option key={size} value={size}>Show {size}</option>)}
          </select>
        )}
      </div>
      {last > 1 && (
        <div className="flex items-center gap-2">
          <button type="button" className={pagerControl} disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
          <select aria-label="Page" className={pagerControl} value={page} onChange={(event) => onPage(Number(event.target.value))}>
            {Array.from({ length: last }, (_, at) => <option key={at} value={at + 1}>Page {at + 1} of {last}</option>)}
          </select>
          <button type="button" className={pagerControl} disabled={page >= last} onClick={() => onPage(page + 1)}>Next</button>
        </div>
      )}
    </nav>
  )
}
