import { BedDouble, Check } from "lucide-react"
import { useState } from "react"
import { SearchField } from "@/components/SearchField"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button } from "@/components/ui/button"
import { Choices, Badge, Card, Empty, Load, Notice, Pager } from "@/components/ui/kit"
import { Tick } from "@/components/ui/fields"
import { useGet, usePage, useSave } from "@/hooks/useData"
import { useDelayed } from "@/hooks/useDelayed"
import { useFilters } from "@/hooks/useFilters"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { sexAndAge } from "@/lib/campers"
import { count, fullName } from "@/lib/format"
import { beds, roomName } from "@/lib/rooms"
import type { CamperRow, Room } from "@/lib/types"
import { cn } from "@/lib/utils"

const PER_PAGE = 20
type For = "female" | "male"

/** Pick campers on one side and a room on the other. */
export function AssignRoomsPage() {
  const camp = useCamp()
  const [filters, setFilters] = useFilters()
  const sex: For = filters.sex === "male" ? "male" : "female"
  const [chosen, setChosen] = useState<string[]>(filters.camper ? [filters.camper] : [])
  const [roomId, setRoomId] = useState<string>()
  const rooms = useGet<Room[]>(`${camp.api}/rooms`)
  const room = rooms.data?.find((one) => one.id === roomId)
  const save = useSave(() => api.post(`${camp.api}/room-allocations`, { room_id: roomId, registration_ids: chosen }), {
    done: () => `${count(chosen.length, "camper")} now in ${roomName(room!)}`,
    onDone: () => {
      setChosen([])
      setRoomId(undefined)
    },
  })
  const change = (next: For) => {
    setChosen([])
    setRoomId(undefined)
    setFilters({ sex: next, camper: undefined })
  }
  const ready = room !== undefined && chosen.length > 0
  const tooMany = room !== undefined && chosen.length > room.available_capacity
  return (
    <Page title="Assign rooms">
      <SectionTabs section="rooms" />
      <Choices label="Who for" options={[["female", "Women"], ["male", "Men"]]} value={sex} onChange={change} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <NoRoomYet sex={sex} chosen={chosen} setChosen={setChosen} />
        <Card title="Rooms with space">
          <Load from={rooms}>{(rows) => <RoomPicker rooms={rows} sex={sex} value={roomId} onPick={setRoomId} />}</Load>
          <Notice tone="blue" icon={Check}>This does not check anyone in.</Notice>
          {tooMany && <Notice tone="warn">Only {count(room.available_capacity, "bed is", "beds are")} free there.</Notice>}
          <Button icon={BedDouble} className={ready ? "sticky bottom-3" : ""} busy={save.isPending} disabled={!ready || tooMany} onClick={() => save.mutate()}>
            {ready ? `Put ${count(chosen.length, "camper")} in ${roomName(room)}` : "Choose campers and a room"}
          </Button>
        </Card>
      </div>
    </Page>
  )
}

function NoRoomYet({ sex, chosen, setChosen }: { sex: For; chosen: string[]; setChosen: (ids: string[]) => void }) {
  const camp = useCamp()
  const [text, setText] = useState("")
  const [page, setPage] = useState(1)
  const q = useDelayed(text.trim())
  const campers = usePage<CamperRow>(`${camp.api}/registrations`, { has_room: false, sex, q: q || undefined, page, per_page: PER_PAGE })
  const toggle = (id: string) => setChosen(chosen.includes(id) ? chosen.filter((one) => one !== id) : [...chosen, id])
  return (
    <Card title="No room yet" action={campers.data && <Badge tone="warn">{campers.data.pagination.total}</Badge>}>
      <SearchField
        label="Search" placeholder="Name, code or phone" value={text}
        onChange={(value) => {
          setText(value)
          setPage(1)
        }}
      />
      <Load from={campers}>
        {({ data, pagination }) => (
          <>
            {data.length === 0 && <Empty title={q ? "Nobody matches" : "Everyone here has a room"} />}
            <div>
              {data.map((camper) => (
                <Tick key={camper.id} className="border-t border-hair py-1.5" checked={chosen.includes(camper.id)} onChange={() => toggle(camper.id)} label={<b>{fullName(camper)}</b>} hint={`${sexAndAge(camper)}, ${camper.church_name}`} />
              ))}
            </div>
            <Pager page={Math.min(page, Math.max(Math.ceil(pagination.total / PER_PAGE), 1))} perPage={PER_PAGE} total={pagination.total} onPage={setPage} />
          </>
        )}
      </Load>
    </Card>
  )
}

function RoomPicker({ rooms, sex, value, onPick }: { rooms: Room[]; sex: For; value?: string; onPick: (id: string) => void }) {
  const open = rooms.filter((room) => !room.is_damaged && !room.is_full && (room.room_gender === sex || room.room_gender === "other"))
  if (open.length === 0) return <Empty title="No room has space">Add rooms, or free a bed on the Rooms page.</Empty>
  return (
    <div className="flex max-h-[60vh] flex-col gap-2.5 overflow-y-auto p-1">
      {open.map((room) => (
        <button key={room.id} type="button" aria-pressed={room.id === value} onClick={() => onPick(room.id)} className={cn("flex min-h-[60px] flex-none items-center justify-between gap-3 rounded-xl border-2 px-4 text-left text-[15px]", room.id === value ? "border-section bg-teal" : "border-line bg-white hover:bg-page")}>
          <b>{roomName(room)}</b>
          <span className="flex-none">{room.available_capacity} of {beds(room)} free</span>
        </button>
      ))}
    </div>
  )
}
