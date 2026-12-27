import * as Radix from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { type FormEvent, type ReactNode, useState } from "react"
import { Button, IconButton } from "./button"
import { Area } from "./fields"
import { Problem } from "./kit"

interface DialogProps {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}

/** Mount it to open it. It covers the bottom of the screen on phones. */
export function Dialog({ title, description, onClose, children, wide }: DialogProps) {
  return (
    <Radix.Root open onOpenChange={(open) => !open && onClose()}>
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-40 bg-ink/50" />
        <Radix.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col gap-4 overflow-y-auto rounded-t-2xl bg-white p-5 sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"}`}
        >
          <div className="flex items-start justify-between gap-3">
            <Radix.Title className="pt-2 text-xl font-extrabold">{title}</Radix.Title>
            <Radix.Close asChild><IconButton label="Close" icon={X} /></Radix.Close>
          </div>
          {description && <Radix.Description className="text-[15px] text-sub">{description}</Radix.Description>}
          {children}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  )
}

interface Saving {
  error: unknown
  isPending: boolean
}

interface FormDialogProps extends DialogProps {
  onSubmit: (event: FormEvent) => void
  save: Saving
  action: string
  /** A second button, such as Delete. */
  extra?: ReactNode
}

export function FormDialog({ onSubmit, save, action, extra, children, ...dialog }: FormDialogProps) {
  return (
    <Dialog {...dialog}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {children}
        <Problem error={save.error} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          {extra}
          <Button type="submit" busy={save.isPending}>{action}</Button>
        </div>
      </form>
    </Dialog>
  )
}

interface ConfirmProps {
  title: string
  children: ReactNode
  action: string
  save: Saving & { mutate: (reason: string) => void }
  onClose: () => void
  /** Ask why. "needed" will not go on without an answer. */
  reason?: "needed" | "optional"
}

/** A last check before something that is hard to undo. */
export function Confirm({ title, children, action, save, onClose, reason }: ConfirmProps) {
  const [why, setWhy] = useState("")
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="text-[15px]">{children}</div>
      {reason && (
        <Area label={reason === "needed" ? "Why? This stays in the history." : "Why? (optional)"} value={why} onChange={(event) => setWhy(event.target.value)} />
      )}
      <Problem error={save.error} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button kind="quiet" onClick={onClose}>Go back</Button>
        <Button kind="danger" busy={save.isPending} disabled={reason === "needed" && !why.trim()} onClick={() => save.mutate(why.trim())}>{action}</Button>
      </div>
    </Dialog>
  )
}
