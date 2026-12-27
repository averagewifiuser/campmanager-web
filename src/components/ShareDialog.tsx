import { Copy } from "lucide-react"
import { useGet } from "@/hooks/useData"
import { signUpAddress } from "@/lib/addresses"
import { useCamp } from "@/lib/camp"
import { copyText } from "@/lib/files"
import type { RegistrationLink } from "@/lib/types"
import { Button } from "./ui/button"
import { Dialog } from "./ui/dialog"
import { Load, Row } from "./ui/kit"

/** Every address people can register with. */
export function ShareDialog({ onClose }: { onClose: () => void }) {
  const camp = useCamp()
  const links = useGet<RegistrationLink[]>(`${camp.api}/registration-links`)
  return (
    <Dialog title="Share registration" onClose={onClose}>
      <Address name="General form" detail="Every category" door={camp.id} />
      <Load from={links}>
        {(rows) => rows.filter((link) => link.is_active).map((link) => (
          <Address key={link.id} name={link.name} detail={`Used ${link.usage_count} times`} door={link.link_token} />
        ))}
      </Load>
    </Dialog>
  )
}

function Address({ name, detail, door }: { name: string; detail: string; door: string }) {
  return (
    <Row end={<Button kind="line" icon={Copy} aria-label={`Copy ${name}`} onClick={() => void copyText(signUpAddress(door))}>Copy</Button>}>
      <div className="font-semibold">{name}</div>
      <div className="text-[13px] text-sub">{detail}</div>
    </Row>
  )
}
