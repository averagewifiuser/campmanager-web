import { Banknote } from "lucide-react"
import { Link } from "react-router-dom"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { ArrivalBadge, BalanceBadge, CamperName } from "@/components/people"
import { SearchFilter } from "@/components/SearchFilter"
import { ButtonLink } from "@/components/ui/button"
import { Select } from "@/components/ui/fields"
import { Badge, Card, Empty, Hint, Load, Pager, Row } from "@/components/ui/kit"
import { usePage } from "@/hooks/useData"
import { useFilters } from "@/hooks/useFilters"
import { useCamp } from "@/lib/camp"
import { count, money } from "@/lib/format"
import type { Group } from "@/lib/types"

const PER_PAGE = 10

export function GroupsPage() {
  const camp = useCamp()
  const [filters, setFilters] = useFilters()
  const { page = "1", ...wanted } = filters
  const groups = usePage<Group>(`${camp.api}/groups`, { ...wanted, page, per_page: PER_PAGE })
  return (
    <Page title="Groups">
      <SectionTabs section="people" />
      <Hint>Families and churches that registered together, with one person paying.</Hint>
      <Card>
        <div className="grid items-end gap-3 sm:grid-cols-[2fr_1fr]">
          <SearchFilter placeholder="Group, payer or anyone in it" value={filters.q} setFilters={setFilters} />
          <Select label="Payment" blank="Any" options={[["owing", "Owes money"]]} value={filters.payment ?? ""} onChange={(event) => setFilters({ payment: event.target.value })} />
        </div>
      </Card>
      <Load from={groups}>
        {({ data, pagination }) => (
          <>
            {data.length === 0 && <Card>{Object.keys(wanted).length ? <Empty title="No group matches" /> : <Empty title="No groups yet">A group appears here when someone registers two or more people at once.</Empty>}</Card>}
            {data.map((group) => <GroupCard key={group.id} group={group} />)}
            {data.length > 0 && <Pager page={Number(page)} perPage={PER_PAGE} total={pagination.total} onPage={(to) => setFilters({ page: String(to) })} />}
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
