import { useState } from "react"
import { useGet } from "@/hooks/useData"
import { useCamp } from "@/lib/camp"
import { count, day, money } from "@/lib/format"
import type { CountedTwice as Pair, LedgerEntry } from "@/lib/types"
import { Button } from "../ui/button"
import { Dialog } from "../ui/dialog"
import { Hint, Notice, Row } from "../ui/kit"

/** Overpayments the old version wrote twice. Nothing changes until a person decides. */
export function CountedTwice({ onDelete }: { onDelete: (entry: LedgerEntry) => void }) {
  const camp = useCamp()
  const [isOpen, setOpen] = useState(false)
  const pairs = useGet<Pair[]>(`${camp.api}/financials/counted-twice`).data ?? []
  if (pairs.length === 0) return null
  const total = pairs.reduce((sum, pair) => sum + Number(pair.repeat.amount), 0)
  return (
    <>
      <Notice tone="warn" action={<Button kind="line" onClick={() => setOpen(true)}>Review</Button>}>
        {count(pairs.length, "overpayment")} may be counted twice, adding {money(total)} to your income.
      </Notice>
      {isOpen && (
        <Dialog title="Counted twice" onClose={() => setOpen(false)} wide>
          <Hint>An earlier version recorded the extra part of an overpayment a second time. The first entry already holds the full amount. Check each one, then delete the repeat if it is wrong. You can bring it back.</Hint>
          {pairs.map(({ repeat, original }) => (
            <Row key={repeat.id} end={<Button kind="danger" aria-label={`Delete the repeat of ${original.reference_number}`} onClick={() => onDelete(repeat)}>Delete repeat</Button>}>
              <div className="font-semibold">{money(repeat.amount)} repeated on {day(repeat.date)}</div>
              <div className="text-[13px] text-sub">Full payment: {original.reference_number}, {money(original.amount)}, {day(original.date)}</div>
            </Row>
          ))}
        </Dialog>
      )}
    </>
  )
}
