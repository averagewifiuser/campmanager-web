import type { ReactNode } from "react"
import { sentence, time, weekday } from "@/lib/format"
import { byDay } from "@/lib/program"
import type { ProgramSession, SessionKind } from "@/lib/types"
import { Badge, Card, Row } from "./ui/kit"
import type { Tone } from "./ui/tones"

const KIND_TONES: Record<SessionKind, Tone> = {
  service: "purple", teaching: "blue", workshop: "teal", activity: "ok", meal: "orange", free_time: "grey",
}

export function ProgramList({ sessions, action }: { sessions: ProgramSession[]; action?: (session: ProgramSession) => ReactNode }) {
  return byDay(sessions).map(([day, items]) => (
    <Card key={day} title={weekday(day)}>
      {items.map((session) => (
        <Row key={session.id} end={action?.(session)}>
          <div className="flex flex-col gap-1 sm:flex-row sm:gap-4">
            <span className="flex-none whitespace-nowrap font-extrabold tabular-nums sm:w-32">{time(session.starts_at)} to {time(session.ends_at)}</span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><b>{session.title}</b><Badge tone={KIND_TONES[session.kind]}>{sentence(session.kind)}</Badge></div>
              <div className="text-sm text-sub">{[session.venue, session.audience && `For ${session.audience}`].filter(Boolean).join(". ")}</div>
              {session.notes && <p className="mt-1 whitespace-pre-line text-sm">{session.notes}</p>}
            </div>
          </div>
        </Row>
      ))}
    </Card>
  ))
}
