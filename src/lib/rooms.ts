import type { NewRoom, Room, Sex } from "./types"

export const ROOM_FOR: [Sex, string][] = [["female", "Women"], ["male", "Men"], ["other", "Anyone"]]
const MOST_ROOMS = 500

export const roomName = (room: Pick<NewRoom, "hostel_name" | "block" | "room_number">) =>
  [room.hostel_name, room.block, `Room ${room.room_number}`].filter(Boolean).join(", ")

export const beds = (room: Room) => room.room_capacity + room.extra_beds

/** Every hostel once, in the order the rooms come in. */
export const hostelsOf = (rooms: Room[]) => [...new Set(rooms.map((room) => room.hostel_name))]

export interface RoomRange {
  hostel_name: string
  block: string
  from: string
  to: string
  room_capacity: string
  room_gender: Sex
}

/** Rooms 1 to 20, or A1 to A20: the letters before the number and any leading zeros are kept. */
export function roomsInRange(range: RoomRange): NewRoom[] {
  const [first, last] = [range.from, range.to].map((text) => /^(\D*)(\d+)$/.exec(text.trim()))
  if (!first || !last || first[1] !== last[1]) throw new Error("Use numbers like 1 to 20, or A1 to A20")
  const [start, end] = [Number(first[2]), Number(last[2])]
  if (end < start) throw new Error("The last room must come after the first one")
  if (end - start >= MOST_ROOMS) throw new Error(`Add up to ${MOST_ROOMS} rooms at a time`)
  return Array.from({ length: end - start + 1 }, (_, at) => ({
    hostel_name: range.hostel_name.trim(),
    block: range.block.trim() || null,
    room_number: first[1] + String(start + at).padStart(first[2].length, "0"),
    room_gender: range.room_gender,
    room_capacity: Number(range.room_capacity),
  }))
}

const GENDERS: Record<string, Sex> = {
  female: "female", f: "female", women: "female", male: "male", m: "male", men: "male", other: "other", anyone: "other", mixed: "other",
}
export const ROOM_COLUMNS = ["Hostel", "Block", "Room", "For", "Beds"]

/** Rooms from a spreadsheet. Says which line is wrong rather than guessing. */
export function roomsFromSheet(rows: Record<string, string>[]): NewRoom[] {
  if (rows.length === 0) throw new Error("That file has no rooms in it")
  return rows.map((row, at) => {
    const room_gender = GENDERS[(row.for ?? "").toLowerCase()]
    const room_capacity = Number(row.beds)
    const problem = !row.hostel ? "needs a hostel" : !row.room ? "needs a room number"
      : !room_gender ? "needs Female, Male or Anyone under For"
        : !(Number.isInteger(room_capacity) && room_capacity > 0) ? "needs a number of beds" : ""
    // The first line of the sheet holds the headings
    if (problem) throw new Error(`Line ${at + 2} ${problem}`)
    return { hostel_name: row.hostel, block: row.block || null, room_number: row.room, room_gender, room_capacity }
  })
}
