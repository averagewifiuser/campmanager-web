import { Banknote } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { ArrivalBadge, BalanceBadge, CamperName } from "@/components/people"
import { ButtonLink } from "@/components/ui/button"
import { Badge, Card, Empty, Hint, Load, Pager, Row } from "@/components/ui/kit"
import { usePage } from "@/hooks/useData"
import { useCamp } from "@/lib/camp"
import { count, money } from "@/lib/format"
import type { Group } from "@/lib/types"

const PER_PAGE = 10

export function GroupsPage() {
  const camp = useCamp()
  const [page, setPage] = useState(1)
  const groups = usePage<Group>(`${camp.api}/groups`, { page, per_page: PER_PAGE })
  return (
    <Page title="Groups">
      <SectionTabs section="people" />
      <Hint>Families and churches that registered together, with one person paying.</Hint>
      <Load from={groups}>
        {({ data, pagination }) => (
          <>
            {data.length === 0 && <Card><Empty title="No groups yet">A group appears here when someone registers two or more people at once.</Empty></Card>}
            {data.map((group) => <GroupCard key={group.id} group={group} />)}
            {data.length > 0 && <Pager page={page} perPage={PER_PAGE} total={pagination.total} onPage={setPage} />}
          </>
        )}
      </Load>
    </Page>
  )
}

function GroupCard({ group }: { group: Group }) {
  const camp = useCamp()
  const owes = group.outstanding_balance
  return (
    <Card title={group.name} action={<Badge tone={owes > 0 ? "warn" : "ok"}>{owes > 0 ? `Owes ${money(owes)}` : "All paid"}</Badge>}>
      <Hint>{count(group.members.length, "person", "people")}, {money(group.total_amount)} in fees. {group.payer_name} is paying, {group.payer_phone}.</Hint>
      {group.members.map((camper) => (
        <Row key={camper.id} end={<><BalanceBadge camper={camper} /><span className="hidden sm:inline"><ArrivalBadge camper={camper} /></span></>}>
          <Link to={camp.to(`people/${camper.id}`)} className="block hover:underline"><CamperName camper={camper} /></Link>
        </Row>
      ))}
      {owes > 0 && camp.can(["payments"]) && <ButtonLink kind="line" icon={Banknote} className="self-start" to={camp.to(`payments/new?group=${group.id}`)}>Record a payment for this group</ButtonLink>}
    </Card>
  )
}
