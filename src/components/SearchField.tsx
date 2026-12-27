import { type RefObject, useEffect, useRef } from "react"
import { Field } from "./ui/fields"

interface Props {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  /** For pages that put the cursor back in the box themselves. */
  ref?: RefObject<HTMLInputElement | null>
}

const TYPING = "input, textarea, select, [contenteditable]"

/** A search box. Pressing "/" anywhere on the page jumps to it. */
export function SearchField({ onChange, ref, ...rest }: Props) {
  const own = useRef<HTMLInputElement>(null)
  const box = ref ?? own
  useEffect(() => {
    const jump = (event: KeyboardEvent) => {
      const isTyping = event.target instanceof HTMLElement && event.target.matches(TYPING)
      if (event.key !== "/" || isTyping || event.ctrlKey || event.metaKey || event.altKey) return
      event.preventDefault()
      box.current?.focus()
    }
    document.addEventListener("keydown", jump)
    return () => document.removeEventListener("keydown", jump)
  }, [box])
  return <Field ref={box} type="search" onChange={(event) => onChange(event.target.value)} {...rest} />
}
