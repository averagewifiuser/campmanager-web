import { Trash2, X } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { fullName } from "@/lib/format"
import { ROOM_FOR, roomName } from "@/lib/rooms"
import type { Room, RoomAllocation, Sex } from "@/lib/types"
import { Button, IconButton } from "../ui/button"
import { Confirm, Dialog, FormDialog } from "../ui/dialog"
import { Area, Field, FieldRow, Select, Tick } from "../ui/fields"
import { Hint, Load, Row } from "../ui/kit"

interface RoomInput {
  hostel_name: string
  block: string
  room_number: string
  room_gender: Sex
  room_capacity: number
  extra_beds: number
  is_damaged: boolean
  is_special_room: boolean
  misc_info: string
}

const BLANK: RoomInput = {
  hostel_name: "", block: "", room_number: "", room_gender: "female", room_capacity: 4, extra_beds: 0,
  is_damaged: false, is_special_room: false, misc_info: "",
}

/** Add a room, or see who is in one and change it. */
export function RoomDialog({ room, onClose }: { room?: Room; onClose: () => void }) {
  const camp = useCamp()
  const [isEditing, setEditing] = useState(!room)
  if (isEditing) return <RoomForm room={room} onClose={onClose} />
  return (
    <Dialog title={roomName(room!)} onClose={onClose}>
      <Occupants room={room!} />
      {room!.misc_info && <Hint>{room!.misc_info}</Hint>}
      {camp.can(["rooms"]) && <Button kind="line" onClick={() => setEditing(true)}>Edit room</Button>}
    </Dialog>
  )
}

function Occupants({ room }: { room: Room }) {
  const camp = useCamp()
  const allocations = useGet<RoomAllocation[]>(`${camp.api}/room-allocations`)
  const remove = useSave((id: string) => api.remove(`/camps/room-allocations/${id}`), { done: "The bed is free again" })
  return (
    <Load from={allocations}>
      {(rows) => {
        const here = rows.filter((one) => one.room_id === room.id && one.registration)
        if (here.length === 0) return <Hint>Nobody is in this room yet.</Hint>
        return here.map((one) => {
          const name = fullName(one.registration!)
          const button = camp.can(["room_allocations"]) && <IconButton label={`Take ${name} out of this room`} icon={X} disabled={remove.isPending} onClick={() => remove.mutate(one.id)} />
          return <Row key={one.id} end={button || undefined}><span className="font-semibold">{name}</span> <span className="text-sub">Code {one.registration!.camper_code}</span></Row>
        })
      }}
    </Load>
  )
}

function RoomForm({ room, onClose }: { room?: Room; onClose: () => void }) {
  const camp = useCamp()
  const [isDeleting, setDeleting] = useState(false)
  const values = room && { ...room, block: room.block ?? "", misc_info: room.misc_info ?? "" }
  const { register, handleSubmit, formState: { errors } } = useForm<RoomInput>({ defaultValues: { ...BLANK, ...values } })
  const save = useSave((input: RoomInput) => {
    const { hostel_name, block, room_number, room_gender, room_capacity, extra_beds, is_damaged, is_special_room, misc_info } = input
    const details = { hostel_name, block, room_number, room_gender, room_capacity, extra_beds, is_damaged, is_special_room, misc_info }
    return room ? api.put(`/camps/rooms/${room.id}`, details) : api.post(`${camp.api}/rooms`, details)
  }, { done: room ? "Room saved" : "Room added", onDone: onClose, showsOwnError: true })
  const remove = useSave(() => api.remove(`/camps/rooms/${room!.id}`), { done: "Room deleted", onDone: onClose, showsOwnError: true })
  if (isDeleting) {
    return <Confirm title={`Delete ${roomName(room!)}?`} action="Delete room" save={{ ...remove, mutate: () => remove.mutate() }} onClose={() => setDeleting(false)}>A room with campers in it cannot be deleted. Mark it as out of use instead if it only needs repairs.</Confirm>
  }
  return (
    <FormDialog
      title={room ? `Edit ${roomName(room)}` : "Add a room"} action={room ? "Save room" : "Add room"} save={save} onClose={onClose}
      onSubmit={handleSubmit((input) => save.mutate(input))}
      extra={room && <Button kind="danger" icon={Trash2} onClick={() => setDeleting(true)}>Delete</Button>}
    >
      <Field label="Hostel" error={errors.hostel_name} {...register("hostel_name", { required: "Fill this in" })} />
      <FieldRow>
        <Field label="Block (optional)" {...register("block")} />
        <Field label="Room number" error={errors.room_number} {...register("room_number", { required: "Fill this in" })} />
        <Select label="For" options={ROOM_FOR} {...register("room_gender")} />
      </FieldRow>
      <FieldRow>
        <Field label="Beds" type="number" min={1} error={errors.room_capacity} {...register("room_capacity", { valueAsNumber: true, min: { value: 1, message: "At least 1" }, required: "Fill this in" })} />
        <Field label="Extra beds" type="number" min={0} {...register("extra_beds", { setValueAs: (value) => Number(value) || 0 })} />
      </FieldRow>
      <Tick label="Out of use" hint="Nobody can be put in this room" {...register("is_damaged")} />
      <Tick label="Kept for guests or leaders" {...register("is_special_room")} />
      <Area label="Notes (optional)" {...register("misc_info")} />
    </FormDialog>
  )
}
