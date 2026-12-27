import { Check, Undo2 } from "lucide-react"
import { useState } from "react"
import type { Chosen } from "@/hooks/useChosen"
import { useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { count } from "@/lib/format"
import { toast } from "@/lib/toast"
import type { LeftOut } from "@/lib/types"
import { Button } from "./ui/button"
import { Dialog } from "./ui/dialog"
import { Hint, Row } from "./ui/kit"

interface Result {
  /** Only the people this press changed, so undoing it leaves earlier arrivals alone. */
  changed: string[]
  skipped: LeftOut[]
}

/** One press for everyone ticked. Anyone the camp's rules hold back is named, never dropped quietly. */
export function CheckInMany({ chosen, undo }: { chosen: Pick<Chosen<{ id: string }>, "ids" | "clear">; undo?: boolean }) {
  const camp = useCamp()
  const [skipped, setSkipped] = useState<LeftOut[]>([])
  const send = (ids: string[], arrived: boolean) => api.post<Result>(`${camp.api}/registrations/check-in`, { registration_ids: ids, has_checked_in: arrived })
  const takeBack = useSave((ids: string[]) => send(ids, false), {
    done: ({ changed }) => `${count(changed.length, "camper")} no longer checked in`, onDone: chosen.clear,
  })
  const checkIn = useSave(() => send(chosen.ids, true), {
    onDone: ({ changed, skipped: heldBack }) => {
      toast({ text: `${count(changed.length, "camper")} checked in`, undo: changed.length ? () => takeBack.mutate(changed) : undefined })
      // Whoever was held back stays on screen until someone has read why
      if (heldBack.length) setSkipped(heldBack)
      else chosen.clear()
    },
  })
  const close = () => {
    setSkipped([])
    chosen.clear()
  }
  return (
    <>
      {undo
        ? <Button kind="line" icon={Undo2} busy={takeBack.isPending} onClick={() => takeBack.mutate(chosen.ids)}>Undo arrival</Button>
        : <Button icon={Check} busy={checkIn.isPending} onClick={() => checkIn.mutate()}>Check in {chosen.ids.length}</Button>}
      {skipped.length > 0 && <Skipped people={skipped} onClose={close} />}
    </>
  )
}

function Skipped({ people, onClose }: { people: LeftOut[]; onClose: () => void }) {
  return (
    <Dialog title={`${count(people.length, "camper")} not checked in`} onClose={onClose}>
      <Hint>Everyone else you chose is done.</Hint>
      <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto pb-16"><LeftOutList people={people} /></div>
    </Dialog>
  )
}

export function LeftOutList({ people }: { people: LeftOut[] }) {
  return people.map((one) => <Row key={one.id}><b>{one.name}</b><div className="text-[13px] text-sub">{one.reason}</div></Row>)
}
