import { ChevronRight, Download, IdCard, Plus } from "lucide-react"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { CardsDialog } from "@/components/CardsDialog"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { ArrivalBadge, BalanceBadge, CamperName } from "@/components/people"
import { SearchField } from "@/components/SearchField"
import { Button, ButtonLink } from "@/components/ui/button"
import { buttonClass } from "@/components/ui/button-class"
import { type Option, Select } from "@/components/ui/fields"
import { Card, Load, Pager } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet, usePage, useSave } from "@/hooks/useData"
import { useDelayed } from "@/hooks/useDelayed"
import { useFilters } from "@/hooks/useFilters"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { allCampers, sexAndAge, sheetRow } from "@/lib/campers"
import { saveSheet } from "@/lib/files"
import { fullName } from "@/lib/format"
import type { CamperRow, Category, Church, Question } from "@/lib/types"

const PER_PAGE = 25

const STATUS: Option[] = [["pending", "Waiting for approval"], ["cancelled", "Cancelled"]]
const PAYMENT: Option[] = [["paid", "Paid"], ["owing", "Owes money"]]
const ARRIVAL: Option[] = [["true", "Arrived"], ["false", "Expected"]]
const ROOM: Option[] = [["true", "Has a room"], ["false", "No room"]]

export function PeoplePage() {
  const camp = useCamp()
  const [filters, setFilters] = useFilters()
  const { page = "1", ...chosen } = filters
  const campers = usePage<CamperRow>(`${camp.api}/registrations`, { ...chosen, page, per_page: PER_PAGE })
  const exporting = useSave(() => exportCampers(camp.api, camp.name, chosen))
  const [showsCards, setShowsCards] = useState(false)
  return (
    <Page
      title="People"
      actions={<>
        <Button kind="line" icon={Download} busy={exporting.isPending} onClick={() => exporting.mutate()}>Export</Button>
        <Button kind="line" icon={IdCard} onClick={() => setShowsCards(true)}>Cards</Button>
        <ButtonLink icon={Plus} to={camp.to("people/new")}>Add camper</ButtonLink>
      </>}
    >
      <SectionTabs section="people" />
      <Card>
        <Filters filters={filters} setFilters={setFilters} />
        <Load from={campers}>
          {({ data, pagination }) => (
            <>
              <Table label="Registrations" columns={COLUMNS} rows={data} empty={Object.keys(chosen).length ? "Nobody matches these filters" : "Nobody has registered yet"} />
              <Pager page={pagination.page} perPage={pagination.per_page} total={pagination.total} onPage={(to) => setFilters({ page: String(to) })} />
            </>
          )}
        </Load>
      </Card>
      {showsCards && <CardsDialog filters={chosen} total={campers.data?.pagination.total ?? 0} onClose={() => setShowsCards(false)} />}
    </Page>
  )
}

async function exportCampers(path: string, name: string, filters: object) {
  const [campers, churches, questions] = await Promise.all([
    allCampers(path, filters), api.get<Church[]>(`${path}/churches`), api.get<Question[]>(`${path}/custom-fields`),
  ])
  await saveSheet(`${name} registrations`, campers.map((camper) => sheetRow(camper, churches, questions)))
}

const COLUMNS: Column<CamperRow>[] = [
  { head: "Camper", cell: (camper) => <CamperName camper={camper} /> },
  { head: "Details", cell: (camper) => <span>{sexAndAge(camper)}<span className="block text-[13px] text-sub">{camper.category_name}</span></span> },
  { head: "Church", cell: (camper) => camper.church_name },
  { head: "Room", cell: (camper) => camper.room ?? "None" },
  { head: "Payment", cell: (camper) => <BalanceBadge camper={camper} /> },
  { head: "Arrival", cell: (camper) => <ArrivalBadge camper={camper} /> },
  {
    cell: (camper) => (
      <Link to={camper.id} aria-label={`Open ${fullName(camper)}`} className={buttonClass("quiet", false, "max-md:w-full md:w-touch md:px-0")}>
        <span className="md:hidden">Open</span><ChevronRight size={18} aria-hidden />
      </Link>
    ),
  },
]

type SetFilters = ReturnType<typeof useFilters>[1]

function Filters({ filters, setFilters }: { filters: Record<string, string>; setFilters: SetFilters }) {
  const camp = useCamp()
  const churches = useGet<Church[]>(`${camp.api}/churches`)
  const categories = useGet<Category[]>(`${camp.api}/categories`)
  const [text, setText] = useState(filters.q ?? "")
  const search = useDelayed(text.trim())
  useEffect(() => {
    if (search !== (filters.q ?? "")) setFilters({ q: search })
  }, [search, filters.q, setFilters])

  const pick = (name: string, label: string, blank: string, options: Option[]) => (
    <Select label={label} blank={blank} options={options} value={filters[name] ?? ""} onChange={(event) => setFilters({ [name]: event.target.value })} />
  )
  return (
    <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-4">
      <SearchField className="col-span-2" label="Search" placeholder="Name, code or phone" value={text} onChange={setText} />
      {pick("church_id", "Church", "All churches", (churches.data ?? []).map((one) => [one.id, one.name]))}
      {pick("category_id", "Category", "All categories", (categories.data ?? []).map((one) => [one.id, one.name]))}
      {pick("payment", "Payment", "Any", PAYMENT)}
      {pick("checked_in", "Arrival", "Any", ARRIVAL)}
      {pick("has_room", "Room", "Any", ROOM)}
      {pick("status", "Status", "Registered", STATUS)}
    </div>
  )
}
