import { useParams } from "react-router-dom"
import { ProgramList } from "@/components/ProgramList"
import { PublicPage, PublicTitle } from "@/components/layout/PublicPage"
import { Card, Empty, Load } from "@/components/ui/kit"
import { usePublicGet } from "@/hooks/useData"
import type { Brand, Camp, ProgramSession } from "@/lib/types"

interface PublicProgram {
  camp: Pick<Camp, "name" | "location">
  organisation: Brand
  sessions: ProgramSession[]
}

export function PublicProgramPage() {
  const { door = "" } = useParams()
  const program = usePublicGet<PublicProgram>(`/register/${door}/program`)
  const { camp, organisation } = program.data ?? {}
  return (
    <PublicPage title={camp?.name ?? "Camp program"} detail={camp?.location} organisation={organisation}>
      <PublicTitle>Program</PublicTitle>
      <Load from={program}>
        {({ sessions }) => (sessions.length ? <ProgramList sessions={sessions} /> : <Card><Empty title="The program is not ready yet">Check again closer to the camp.</Empty></Card>)}
      </Load>
    </PublicPage>
  )
}
