import { Check, Clock, Minus, PackageCheck, Pencil, Plus, ShoppingBag, Trash2, X } from "lucide-react"
import { useState } from "react"
import { SearchField } from "@/components/SearchField"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button, IconButton } from "@/components/ui/button"
import { Confirm } from "@/components/ui/dialog"
import { Field, Select, Tick } from "@/components/ui/fields"
import { Badge, Card, Choices, Columns, Empty, Hint, Load, Pager, Person, Problem, Row, Tile, Tiles } from "@/components/ui/kit"
import { useGet, useSave } from "@/hooks/useData"
import { useSlices } from "@/hooks/useSlices"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import { dayAndTime, money } from "@/lib/format"
import { basketTotal } from "@/lib/money"
import type { Sale, StockItem } from "@/lib/types"

type View = "all" | "waiting"

export function ShopPage() {
  const camp = useCamp()
  const stock = useGet<StockItem[]>(`${camp.api}/inventory`)
  const sales = useGet<Sale[]>(`${camp.api}/purchases`)
  const [editing, setEditing] = useState<Sale>()
  return (
    <Page title="Shop">
      <SectionTabs section="shop" />
      <Load from={stock}>
        {(items) => (
          <>
            {sales.data && <Totals sales={sales.data} />}
            <Columns
              main={<Load from={sales}>{(rows) => <Sales sales={rows} items={items} onEdit={setEditing} />}</Load>}
              side={<SaleForm key={editing?.id ?? "new"} items={items} sale={editing} onDone={() => setEditing(undefined)} />}
            />
          </>
        )}
      </Load>
    </Page>
  )
}

function Totals({ sales }: { sales: Sale[] }) {
  const sold = sales.flatMap((sale) => sale.items).reduce((sum, item) => sum + item.quantity, 0)
  return (
    <Tiles>
      <Tile value={money(sales.reduce((sum, sale) => sum + Number(sale.amount), 0))} label="sales" tone="pink" icon={ShoppingBag} />
      <Tile value={sold} label="items sold" tone="blue" icon={Check} />
      <Tile value={sales.filter((sale) => !sale.is_item_supplied).length} label="paid, not collected" tone="warn" icon={Clock} />
    </Tiles>
  )
}

function Sales({ sales, items, onEdit }: { sales: Sale[]; items: StockItem[]; onEdit: (sale: Sale) => void }) {
  const [view, setView] = useState<View>("all")
  const [text, setText] = useState("")
  const matches = sales.filter((sale) => (view === "all" || !sale.is_item_supplied) && (sale.camper_name ?? "").toLowerCase().includes(text.trim().toLowerCase()))
  const { rows, pager } = useSlices(matches)
  return (
    <Card title="Recent sales">
      <Choices label="Show" options={[["all", "All"], ["waiting", "Not collected"]]} value={view} onChange={setView} />
      <SearchField label="Search" placeholder="Who bought it" value={text} onChange={setText} />
      {rows.length === 0 && <Empty title={text.trim() ? "No sale matches" : view === "all" ? "No sales yet" : "Everything has been collected"} />}
      {rows.map((sale) => <SaleRow key={sale.id} sale={sale} items={items} onEdit={() => onEdit(sale)} />)}
      <Pager {...pager} />
    </Card>
  )
}

function SaleRow({ sale, items, onEdit }: { sale: Sale; items: StockItem[]; onEdit: () => void }) {
  const [isDeleting, setDeleting] = useState(false)
  const collect = useSave(() => api.put(`/camps/purchases/${sale.id}`, { amount: sale.amount, items: sale.items, camper_name: sale.camper_name, is_item_supplied: true }), { done: "Marked as collected" })
  const remove = useSave(() => api.remove(`/camps/purchases/${sale.id}`), { done: "Sale deleted", onDone: () => setDeleting(false), showsOwnError: true })
  const bought = sale.items.map((item) => `${items.find((one) => one.id === item.inventory_id)?.name ?? "Item no longer sold"} × ${item.quantity}`).join(", ")
  const buyer = sale.camper_name || "No name"
  // Editing works out the total again, which needs the price of every item
  const canEdit = sale.items.every((item) => items.some((one) => one.id === item.inventory_id))
  return (
    <div className="flex flex-col gap-3 border-t border-hair pt-3.5 sm:flex-row sm:items-center sm:justify-between">
      <Person tone="pink" name={buyer} detail={`${bought}. ${money(sale.amount)}, ${dayAndTime(sale.purchase_date)}, sold by ${sale.sold_by}`} />
      <div className="flex flex-none items-center justify-end gap-2">
        {sale.is_item_supplied
          ? <Badge tone="ok" icon={Check}>Collected</Badge>
          : <Button kind="line" icon={PackageCheck} busy={collect.isPending} onClick={() => collect.mutate()}>Mark collected</Button>}
        {canEdit && <IconButton label={`Edit the sale to ${buyer}`} icon={Pencil} onClick={onEdit} />}
        <IconButton label={`Delete the sale to ${buyer}`} icon={Trash2} onClick={() => setDeleting(true)} />
      </div>
      {isDeleting && (
        <Confirm title="Delete this sale?" action="Delete sale" save={{ ...remove, mutate: () => remove.mutate() }} onClose={() => setDeleting(false)}>
          {money(sale.amount)} to {buyer}. {sale.is_item_supplied && "Stock does not change: if the items came back, correct the count on the Stock page."}
        </Confirm>
      )}
    </div>
  )
}

type Basket = Record<string, number>

/** The till: pick items, take the money, hand them over. Also corrects a past sale. */
function SaleForm({ items, sale, onDone }: { items: StockItem[]; sale?: Sale; onDone: () => void }) {
  const camp = useCamp()
  const [basket, setBasket] = useState<Basket>(() => Object.fromEntries(sale?.items.map((item) => [item.inventory_id, item.quantity]) ?? []))
  const [buyer, setBuyer] = useState(sale?.camper_name ?? "")
  const [isCollected, setCollected] = useState(sale?.is_item_supplied ?? true)
  const lines = items.filter((item) => basket[item.id]).map((item) => ({ ...item, inStock: item.quantity, quantity: basket[item.id] }))
  const total = basketTotal(lines)
  const setQuantity = (id: string, quantity: number) => setBasket({ ...basket, [id]: Math.max(quantity, 0) })
  const save = useSave(() => {
    const details = { amount: total, camper_name: buyer.trim() || null, is_item_supplied: isCollected, items: lines.map((line) => ({ inventory_id: line.id, quantity: line.quantity })) }
    return sale ? api.put(`/camps/purchases/${sale.id}`, details) : api.post(`${camp.api}/purchases`, details)
  }, {
    done: () => `${money(total)} ${sale ? "saved" : "sold"}`,
    onDone: () => {
      setBasket({})
      setBuyer("")
      setCollected(true)
      onDone()
    },
    showsOwnError: true,
  })
  const others = items.filter((item) => !basket[item.id] && item.quantity > 0)
  return (
    <Card title={sale ? "Edit sale" : "New sale"} action={sale && <Button kind="quiet" icon={X} onClick={onDone}>Stop editing</Button>}>
      <Select label="Add an item" blank={others.length ? "Choose an item" : "Nothing else in stock"} options={others.map((item) => [item.id, `${item.name}, ${money(item.cost)}`])} value="" onChange={(event) => setQuantity(event.target.value, 1)} />
      {lines.map((line) => (
        <Row key={line.id} end={<>
          <IconButton label={`One less ${line.name}`} icon={Minus} onClick={() => setQuantity(line.id, line.quantity - 1)} />
          <span aria-live="polite" className="w-6 text-center font-extrabold">{line.quantity}</span>
          <IconButton label={`One more ${line.name}`} icon={Plus} disabled={!sale && line.quantity >= line.inStock} onClick={() => setQuantity(line.id, line.quantity + 1)} />
        </>}>
          <div className="font-semibold">{line.name}</div>
          <div className="text-[13px] text-sub">{money(line.cost)} each</div>
        </Row>
      ))}
      <Row end={<b className="text-lg">{money(total)}</b>}><b>Total</b></Row>
      <Field label="Buyer (optional)" placeholder="Name or code" value={buyer} onChange={(event) => setBuyer(event.target.value)} />
      <Tick label="Handed over now" hint="Stock goes down when items are handed over" checked={isCollected} onChange={(event) => setCollected(event.target.checked)} />
      <Problem error={save.error} />
      <Button icon={Check} busy={save.isPending} disabled={lines.length === 0} onClick={() => save.mutate()}>{sale ? "Save sale" : "Complete sale"}</Button>
      <Hint>Sales are not added to the ledger by themselves.</Hint>
    </Card>
  )
}
