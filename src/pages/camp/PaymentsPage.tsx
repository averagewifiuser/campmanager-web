import { Check, Clock, Download, Plus, Receipt, Users, X } from "lucide-react"
import { useState } from "react"
import { FilterPanel } from "@/components/FilterPanel"
import { SearchField } from "@/components/SearchField"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button, ButtonLink } from "@/components/ui/button"
import { Field, Select } from "@/components/ui/fields"
import { Badge, Card, Load, Pager, Tile, Tiles } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { VoidPayment } from "@/components/VoidPayment"
import { useGet, useSave } from "@/hooks/useData"
import { useSlices } from "@/hooks/useSlices"
import { useCamp } from "@/lib/camp"
import { saveSheet } from "@/lib/files"
import { day, method, money } from "@/lib/format"
import { PAY_METHODS, isBetween, payersOf } from "@/lib/money"
import type { Overview, Payment } from "@/lib/types"

export function PaymentsPage() {
  const camp = useCamp()
  const payments = useGet<Payment[]>(`${camp.api}/payments`)
  const totals = useGet<Overview>(`${camp.api}/overview`).data?.money
  return (
    <Page title="Payments" actions={<ButtonLink icon={Plus} to={camp.to("payments/new")}>Record payment</ButtonLink>}>
      <SectionTabs section="money" />
      {totals && (
        <Tiles>
          <Tile value={money(totals.expected)} label="expected in fees" tone="blue" icon={Receipt} />
          <Tile value={money(totals.received)} label="collected" tone="ok" icon={Check} />
          <Tile value={money(totals.owing)} label="still owing" tone="warn" icon={Clock} />
          <Tile value={totals.campers_owing} label="campers owing" tone="purple" icon={Users} />
        </Tiles>
      )}
      <Load from={payments}>{(rows) => <PaymentList payments={rows} />}</Load>
    </Page>
  )
}

function PaymentList({ payments }: { payments: Payment[] }) {
  const camp = useCamp()
  const [text, setText] = useState("")
  const [channel, setChannel] = useState("")
  const [status, setStatus] = useState("")
  const [from, setFrom] = useState("")
  const [voiding, setVoiding] = useState<Payment>()
  const wanted = text.trim().toLowerCase()
  const matches = payments.filter((one) =>
    `${payersOf(one)} ${one.payment_reference ?? ""}`.toLowerCase().includes(wanted)
    && (!channel || one.payment_channel === channel)
    && (!status || one.is_void === (status === "void"))
    && isBetween(one.payment_date, from))
  const { rows, pager } = useSlices(matches)
  const exporting = useSave(() => saveSheet(`${camp.name} payments`, matches.map(paymentRow)))
  return (
    <Card title="All payments" action={<Button kind="line" icon={Download} busy={exporting.isPending} onClick={() => exporting.mutate()}>Export</Button>}>
      <FilterPanel
        search={<SearchField label="Search" placeholder="Camper or reference" value={text} onChange={setText} />}
        inUse={[channel, status, from].filter(Boolean).length} onClear={() => [setChannel, setStatus, setFrom].forEach((set) => set(""))}
      >
        <Select label="Method" blank="All methods" options={PAY_METHODS} value={channel} onChange={(event) => setChannel(event.target.value)} />
        <Select label="Status" blank="Any status" options={[["received", "Received"], ["void", "Void"]]} value={status} onChange={(event) => setStatus(event.target.value)} />
        <Field label="Since" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
      </FilterPanel>
      <Table label="Payments" rows={rows} columns={columns(setVoiding)} empty={payments.length ? "No payment matches" : "No payments yet"} />
      <Pager {...pager} />
      {voiding && <VoidPayment payment={voiding} onClose={() => setVoiding(undefined)} />}
    </Card>
  )
}

const paymentRow = (one: Payment) => ({
  Reference: one.payment_reference, For: payersOf(one), Method: method(one.payment_channel), Date: day(one.payment_date),
  "Amount (GHS)": one.amount, Status: one.is_void ? "Void" : "Received", "Taken by": one.recorded_by, "Why void": one.void_reason,
})

const columns = (onVoid: (payment: Payment) => void): Column<Payment>[] => [
  { head: "Reference", cell: (one) => <span className="font-semibold">{one.payment_reference ?? "None"}</span> },
  { head: "For", isPlain: true, cell: payersOf },
  { head: "Method", isPlain: true, cell: (one) => method(one.payment_channel) },
  { head: "Date", isPlain: true, cell: (one) => day(one.payment_date) },
  { head: "Amount", isPlain: true, cell: (one) => <span className="whitespace-nowrap font-semibold">{money(one.amount)}</span> },
  { head: "Taken by", isExtra: true, cell: (one) => one.recorded_by },
  {
    head: "Status", isPlain: true, cell: (one) => (one.is_void
      ? <span><Badge tone="bad" icon={X}>Void</Badge>{one.void_reason && <span className="mt-1 block text-[13px] text-sub">{one.void_reason}</span>}</span>
      : <Badge tone="ok" icon={Check}>Received</Badge>),
  },
  { cell: (one) => !one.is_void && <Button kind="danger" aria-label={`Void ${one.payment_reference ?? "payment"}`} onClick={() => onVoid(one)}>Void</Button> },
]
