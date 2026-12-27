import { Check, Undo2 } from "lucide-react"
import { useState } from "react"
import type { Chosen } from "@/hooks/useChosen"
import { useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { count } from "@/lib/format"
import type { LeftOut } from "@/lib/types"
import { Button } from "./ui/button"
import { Dialog } from "./ui/dialog"
import { Hint, Row } from "./ui/kit"

interface Result {
  changed: number
  skipped: LeftOut[]
}

/** One press for everyone ticked. Anyone the camp's rules hold back is named, never dropped quietly. */
export function CheckInMany({ chosen, undo }: { chosen: Pick<Chosen<{ id: string }>, "ids" | "clear">; undo?: boolean }) {
  const camp = useCamp()
  const [skipped, setSkipped] = useState<LeftOut[]>([])
  const save = useSave(() => api.post<Result>(`${camp.api}/registrations/check-in`, { registration_ids: chosen.ids, has_checked_in: !undo }), {
    done: ({ changed }) => (undo ? `${count(changed, "camper")} no longer checked in` : `${count(changed, "camper")} checked in`),
    // Whoever was held back stays on screen until someone has read why
    onDone: (result) => (result.skipped.length ? setSkipped(result.skipped) : chosen.clear()),
  })
  const close = () => {
    setSkipped([])
    chosen.clear()
  }
  return (
    <>
      <Button kind={undo ? "line" : "solid"} icon={undo ? Undo2 : Check} busy={save.isPending} onClick={() => save.mutate()}>{undo ? "Undo arrival" : `Check in ${chosen.ids.length}`}</Button>
      {skipped.length > 0 && <Skipped people={skipped} onClose={close} />}
    </>
  )
}

function Skipped({ people, onClose }: { people: LeftOut[]; onClose: () => void }) {
  return (
    <Dialog title={`${count(people.length, "camper")} not checked in`} onClose={onClose}>
      <Hint>Everyone else you chose is done.</Hint>
      <LeftOutList people={people} />
      <Button onClick={onClose}>OK</Button>
    </Dialog>
  )
}

export function LeftOutList({ people }: { people: LeftOut[] }) {
  return people.map((one) => <Row key={one.id}><b>{one.name}</b><div className="text-[13px] text-sub">{one.reason}</div></Row>)
}
