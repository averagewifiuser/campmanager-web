import { useSyncExternalStore } from "react"

export interface Toast {
  id: number
  text: string
  isError?: boolean
  /** Offers to take it back. The message then stays until it is closed. */
  undo?: () => void
}

let toasts: Toast[] = []
let lastId = 0
const listeners = new Set<() => void>()

function change(next: Toast[]) {
  toasts = next
  listeners.forEach((listener) => listener())
}

/** Show a short message. A new one replaces the last. */
export function toast(message: Omit<Toast, "id">): number {
  lastId += 1
  change([{ ...message, id: lastId }])
  return lastId
}

export function closeToast(id: number) {
  change(toasts.filter((one) => one.id !== id))
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => toasts,
  )
}
