import type { LucideIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"
import { Link, type LinkProps } from "react-router-dom"
import { type ButtonKind, buttonClass } from "./button-class"

interface Look {
  kind?: ButtonKind
  big?: boolean
  icon?: LucideIcon
}

interface ButtonProps extends ComponentProps<"button">, Look {
  busy?: boolean
}

export function Button({ kind, big, icon: Icon, busy, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(kind, big, className)} disabled={disabled || busy} aria-busy={busy} {...rest}>
      {Icon && <Icon size={18} aria-hidden />}
      {busy ? "Please wait" : children}
    </button>
  )
}

export function ButtonLink({ kind, big, icon: Icon, className, children, ...rest }: LinkProps & Look & { className?: string }) {
  return (
    <Link className={buttonClass(kind, big, className)} {...rest}>
      {Icon && <Icon size={18} aria-hidden />}
      {children as ReactNode}
    </Link>
  )
}

/** A square button with only a picture. The label is what screen readers and tooltips say. */
export function IconButton({ label, icon: Icon, className, ...rest }: ComponentProps<"button"> & { label: string; icon: LucideIcon }) {
  return (
    <button type="button" aria-label={label} title={label} className={buttonClass("quiet", false, `w-touch flex-none px-0 ${className ?? ""}`)} {...rest}>
      <Icon size={20} aria-hidden />
    </button>
  )
}
