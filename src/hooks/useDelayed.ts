import { useEffect, useState } from "react"

const PAUSE_MS = 300

/** The value once typing pauses, so searching does not ask the server on every key. */
export function useDelayed<T>(value: T, pause = PAUSE_MS): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), pause)
    return () => clearTimeout(timer)
  }, [value, pause])
  return settled
}
