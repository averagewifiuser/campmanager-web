import { BedDouble } from "lucide-react"
import { useState } from "react"
import { CamperTicks } from "@/components/CamperTicks"
import { ChosenBar } from "@/components/ChooseMany"
import { FillRoomsDialog } from "@/components/rooms/FillRoomsDialog"
import { SearchField } from "@/components/SearchField"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button } from "@/components/ui/button"
import { Card, Choices, Empty, Hint, Load } from "@/components/ui/kit"
import { useChosen } from "@/hooks/useChosen"
import { useGet, useSave } from "@/hooks/useData"
import { useFilters } from "@/hooks/useFilters"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { count } from "@/lib/format"
import { beds, roomName } from "@/lib/rooms"
import type { Room } from "@/lib/types"
import { cn } from "@/lib/utils"

type For = "female" | "male"

/** Pick campers, then one room for them, or let the app spread them over many. */
export function AssignRoomsPage() {
  const camp = useCamp()
  const [filters, setFilters] = useFilters()
  const sex: For = filters.sex === "male" ? "male" : "female"
  const chosen = useChosen<{ id: string }>(filters.camper ? [{ id: filters.camper }] : [])
  const [room, setRoom] = useState<Room>()
  const [isFilling, setFilling] = useState(false)
  const rooms = useGet<Room[]>(`${camp.api}/rooms`)
  const startAgain = () => {
    chosen.clear()
    setRoom(undefined)
    setFilling(false)
  }
  const change = (next: For) => {
    startAgain()
    setFilters({ sex: next, camper: undefined })
  }
  return (
    <Page title="Assign rooms">
      <SectionTabs section="rooms" />
      <Choices label="Who for" options={[["female", "Women"], ["male", "Men"]]} value={sex} onChange={change} />
      <Hint>Tick campers, then pick one room, or let the app suggest rooms for all of them. This does not check anyone in.</Hint>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <CamperTicks key={sex} title="No room yet" filters={{ has_room: false, sex }} chosen={chosen} empty="Everyone here has a room" picksChurch />
        <Card title="Rooms with space">
          <Load from={rooms}>{(rows) => <RoomPicker rooms={rows} sex={sex} value={room?.id} onPick={(one) => setRoom(one.id === room?.id ? undefined : one)} />}</Load>
        </Card>
      </div>
      <ChosenBar chosen={chosen}>
        {room ? <PutInRoom room={room} camperIds={chosen.ids} onDone={startAgain} /> : <Button icon={BedDouble} onClick={() => setFilling(true)}>Suggest rooms</Button>}
      </ChosenBar>
      {isFilling && <FillRoomsDialog camperIds={chosen.ids} onClose={() => setFilling(false)} onDone={startAgain} />}
    </Page>
  )
}

function PutInRoom({ room, camperIds, onDone }: { room: Room; camperIds: string[]; onDone: () => void }) {
  const camp = useCamp()
  const save = useSave(() => api.post(`${camp.api}/room-allocations`, { room_id: room.id, registration_ids: camperIds }), {
    done: `${count(camperIds.length, "camper")} now in ${roomName(room)}`, onDone,
  })
  const tooMany = camperIds.length > room.available_capacity
  return (
    <Button icon={BedDouble} busy={save.isPending} disabled={tooMany} onClick={() => save.mutate()}>
      {tooMany ? `Only ${count(room.available_capacity, "bed")} free in ${roomName(room)}` : `Put ${count(camperIds.length, "camper")} in ${roomName(room)}`}
    </Button>
  )
}

function RoomPicker({ rooms, sex, value, onPick }: { rooms: Room[]; sex: For; value?: string; onPick: (room: Room) => void }) {
  const [text, setText] = useState("")
  const open = rooms.filter((room) => !room.is_damaged && !room.is_full && (room.room_gender === sex || room.room_gender === "other"))
  if (open.length === 0) return <Empty title="No room has space">Add rooms, or free a bed on the Rooms page.</Empty>
  const matches = open.filter((room) => roomName(room).toLowerCase().includes(text.trim().toLowerCase()))
  return (
    <>
      <SearchField label="Find a room" placeholder="Hostel, block or room" value={text} onChange={setText} />
      {matches.length === 0 && <Empty title="No room matches" />}
      <div className="flex max-h-[60vh] flex-col gap-2.5 overflow-y-auto p-1">
        {matches.map((room) => (
          <button key={room.id} type="button" aria-pressed={room.id === value} onClick={() => onPick(room)} className={cn("flex min-h-[60px] flex-none items-center justify-between gap-3 rounded-xl border-2 px-4 text-left text-[15px]", room.id === value ? "border-section bg-teal" : "border-line bg-white hover:bg-page")}>
            <b>{roomName(room)}</b>
            <span className="flex-none">{room.available_capacity} of {beds(room)} free</span>
          </button>
        ))}
      </div>
    </>
  )
}
