import { endOfDay } from "./camp-form"
import type { RegistrationLink } from "./types"

export interface LinkInput {
  name: string
  allowed_categories: string[]
  closes: string
  usage_limit: string
  fee: string
  requires_approval: boolean
  form_description: string
  asks_all: boolean
  question_ids: string[]
}

export function linkInput(link?: RegistrationLink): LinkInput {
  return {
    name: link?.name ?? "",
    allowed_categories: link?.allowed_categories ?? [],
    closes: link?.expires_at?.slice(0, 10) ?? "",
    usage_limit: String(link?.usage_limit ?? ""),
    fee: link?.fee === null || link?.fee === undefined ? "" : String(Number(link.fee)),
    requires_approval: link?.requires_approval ?? false,
    form_description: link?.form_description ?? "",
    asks_all: !link?.question_ids,
    question_ids: link?.question_ids ?? [],
  }
}

/** Empty boxes mean "no limit" or "as the camp", which the API reads as null. */
export function linkDetails({ closes, asks_all, ...input }: LinkInput) {
  return {
    ...input,
    expires_at: closes ? endOfDay(closes) : null,
    usage_limit: input.usage_limit ? Number(input.usage_limit) : null,
    fee: input.fee === "" ? null : input.fee,
    form_description: input.form_description || null,
    question_ids: asks_all ? null : input.question_ids,
  }
}

export function linkState(link: Pick<RegistrationLink, "is_active" | "expires_at" | "usage_limit" | "usage_count">, now: Date) {
  if (!link.is_active) return "off"
  if (link.expires_at && new Date(link.expires_at) < now) return "expired"
  return link.usage_limit && link.usage_count >= link.usage_limit ? "full" : "open"
}
