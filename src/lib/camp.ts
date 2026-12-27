import { createContext, useContext } from "react"
import { type Needs, allows, campPath } from "./access"
import type { MyCamp } from "./types"

export const CampContext = createContext<MyCamp | null>(null)

/** The camp on screen, and what this person may do in it. */
export function useCamp() {
  const camp = useContext(CampContext)
  if (!camp) throw new Error("useCamp needs a camp page above it")
  return {
    ...camp,
    api: `/camps/${camp.id}`,
    to: (path?: string) => campPath(camp.id, path),
    can: (needs: Needs) => allows(camp, needs),
  }
}
