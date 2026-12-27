import { BedDouble, Check, Plus, Users, Wrench } from "lucide-react"
import { useState } from "react"
import { AddRoomsDialog } from "@/components/rooms/AddRoomsDialog"
import { RoomDialog } from "@/components/rooms/RoomDialog"
import { SearchField } from "@/components/SearchField"
import { FilterPanel } from "@/components/FilterPanel"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button, ButtonLink } from "@/components/ui/button"
import { type Option, Select } from "@/components/ui/fields"
import { Badge, Card, Load, Pager, Tile, Tiles } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet } from "@/hooks/useData"
import { useSlices } from "@/hooks/useSlices"
import { useCamp } from "@/lib/camp"
import { ROOM_FOR, beds, hostelsOf, roomName } from "@/lib/rooms"
import type { Room } from "@/lib/types"

type Open = { kind: "room"; room?: Room } | { kind: "many" }

export function RoomsPage() {
  const camp = useCamp()
  const [open, setOpen] = useState<Open>()
  const rooms = useGet<Room[]>(`${camp.api}/rooms`)
  const close = () => setOpen(undefined)
  return (
    <Page
      title="Rooms"
      actions={<>
        {camp.can(["rooms"]) && <Button kind="line" icon={Plus} onClick={() => setOpen({ kind: "room" })}>Add room</Button>}
        {camp.can(["rooms"]) && <Button kind="line" icon={Plus} onClick={() => setOpen({ kind: "many" })}>Add many</Button>}
        {camp.can(["room_allocations"]) && <ButtonLink icon={BedDouble} to={camp.to("rooms/assign")}>Assign campers</ButtonLink>}
      </>}
    >
      <SectionTabs section="rooms" />
      <Load from={rooms}>
        {(rows) => <><Totals rooms={rows} /><RoomList rooms={rows} onOpen={(room) => setOpen({ kind: "room", room })} /></>}
      </Load>
      {open?.kind === "room" && <RoomDialog room={open.room && (rooms.data?.find((one) => one.id === open.room?.id) ?? open.room)} onClose={close} />}
      {open?.kind === "many" && <AddRoomsDialog onClose={close} />}
    </Page>
  )
}

function Totals({ rooms }: { rooms: Room[] }) {
  const usable = rooms.filter((room) => !room.is_damaged)
  const all = usable.reduce((sum, room) => sum + beds(room), 0)
  const taken = usable.reduce((sum, room) => sum + room.current_occupancy, 0)
  return (
    <Tiles>
      <Tile value={rooms.length} label="rooms" tone="teal" icon={BedDouble} />
      <Tile value={all} label="beds" tone="blue" icon={Users} />
      <Tile value={taken} label="beds taken" tone="ok" icon={Check} />
      <Tile value={rooms.length - usable.length} label="out of use" tone="warn" icon={Wrench} />
    </Tiles>
  )
}

function RoomList({ rooms, onOpen }: { rooms: Room[]; onOpen: (room: Room) => void }) {
  const [text, setText] = useState("")
  const [gender, setGender] = useState("")
  const [hostel, setHostel] = useState("")
  const [space, setSpace] = useState("")
  const matches = rooms.filter((room) =>
    roomName(room).toLowerCase().includes(text.trim().toLowerCase())
    && (!gender || room.room_gender === gender)
    && (!hostel || room.hostel_name === hostel)
    && (!space || spacesIn(room).includes(space)))
  const clear = () => [setGender, setHostel, setSpace].forEach((set) => set(""))
  const { rows, pager } = useSlices(matches)
  const columns: Column<Room>[] = [
    { head: "Room", cell: (room) => <span className="font-semibold">{roomName(room)}</span> },
    { head: "For", isPlain: true, cell: (room) => ROOM_FOR.find(([key]) => key === room.room_gender)?.[1] },
    { head: "Taken", isPlain: true, cell: (room) => `${room.current_occupancy} of ${beds(room)} beds` },
    { head: "Status", isPlain: true, cell: (room) => <RoomState room={room} /> },
    { cell: (room) => <Button kind="line" aria-label={`Open ${roomName(room)}`} onClick={() => onOpen(room)}>Open</Button> },
  ]
  return (
    <Card>
      <FilterPanel search={<SearchField label="Search" placeholder="Hostel, block or room" value={text} onChange={setText} />} inUse={[gender, hostel, space].filter(Boolean).length} onClear={clear}>
        <Select label="Hostel" blank="All hostels" options={hostelsOf(rooms).map((name) => [name, name])} value={hostel} onChange={(event) => setHostel(event.target.value)} />
        <Select label="Space" blank="Any" options={SPACE} value={space} onChange={(event) => setSpace(event.target.value)} />
        <Select label="For" blank="Everyone" options={ROOM_FOR} value={gender} onChange={(event) => setGender(event.target.value)} />
      </FilterPanel>
      <Table label="Rooms" rows={rows} columns={columns} empty={rooms.length ? "No room matches" : "No rooms yet"} />
      <Pager {...pager} />
    </Card>
  )
}

const SPACE: Option[] = [["free", "Has free beds"], ["empty", "Empty"], ["full", "Full"], ["out", "Out of use"]]

function spacesIn(room: Room): string[] {
  if (room.is_damaged) return ["out"]
  if (room.is_full) return ["full"]
  return room.current_occupancy === 0 ? ["free", "empty"] : ["free"]
}

function RoomState({ room }: { room: Room }) {
  if (room.is_damaged) return <Badge tone="warn" icon={Wrench}>Out of use</Badge>
  if (room.is_full) return <Badge tone="grey" icon={Check}>Full</Badge>
  return <Badge tone="ok">{room.available_capacity} free</Badge>
}
