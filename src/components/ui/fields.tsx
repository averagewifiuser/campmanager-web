/** Form fields. Each one shows its label, a hint, and what is wrong with it. */
import { type ComponentProps, type ReactNode, useId } from "react"
import type { FieldError } from "react-hook-form"
import { cn } from "@/lib/utils"

interface Shared {
  label: ReactNode
  hint?: ReactNode
  error?: FieldError
  /** Only screen readers hear the label. */
  quietLabel?: boolean
}

function Shell({ id, label, hint, error, quietLabel, className, children }: Shared & { id: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className={quietLabel ? "sr-only" : "mb-1 block text-[13px] font-semibold"}>{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1 text-[13px] text-sub">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-[13px] font-semibold text-danger">{error.message || "Fill this in"}</p>}
    </div>
  )
}

const describe = (id: string, { hint, error }: Shared) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
})

export function Field({ label, hint, error, quietLabel, className, ...input }: Shared & ComponentProps<"input">) {
  const id = useId()
  const shared = { label, hint, error, quietLabel }
  return (
    <Shell id={id} className={className} {...shared}>
      <input className="control" {...describe(id, shared)} {...input} />
    </Shell>
  )
}

export function Area({ label, hint, error, quietLabel, className, ...input }: Shared & ComponentProps<"textarea">) {
  const id = useId()
  const shared = { label, hint, error, quietLabel }
  return (
    <Shell id={id} className={className} {...shared}>
      <textarea rows={3} className="control py-2" {...describe(id, shared)} {...input} />
    </Shell>
  )
}

export type Option = [value: string, text: string]

/** The device's own picker, which every phone already makes easy to use. */
export function Select({ label, hint, error, quietLabel, className, options, blank, ...input }: Shared & ComponentProps<"select"> & { options: Option[]; blank?: string }) {
  const id = useId()
  const shared = { label, hint, error, quietLabel }
  return (
    <Shell id={id} className={className} {...shared}>
      <select className="control" {...describe(id, shared)} {...input}>
        {blank !== undefined && <option value="">{blank}</option>}
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </Shell>
  )
}

export function Tick({ label, hint, className, ...input }: Pick<Shared, "hint"> & { label?: ReactNode } & ComponentProps<"input">) {
  return (
    <label className={cn("flex min-h-touch min-w-touch cursor-pointer items-center gap-2.5 text-[15px]", className)}>
      <input type="checkbox" className="h-5 w-5 flex-none accent-[var(--section)]" {...input} />
      {label && (
        <span className="min-w-0">
          {label}
          {hint && <span className="block text-[13px] text-sub">{hint}</span>}
        </span>
      )}
    </label>
  )
}

/** Fields side by side, or one under another on phones. */
export function FieldRow({ children }: { children: ReactNode }) {
  return <div className="grid items-start gap-3 sm:grid-flow-col sm:auto-cols-fr">{children}</div>
}
