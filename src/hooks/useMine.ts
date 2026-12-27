import { useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { camperSession, errorStatus } from "@/lib/api"
import type { MyRegistration } from "@/lib/types"
import { usePublicGet } from "./useData"

const REFUSED = [401, 403, 404]

/** The signed-in camper's own registration. Without a working session, back to the start. */
export function useMine() {
  const go = useNavigate()
  const id = camperSession.read()?.id
  const mine = usePublicGet<MyRegistration>(`/register/registration/${id}`, { enabled: Boolean(id) })
  const isOver = !id || REFUSED.includes(errorStatus(mine.error) ?? 0)
  useEffect(() => {
    if (!isOver) return
    camperSession.clear()
    go("/camper-verification", { replace: true })
  }, [isOver, go])
  return mine
}
