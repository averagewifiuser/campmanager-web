import { useQuery } from "@tanstack/react-query"
import { BedDouble } from "lucide-react"
import { useState } from "react"
import { LeftOutList } from "@/components/CheckInMany"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Select } from "@/components/ui/fields"
import { Hint, Load, Notice, Problem, Row } from "@/components/ui/kit"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { count } from "@/lib/format"
import { hostelsOf } from "@/lib/rooms"
import type { LeftOut, Room } from "@/lib/types"

interface Plan {
  rooms: { room_id: string; name: string; campers: { id: string; name: string; age: number }[] }[]
  left_out: LeftOut[]
}

/** Spread many campers over many rooms. Shows who goes where, and saves exactly that. */
export function FillRoomsDialog({ camperIds, onClose, onDone }: { camperIds: string[]; onClose: () => void; onDone: () => void }) {
  const camp = useCamp()
  const [hostel, setHostel] = useState("")
  const rooms = useGet<Room[]>(`${camp.api}/rooms`)
  const plan = useQuery({
    queryKey: ["suggested rooms", camp.id, hostel, camperIds],
    queryFn: () => api.post<Plan>(`${camp.api}/room-allocations/suggest`, { registration_ids: camperIds, hostel_name: hostel || null }),
    // The plan must not change under someone who is reading it
    staleTime: Infinity,
    gcTime: 0,
  })
  return (
    <Dialog title={`Rooms for ${count(camperIds.length, "camper")}`} onClose={onClose} wide>
      <Hint>Churches stay together, then similar ages. Nothing is saved until you agree.</Hint>
      <Select label="Hostel" blank="Any hostel" options={hostelsOf(rooms.data ?? []).map((name) => [name, name])} value={hostel} onChange={(event) => setHostel(event.target.value)} />
      <Load from={plan}>{(data) => <PlanView plan={data} onAgain={() => void plan.refetch()} onDone={onDone} />}</Load>
    </Dialog>
  )
}

function PlanView({ plan, onAgain, onDone }: { plan: Plan; onAgain: () => void; onDone: () => void }) {
  const camp = useCamp()
  const placed = plan.rooms.reduce((sum, room) => sum + room.campers.length, 0)
  const save = useSave(() => api.post(`${camp.api}/room-allocations/batch`, {
    rooms: plan.rooms.map((room) => ({ room_id: room.room_id, registration_ids: room.campers.map((camper) => camper.id) })),
  }), { done: `${count(placed, "camper")} now in ${count(plan.rooms.length, "room")}`, onDone, showsOwnError: true })
  const suggestAgain = () => {
    save.reset()
    onAgain()
  }
  return (
    <>
      {plan.left_out.length > 0 && (
        <details>
          <summary className="cursor-pointer"><Notice tone="warn">{count(plan.left_out.length, "camper")} will not get a room. See who.</Notice></summary>
          <div className="mt-3 flex flex-col gap-3"><LeftOutList people={plan.left_out} /></div>
        </details>
      )}
      <div className="flex max-h-[45vh] flex-col gap-3 overflow-y-auto">
        {plan.rooms.map((room) => (
          <Row key={room.room_id}>
            <b>{room.name}</b>
            <div className="text-[15px]">{room.campers.map((camper) => `${camper.name}, ${camper.age}`).join(" · ")}</div>
          </Row>
        ))}
      </div>
      <Problem error={save.error} retry={suggestAgain} />
      <Button icon={BedDouble} busy={save.isPending} disabled={placed === 0} onClick={() => save.mutate()}>
        {placed ? `Put ${count(placed, "camper")} in ${count(plan.rooms.length, "room")}` : "No room suits them"}
      </Button>
    </>
  )
}
