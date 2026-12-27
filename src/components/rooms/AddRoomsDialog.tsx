import { Check } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { readSheet } from "@/lib/files"
import { count } from "@/lib/format"
import { ROOM_COLUMNS, ROOM_FOR, type RoomRange, roomName, roomsFromSheet, roomsInRange } from "@/lib/rooms"
import type { NewRoom } from "@/lib/types"
import { Button } from "../ui/button"
import { Dialog } from "../ui/dialog"
import { Field, FieldRow, Select } from "../ui/fields"
import { FilePick } from "../ui/file-pick"
import { Card, Hint, Notice, Problem } from "../ui/kit"

interface Batch {
  new: NewRoom[]
  repeated: NewRoom[]
  beds: number
}

const SHOWN = 8

/** Add a run of rooms or a spreadsheet, after seeing what will be added. */
export function AddRoomsDialog({ onClose }: { onClose: () => void }) {
  const camp = useCamp()
  const [rooms, setRooms] = useState<NewRoom[]>()
  const check = useSave((list: NewRoom[]) => api.post<Batch>(`${camp.api}/rooms/batch`, { rooms: list, preview: true }), { onDone: (_, list) => setRooms(list), showsOwnError: true })
  const add = useSave(() => api.post<Batch>(`${camp.api}/rooms/batch`, { rooms: rooms!, preview: false }), {
    done: (batch) => `${count(batch.new.length, "room")} added`, onDone: onClose, showsOwnError: true,
  })
  return (
    <Dialog title="Add many rooms" onClose={onClose} wide>
      {rooms && check.data ? (
        <>
          <Preview batch={check.data} />
          <Problem error={add.error} />
          <div className="flex flex-wrap justify-end gap-3">
            <Button kind="quiet" onClick={() => setRooms(undefined)}>Change</Button>
            <Button icon={Check} busy={add.isPending} disabled={check.data.new.length === 0} onClick={() => add.mutate()}>Add {count(check.data.new.length, "room")}</Button>
          </div>
        </>
      ) : (
        <>
          <RangeForm onRooms={(list) => check.mutate(list)} busy={check.isPending} />
          <SheetForm onRooms={(list) => check.mutate(list)} />
          <Problem error={check.error} />
        </>
      )}
    </Dialog>
  )
}

function Preview({ batch }: { batch: Batch }) {
  return (
    <>
      <Notice tone="blue" icon={Check}>{count(batch.new.length, "new room")} with {count(batch.beds, "bed")}</Notice>
      {batch.repeated.length > 0 && <Notice tone="warn">{count(batch.repeated.length, "room")} already on your list will be skipped</Notice>}
      <ul className="text-[15px]">
        {batch.new.slice(0, SHOWN).map((room) => <li key={roomName(room)} className="border-t border-hair py-2">{roomName(room)}, {count(room.room_capacity, "bed")}</li>)}
      </ul>
      {batch.new.length > SHOWN && <Hint>And {batch.new.length - SHOWN} more</Hint>}
    </>
  )
}

function RangeForm({ onRooms, busy }: { onRooms: (rooms: NewRoom[]) => void; busy: boolean }) {
  const [problem, setProblem] = useState<Error>()
  const { register, handleSubmit, formState: { errors } } = useForm<RoomRange>({ defaultValues: { room_gender: "female", room_capacity: "4", block: "" } })
  const needed = { required: "Fill this in" }
  const submit = handleSubmit((range) => {
    try {
      setProblem(undefined)
      onRooms(roomsInRange(range))
    } catch (error) {
      setProblem(error as Error)
    }
  })
  return (
    <Card title="A run of rooms">
      <form noValidate onSubmit={submit} className="flex flex-col gap-3.5">
        <FieldRow>
          <Field label="Hostel" error={errors.hostel_name} {...register("hostel_name", needed)} />
          <Field label="Block (optional)" {...register("block")} />
          <Select label="For" options={ROOM_FOR} {...register("room_gender")} />
        </FieldRow>
        <FieldRow>
          <Field label="First room" placeholder="1 or A1" error={errors.from} {...register("from", needed)} />
          <Field label="Last room" placeholder="20 or A20" error={errors.to} {...register("to", needed)} />
          <Field label="Beds in each" type="number" min={1} error={errors.room_capacity} {...register("room_capacity", { ...needed, min: { value: 1, message: "At least 1" } })} />
        </FieldRow>
        <Problem error={problem} />
        <Button type="submit" busy={busy} className="self-start">See the rooms first</Button>
      </form>
    </Card>
  )
}

function SheetForm({ onRooms }: { onRooms: (rooms: NewRoom[]) => void }) {
  const read = useSave(async (file: File) => roomsFromSheet(await readSheet(file)), { onDone: onRooms, showsOwnError: true })
  return (
    <Card title="From a spreadsheet">
      <Hint>An Excel or CSV file with these headings: {ROOM_COLUMNS.join(", ")}.</Hint>
      <FilePick label="Choose a room list" accept=".csv,.xlsx,.xls" onFile={(file) => read.mutate(file)} />
      <Problem error={read.error} />
    </Card>
  )
}

