import { useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { money } from "@/lib/format"
import type { Payment } from "@/lib/types"
import { Confirm } from "./ui/dialog"

/** Cancel a payment recorded by mistake. It covers the whole receipt, for everyone on it. */
export function VoidPayment({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  const save = useSave((reason: string) => api.post(`/camps/payments/${payment.id}/void`, { reason }), {
    done: "The payment is void", onDone: onClose, showsOwnError: true,
  })
  return (
    <Confirm title={`Void ${payment.payment_reference ?? "this payment"}?`} action="Void payment" reason="needed" save={save} onClose={onClose}>
      {money(payment.amount)} will stop counting, and the campers will owe it again. If one receipt covered several campers, it is voided for all of them. The record stays in the list.
    </Confirm>
  )
}
