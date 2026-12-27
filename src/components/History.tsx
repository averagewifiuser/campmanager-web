import { useState } from "react"
import { dayAndTime, sentence } from "@/lib/format"
import { changes } from "@/lib/history"
import type { HistoryEntry } from "@/lib/types"
import { Button } from "./ui/button"
import { Row } from "./ui/kit"

const ACTIONS: Record<string, string> = {
  "camper.category": "Category changed",
  "camper.check_in": "Checked in",
  "camper.check_out": "Check-in undone",
  "camper.approve": "Registration approved",
  "camper.cancel": "Registration cancelled",
  "camper.restore": "Registration brought back",
  "waitlist.offer": "Waitlist place offered",
  "waitlist.remove": "Removed from the waitlist",
  "payment.void": "Payment voided",
  "ledger.edit": "Ledger entry corrected",
  "ledger.delete": "Ledger entry deleted",
  "ledger.restore": "Ledger entry restored",
  "team.add": "Added to the team",
  "team.role": "Role changed",
  "team.job": "Job changed",
  "team.job_ended": "Job ended",
  "team.remove": "Removed from the team",
  "team.reset_sign_in": "Sign-in reset",
  "organisation.settings": "Settings changed",
  "organisation.logo": "Logo changed",
  "organisation.logo_removed": "Logo removed",
  "church.delete": "Church deleted",
  "camp.delete": "Camp deleted",
}
const FIRST = 5

export function History({ entries }: { entries: HistoryEntry[] }) {
  const [showsAll, setShowsAll] = useState(false)
  return (
    <>
      {(showsAll ? entries : entries.slice(0, FIRST)).map((entry) => (
        <Row key={entry.id}>
          <div className="text-[15px] font-semibold">{ACTIONS[entry.action] ?? sentence(entry.action.split(".").pop())}</div>
          <div className="break-words text-[13px] text-sub">
            {[changes(entry), entry.reason && `Reason: ${entry.reason}`, `${entry.by ?? "The system"}, ${dayAndTime(entry.at)}`].filter(Boolean).join(". ")}
          </div>
        </Row>
      ))}
      {entries.length > FIRST && !showsAll && <Button kind="line" onClick={() => setShowsAll(true)}>See all changes</Button>}
    </>
  )
}
