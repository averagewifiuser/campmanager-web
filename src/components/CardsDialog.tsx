import { Mail, Printer } from "lucide-react"
import { useState } from "react"
import { useSave } from "@/hooks/useData"
import { useCamp } from "@/lib/camp"
import { allCampers } from "@/lib/campers"
import { emailCard, saveCardsPdf } from "@/lib/cards"
import { count, fullName } from "@/lib/format"
import { Button } from "./ui/button"
import { Dialog } from "./ui/dialog"
import { Hint, Notice, Problem } from "./ui/kit"

/** Print or email cards for everyone the current filters match. */
export function CardsDialog({ filters, total, onClose }: { filters: object; total: number; onClose: () => void }) {
  const camp = useCamp()
  const [progress, setProgress] = useState("")
  const print = useSave(async () => saveCardsPdf(camp.name, await allCampers(camp.api, filters)), { done: "The cards are in your downloads", showsOwnError: true })
  const email = useSave(async () => {
    const campers = (await allCampers(camp.api, filters)).filter((camper) => camper.email)
    const missed: string[] = []
    for (const [at, camper] of campers.entries()) {
      setProgress(`Sending ${at + 1} of ${campers.length}`)
      await emailCard(camp.name, camper).catch(() => missed.push(fullName(camper)))
    }
    setProgress(`${count(campers.length - missed.length, "card")} sent.${missed.length ? ` Could not send to ${missed.join(", ")}.` : ""}`)
  }, { showsOwnError: true })
  const busy = print.isPending || email.isPending
  return (
    <Dialog title="Camper cards" onClose={onClose}>
      <Hint>Cards for the {count(total, "camper")} your filters match. Each one has a QR code for check-in and meals.</Hint>
      <Problem error={print.error ?? email.error} />
      {progress && <div role="status"><Notice tone="blue" icon={Mail}>{progress}</Notice></div>}
      <Button icon={Printer} busy={print.isPending} disabled={busy} onClick={() => print.mutate()}>Print cards (PDF)</Button>
      <Button kind="line" icon={Mail} busy={email.isPending} disabled={busy} onClick={() => email.mutate()}>Email cards to campers with an email</Button>
    </Dialog>
  )
}
