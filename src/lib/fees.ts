import { money } from "./format"
import type { Category } from "./types"

type Discount = Pick<Category, "discount_amount" | "discount_percentage">

/** What a category pays. The server works out the fee that is charged, the same way. */
export function priceAfter(fee: number, { discount_amount, discount_percentage }: Discount): number {
  const [amount, percentage] = [Number(discount_amount), Number(discount_percentage)]
  const off = amount > 0 ? amount : (fee * percentage) / 100
  return Math.max(Math.round((fee - off) * 100) / 100, 0)
}

export function discountText({ discount_amount, discount_percentage }: Discount): string {
  if (Number(discount_amount) > 0) return `${money(discount_amount)} off`
  return Number(discount_percentage) > 0 ? `${Number(discount_percentage)}%` : "None"
}

export interface CategoryInput {
  name: string
  kind: "none" | "percent" | "amount"
  value: string
  is_default: boolean
}

export function categoryInput(category?: Category): CategoryInput {
  if (!category) return { name: "", kind: "none", value: "", is_default: false }
  const [amount, percentage] = [Number(category.discount_amount), Number(category.discount_percentage)]
  const kind = amount > 0 ? "amount" : percentage > 0 ? "percent" : "none"
  return { name: category.name, is_default: category.is_default, kind, value: kind === "none" ? "" : String(amount || percentage) }
}

/** One kind of discount at a time: choosing one clears the other. */
export function categoryDetails({ name, kind, value, is_default }: CategoryInput) {
  return {
    name, is_default,
    discount_amount: kind === "amount" ? Number(value) || 0 : 0,
    discount_percentage: kind === "percent" ? Number(value) || 0 : 0,
  }
}
