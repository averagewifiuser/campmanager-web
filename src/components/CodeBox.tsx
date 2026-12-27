import { type FormEvent, useState } from "react"
import { Button } from "./ui/button"
import { SearchField } from "./SearchField"

/** Type a code and press Enter. The box empties, ready for the next person. */
export function CodeBox({ label, placeholder, action, busy, onSubmit }: { label: string; placeholder: string; action: string; busy?: boolean; onSubmit: (text: string) => void }) {
  const [text, setText] = useState("")
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) return
    onSubmit(text.trim())
    setText("")
  }
  return (
    <form onSubmit={submit} className="flex items-end gap-3">
      <SearchField className="flex-1" label={label} placeholder={placeholder} value={text} onChange={setText} />
      <Button type="submit" busy={busy}>{action}</Button>
    </form>
  )
}
