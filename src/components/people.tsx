/** Small pieces about campers, shared by the pages that list them. */
import { Check, Clock, X } from "lucide-react"
import type { ReactNode } from "react"
import { fullName, money } from "@/lib/format"
import type { CamperRow } from "@/lib/types"
import { Badge, Person, StateBadge } from "./ui/kit"

export function CamperName({ camper, more }: { camper: CamperRow; more?: ReactNode }) {
  return <Person name={fullName(camper)} detail={<>Code {camper.camper_code}{more}</>} />
}

export function BalanceBadge({ camper }: { camper: CamperRow }) {
  const owes = camper.outstanding_balance
  return owes > 0
    ? <Badge tone="warn" icon={Clock}>Owes {money(owes)}</Badge>
    : <Badge tone="ok" icon={Check}>Paid</Badge>
}

export function ArrivalBadge({ camper }: { camper: CamperRow }) {
  if (camper.status === "pending") return <Badge tone="warn" icon={Clock}>Waiting for approval</Badge>
  if (camper.status === "cancelled") return <Badge tone="bad" icon={X}>Cancelled</Badge>
  return <StateBadge done={camper.has_checked_in} yes="Arrived" no="Expected" />
}
