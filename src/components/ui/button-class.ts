import { cn } from "@/lib/utils"

export type ButtonKind = "solid" | "line" | "danger" | "quiet"

const KINDS: Record<ButtonKind, string> = {
  solid: "border-section bg-section text-white hover:brightness-90",
  line: "border-section bg-white text-section hover:bg-page",
  danger: "border-danger bg-white text-danger hover:bg-bad",
  quiet: "border-line bg-white font-semibold text-ink hover:bg-page",
}

export function buttonClass(kind: ButtonKind = "solid", big = false, extra?: string) {
  return cn(
    "inline-flex items-center justify-center gap-2 border-2 px-[18px] font-extrabold transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:flex-none",
    big ? "min-h-big rounded-card text-[17px]" : "min-h-touch rounded-control text-[15px]",
    kind === "quiet" && "border",
    KINDS[kind],
    extra,
  )
}
