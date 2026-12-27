import "@testing-library/jest-dom/vitest"
import { cleanup, configure } from "@testing-library/react"
import { afterEach, beforeEach, vi } from "vitest"
import { closeToast, toast } from "@/lib/toast"
import { server } from "./server"

// The whole page in every failure hides the one line that matters
configure({ getElementError: (message) => new Error(`${message?.split("\n")[0]}\nOn screen: ${document.body.textContent?.slice(0, 600)}`) })

beforeEach(() => {
  server.reset()
  localStorage.clear()
  sessionStorage.clear()
  // jsdom has no layout, printing or scrolling
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.scrollIntoView = () => {}
  window.print = vi.fn()
})

afterEach(() => {
  cleanup()
  closeToast(toast({ text: "" }))
  vi.useRealTimers()
})
