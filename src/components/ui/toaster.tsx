import { Check, TriangleAlert, X } from "lucide-react"
import { useEffect } from "react"
import { type Toast, closeToast, useToasts } from "@/lib/toast"

const SHOWN_FOR_MS = 5000

export function Toaster() {
  const toasts = useToasts()
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4 print:hidden">
      {toasts.map((one) => <Message key={one.id} toast={one} />)}
    </div>
  )
}

function Message({ toast }: { toast: Toast }) {
  const { id, text, isError, undo } = toast
  const isKept = isError || undo !== undefined
  useEffect(() => {
    // Problems, and anything that can be taken back, stay until they are closed
    if (isKept) return
    const timer = setTimeout(() => closeToast(id), SHOWN_FOR_MS)
    return () => clearTimeout(timer)
  }, [id, isKept])
  const Icon = isError ? TriangleAlert : Check
  return (
    <div role={isError ? "alert" : "status"} className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-xl p-3.5 text-[15px] font-semibold text-white shadow-lg ${isError ? "bg-danger" : "bg-ink"}`}>
      <Icon size={20} aria-hidden className="flex-none" />
      <span>{text}</span>
      {undo && (
        <button
          type="button" className="-my-2 min-h-touch px-2 font-extrabold underline underline-offset-4"
          onClick={() => {
            closeToast(id)
            undo()
          }}
        >
          Undo
        </button>
      )}
      <button type="button" aria-label="Close message" onClick={() => closeToast(id)} className="-m-2 flex h-touch w-touch flex-none items-center justify-center"><X size={18} aria-hidden /></button>
    </div>
  )
}
