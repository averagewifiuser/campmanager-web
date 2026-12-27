import { ArrowDownLeft, ArrowUpRight, Download, Pencil, Plus, Scale, Trash2, Undo2 } from "lucide-react"
import { useState } from "react"
import { CountedTwice } from "@/components/money/CountedTwice"
import { EntryForm } from "@/components/money/EntryForm"
import { FilterPanel } from "@/components/FilterPanel"
import { SearchField } from "@/components/SearchField"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button, IconButton } from "@/components/ui/button"
import { Confirm } from "@/components/ui/dialog"
import { Field, Select } from "@/components/ui/fields"
import { Card, Choices, Load, Pager, Tile, Tiles } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet, useSave } from "@/hooks/useData"
import { useSlices } from "@/hooks/useSlices"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { saveSheet } from "@/lib/files"
import { day, method, money } from "@/lib/format"
import { LEDGER_CATEGORIES, isBetween, ledgerTotals, nameOf } from "@/lib/money"
import type { LedgerEntry } from "@/lib/types"

type Open = { kind: "add" } | { kind: "edit" | "delete"; entry: LedgerEntry }
type View = "current" | "deleted"
const NO_FILTERS = { text: "", type: "", category: "", from: "", to: "" }

export function LedgerPage() {
  const camp = useCamp()
  const [view, setView] = useState<View>("current")
  const [open, setOpen] = useState<Open>()
  const entries = useGet<LedgerEntry[]>(`${camp.api}/financials`, { params: view === "deleted" ? { deleted: true } : undefined })
  const close = () => setOpen(undefined)
  return (
    <Page title="Ledger" actions={<Button icon={Plus} onClick={() => setOpen({ kind: "add" })}>Add entry</Button>}>
      <SectionTabs section="money" />
      <CountedTwice onDelete={(entry) => setOpen({ kind: "delete", entry })} />
      <Choices label="Show" options={[["current", "Current entries"], ["deleted", "Deleted entries"]]} value={view} onChange={setView} />
      <Load from={entries}>{(rows) => <EntryList key={view} entries={rows} view={view} onOpen={setOpen} />}</Load>
      {open?.kind === "add" && <EntryForm onClose={close} />}
      {open?.kind === "edit" && <EntryForm entry={open.entry} onClose={close} />}
      {open?.kind === "delete" && <DeleteEntry entry={open.entry} onClose={close} />}
    </Page>
  )
}

function Totals({ entries }: { entries: LedgerEntry[] }) {
  const { income, spending, balance } = ledgerTotals(entries)
  return (
    <Tiles>
      <Tile value={money(income)} label="money in" tone="ok" icon={ArrowDownLeft} />
      <Tile value={money(spending)} label="money out" tone="bad" icon={ArrowUpRight} />
      <Tile value={money(balance)} label="balance" tone="blue" icon={Scale} />
    </Tiles>
  )
}

function EntryList({ entries, view, onOpen }: { entries: LedgerEntry[]; view: View; onOpen: (open: Open) => void }) {
  const camp = useCamp()
  const [filters, setFilters] = useState(NO_FILTERS)
  const set = (name: keyof typeof filters) => (value: string) => setFilters({ ...filters, [name]: value })
  const wanted = filters.text.trim().toLowerCase()
  const matches = entries.filter((entry) =>
    `${entry.description} ${entry.reference_number} ${entry.received_by}`.toLowerCase().includes(wanted)
    && (!filters.type || entry.transaction_type === filters.type)
    && (!filters.category || entry.transaction_category === filters.category)
    && isBetween(entry.date, filters.from, filters.to))
  const { rows, pager } = useSlices(matches)
  const exporting = useSave(() => saveSheet(`${camp.name} ledger`, matches.map(entryRow)))
  return (
    <>
      {view === "current" && <Totals entries={matches} />}
      <Card title={view === "current" ? "Entries" : "Deleted entries"} action={<Button kind="line" icon={Download} busy={exporting.isPending} onClick={() => exporting.mutate()}>Export</Button>}>
        <FilterPanel
          search={<SearchField label="Search" placeholder="Description or reference" value={filters.text} onChange={set("text")} />}
          inUse={[filters.type, filters.category, filters.from, filters.to].filter(Boolean).length} onClear={() => setFilters({ ...NO_FILTERS, text: filters.text })}
        >
          <Select label="Type" blank="In and out" options={[["income", "Money in"], ["expense", "Money out"]]} value={filters.type} onChange={(event) => set("type")(event.target.value)} />
          <Select label="Category" blank="All categories" options={LEDGER_CATEGORIES} value={filters.category} onChange={(event) => set("category")(event.target.value)} />
          <Field label="From" type="date" value={filters.from} onChange={(event) => set("from")(event.target.value)} />
          <Field label="To" type="date" value={filters.to} onChange={(event) => set("to")(event.target.value)} />
        </FilterPanel>
        <Table label="Ledger" rows={rows} columns={[...COLUMNS, view === "current" ? actions(onOpen) : DELETED]} empty={entries.length ? "No entry matches" : view === "current" ? "No entries yet" : "Nothing has been deleted"} />
        <Pager {...pager} />
      </Card>
    </>
  )
}

const amountIn = (entry: LedgerEntry, type: LedgerEntry["transaction_type"]) => (entry.transaction_type === type ? entry.amount : undefined)

const entryRow = (entry: LedgerEntry) => ({
  Date: day(entry.date), Reference: entry.reference_number, Description: entry.description,
  Category: nameOf(LEDGER_CATEGORIES, entry.transaction_category), Method: method(entry.payment_method),
  "Money in (GHS)": amountIn(entry, "income") && Number(entry.amount), "Money out (GHS)": amountIn(entry, "expense") && Number(entry.amount),
  "Received or paid by": entry.received_by, "Recorded by": entry.recorded_by, "Why deleted": entry.delete_reason,
})

const COLUMNS: Column<LedgerEntry>[] = [
  {
    head: "Entry", cell: (entry) => (
      <span><span className="font-semibold">{entry.description}</span><span className="block text-[13px] font-normal text-sub">{entry.reference_number}, {entry.received_by}</span></span>
    ),
  },
  { head: "Date", isPlain: true, cell: (entry) => <span className="whitespace-nowrap">{day(entry.date)}</span> },
  { head: "Category", isPlain: true, cell: (entry) => nameOf(LEDGER_CATEGORIES, entry.transaction_category) },
  { head: "Method", isExtra: true, cell: (entry) => method(entry.payment_method) },
  {
    head: "Amount", isPlain: true, cell: (entry) => (
      <span className={`whitespace-nowrap font-extrabold ${entry.transaction_type === "income" ? "text-ok-ink" : "text-bad-ink"}`}>
        {entry.transaction_type === "income" ? "In" : "Out"} {money(entry.amount)}
      </span>
    ),
  },
]

const actions = (onOpen: (open: Open) => void): Column<LedgerEntry> => ({
  cell: (entry) => (
    <div className="flex justify-end gap-2">
      <IconButton label={`Correct ${entry.reference_number}`} icon={Pencil} onClick={() => onOpen({ kind: "edit", entry })} />
      {!entry.from_payment && <IconButton label={`Delete ${entry.reference_number}`} icon={Trash2} onClick={() => onOpen({ kind: "delete", entry })} />}
    </div>
  ),
})

const DELETED: Column<LedgerEntry> = { head: "Deleted", cell: (entry) => <Restore entry={entry} /> }

function Restore({ entry }: { entry: LedgerEntry }) {
  const save = useSave(() => api.post(`/camps/financials/${entry.id}/restore`), { done: "The entry counts again" })
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <span className="text-[13px] text-sub">{entry.delete_reason}{entry.deleted_by && `, ${entry.deleted_by}`}{entry.deleted_at && `, ${day(entry.deleted_at)}`}</span>
      <Button kind="line" icon={Undo2} aria-label={`Restore ${entry.reference_number}`} busy={save.isPending} onClick={() => save.mutate()}>Restore</Button>
    </div>
  )
}

function DeleteEntry({ entry, onClose }: { entry: LedgerEntry; onClose: () => void }) {
  const save = useSave((reason: string) => api.remove(`/camps/financials/${entry.id}`, { reason }), { done: "Entry deleted", onDone: onClose, showsOwnError: true })
  return (
    <Confirm title={`Delete ${entry.reference_number}?`} action="Delete entry" reason="needed" save={save} onClose={onClose}>
      {money(entry.amount)} for "{entry.description}" will stop counting. You can restore it from Deleted entries.
    </Confirm>
  )
}
