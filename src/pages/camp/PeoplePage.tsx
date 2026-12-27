import { ChevronRight, Download, IdCard, Plus } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"
import { CardsDialog } from "@/components/CardsDialog"
import { CheckInMany } from "@/components/CheckInMany"
import { ChooseMany, ChosenBar } from "@/components/ChooseMany"
import { FilterPanel } from "@/components/FilterPanel"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { ArrivalBadge, BalanceBadge, CamperName } from "@/components/people"
import { FillRoomsDialog } from "@/components/rooms/FillRoomsDialog"
import { SearchFilter } from "@/components/SearchFilter"
import { Button, ButtonLink } from "@/components/ui/button"
import { buttonClass } from "@/components/ui/button-class"
import { type Option, Select } from "@/components/ui/fields"
import { Card, Load, Pager } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet, usePage, useSave } from "@/hooks/useData"
import { useChosen } from "@/hooks/useChosen"
import { useFilters } from "@/hooks/useFilters"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { allCampers, byChurch, sexAndAge, sheetRow } from "@/lib/campers"
import { saveSheet } from "@/lib/files"
import { fullName } from "@/lib/format"
import type { CamperRow, Category, Church, Question } from "@/lib/types"

const PER_PAGE = 25

const STATUS: Option[] = [["pending", "Waiting for approval"], ["cancelled", "Cancelled"]]
const PAYMENT: Option[] = [["paid", "Paid"], ["owing", "Owes money"]]
const ARRIVAL: Option[] = [["true", "Arrived"], ["false", "Expected"]]
const ROOM: Option[] = [["true", "Has a room"], ["false", "No room"]]
const ORDER: Option[] = [["name", "By name"], ["church", "By church"]]
const FILTERS = ["church_id", "category_id", "payment", "checked_in", "has_room", "status"]

export function PeoplePage() {
  const camp = useCamp()
  const [filters, setFilters] = useFilters()
  const { page = "1", per_page = PER_PAGE, ...wanted } = filters
  const campers = usePage<CamperRow>(`${camp.api}/registrations`, { ...wanted, page, per_page })
  const exporting = useSave(() => exportCampers(camp.api, camp.name, wanted))
  const chosen = useChosen<CamperRow>()
  const [dialog, setDialog] = useState<"cards" | "chosen cards" | "rooms">()
  const close = () => setDialog(undefined)
  return (
    <Page
      title="People"
      actions={<>
        <Button kind="line" icon={Download} busy={exporting.isPending} onClick={() => exporting.mutate()}>Export</Button>
        <Button kind="line" icon={IdCard} onClick={() => setDialog("cards")}>Cards</Button>
        <ButtonLink icon={Plus} to={camp.to("people/new")}>Add camper</ButtonLink>
      </>}
    >
      <SectionTabs section="people" />
      <Card>
        <Filters filters={filters} setFilters={setFilters} />
        <Load from={campers}>
          {({ data, pagination }) => (
            <>
              <ChooseMany page={data} total={pagination.total} filters={wanted} chosen={chosen} />
              <Table label="Registrations" columns={COLUMNS} rows={data} ticks={{ ...chosen, nameOf: fullName }} empty={Object.keys(wanted).length ? "Nobody matches these filters" : "Nobody has registered yet"} />
              <Pager page={pagination.page} perPage={pagination.per_page} total={pagination.total} onPage={(to) => setFilters({ page: String(to) })} onPerPage={(size) => setFilters({ per_page: String(size) })} />
            </>
          )}
        </Load>
      </Card>
      <ChosenBar chosen={chosen}>
        <CheckInMany chosen={chosen} />
        {camp.can(["room_allocations"]) && <Button kind="line" onClick={() => setDialog("rooms")}>Find rooms</Button>}
        <Button kind="line" onClick={() => setDialog("chosen cards")}>Print cards</Button>
      </ChosenBar>
      {dialog === "cards" && <CardsDialog total={campers.data?.pagination.total ?? 0} load={() => allCampers(camp.api, { ...wanted, sort: "church" })} onClose={close} />}
      {dialog === "chosen cards" && <CardsDialog total={chosen.ids.length} load={() => Promise.resolve(byChurch(chosen.rows))} onClose={close} />}
      {dialog === "rooms" && (
        <FillRoomsDialog
          camperIds={chosen.ids} onClose={close}
          onDone={() => {
            close()
            chosen.clear()
          }}
        />
      )}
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
  { head: "Camper", cell: (camper) => <CamperName camper={camper} more={<span className="md:hidden">, {camper.church_name}</span>} /> },
  { head: "Details", isExtra: true, cell: (camper) => <span>{sexAndAge(camper)}<span className="block text-[13px] text-sub">{camper.category_name}</span></span> },
  { head: "Church", isExtra: true, cell: (camper) => camper.church_name },
  { head: "Room", isPlain: true, cell: (camper) => camper.room ?? "No room" },
  { head: "Payment", isPlain: true, cell: (camper) => <BalanceBadge camper={camper} /> },
  { head: "Arrival", isPlain: true, cell: (camper) => <ArrivalBadge camper={camper} /> },
  {
    cell: (camper) => (
      <Link to={camper.id} aria-label={`Open ${fullName(camper)}`} className={buttonClass("quiet", false, "w-touch px-0")}>
        <ChevronRight size={18} aria-hidden />
      </Link>
    ),
  },
]

function Filters({ filters, setFilters }: { filters: Record<string, string>; setFilters: ReturnType<typeof useFilters>[1] }) {
  const camp = useCamp()
  const churches = useGet<Church[]>(`${camp.api}/churches`)
  const categories = useGet<Category[]>(`${camp.api}/categories`)
  const pick = (name: string, label: string, blank: string, options: Option[]) => (
    <Select label={label} blank={blank} options={options} value={filters[name] ?? ""} onChange={(event) => setFilters({ [name]: event.target.value })} />
  )
  return (
    <FilterPanel
      search={<SearchFilter placeholder="Name, code or phone" value={filters.q} setFilters={setFilters} />}
      inUse={FILTERS.filter((name) => filters[name]).length}
      onClear={() => setFilters(Object.fromEntries(FILTERS.map((name) => [name, undefined])))}
    >
      {pick("church_id", "Church", "All churches", (churches.data ?? []).map((one) => [one.id, one.name]))}
      {pick("category_id", "Category", "All categories", (categories.data ?? []).map((one) => [one.id, one.name]))}
      {pick("payment", "Payment", "Any", PAYMENT)}
      {pick("checked_in", "Arrival", "Any", ARRIVAL)}
      {pick("has_room", "Room", "Any", ROOM)}
      {pick("status", "Status", "Registered", STATUS)}
      {pick("sort", "Order", "Newest first", ORDER)}
    </FilterPanel>
  )
}
