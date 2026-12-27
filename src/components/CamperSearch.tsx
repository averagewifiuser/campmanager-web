import { useState } from "react"
import { usePage } from "@/hooks/useData"
import { useDelayed } from "@/hooks/useDelayed"
import { useCamp } from "@/lib/camp"
import { fullName } from "@/lib/format"
import type { CamperRow } from "@/lib/types"
import { BalanceBadge, CamperName } from "./people"
import { SearchField } from "./SearchField"
import { Button } from "./ui/button"
import { Hint, Row } from "./ui/kit"

const SHOWN = 6
const LETTERS_NEEDED = 2

/** Find campers by name, code or phone and add them one at a time. */
export function CamperSearch({ label, chosen, onAdd, showsBalance }: { label: string; chosen: string[]; onAdd: (camper: CamperRow) => void; showsBalance?: boolean }) {
  const camp = useCamp()
  const [text, setText] = useState("")
  const q = useDelayed(text.trim())
  const canSearch = q.length >= LETTERS_NEEDED && text.trim() !== ""
  return (
    <div className="flex flex-col gap-3">
      <SearchField label={label} placeholder="Name, code or phone" value={text} onChange={setText} />
      {canSearch && <Results path={`${camp.api}/registrations`} q={q} chosen={chosen} showsBalance={showsBalance} onAdd={(camper) => {
        onAdd(camper)
        setText("")
      }} />}
    </div>
  )
}

function Results({ path, q, chosen, onAdd, showsBalance }: { path: string; q: string; chosen: string[]; onAdd: (camper: CamperRow) => void; showsBalance?: boolean }) {
  const found = usePage<CamperRow>(path, { q, per_page: SHOWN })
  const campers = found.data?.data.filter((camper) => !chosen.includes(camper.id))
  if (!campers) return <Hint>Looking…</Hint>
  if (campers.length === 0) return <Hint>Nobody else matches "{q}".</Hint>
  return campers.map((camper) => (
    <Row key={camper.id} end={<>{showsBalance && <BalanceBadge camper={camper} />}<Button kind="line" aria-label={`Add ${fullName(camper)}`} onClick={() => onAdd(camper)}>Add</Button></>}>
      <CamperName camper={camper} />
    </Row>
  ))
}
