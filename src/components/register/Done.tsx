import { Banknote, Check } from "lucide-react"
import { money } from "@/lib/format"
import type { Receipt } from "@/lib/types"
import { ButtonLink } from "../ui/button"
import { Card, Hint, Notice } from "../ui/kit"

export function Done({ receipt, door }: { receipt: Receipt; door: string }) {
  const { campers, total_amount } = receipt
  const isWaiting = campers.every((camper) => camper.status === "pending")
  const who = campers.length === 1 ? campers[0].name : `${campers.length} people`
  return (
    <>
      <div className="flex flex-col items-center gap-3 rounded-card bg-ok p-6 text-center text-ok-ink">
        <Check size={56} aria-hidden />
        <h1 className="text-[26px] font-extrabold leading-tight">{isWaiting ? "We have your registration" : `${who} ${campers.length === 1 ? "is" : "are"} registered`}</h1>
        {campers.map((camper, at) => camper.camper_code && (
          <div key={at}>
            <div className="text-sm font-semibold">{campers.length === 1 ? "Camper code" : camper.name}</div>
            <div className="text-4xl font-extrabold tracking-widest">{camper.camper_code}</div>
          </div>
        ))}
      </div>
      {total_amount > 0 && <Notice tone="warn" icon={Banknote}>{money(total_amount)} to pay. The organisers will tell you how, or you can pay at camp.</Notice>}
      <Card title="What to do next">
        {isWaiting
          ? <Hint>The organisers will look at it. We will text you a camper code once they approve it.</Hint>
          : <Hint>Keep your code. It opens your registration, and we use it at check-in and meals. We have also sent it to you by text.</Hint>}
      </Card>
      {!isWaiting && <ButtonLink big to="/camper-verification">See my registration</ButtonLink>}
      <ButtonLink kind="line" big to={`/register/${door}/program`}>See the program</ButtonLink>
      <ButtonLink kind="line" big to={`/register/${door}`} reloadDocument>Register someone else</ButtonLink>
    </>
  )
}
