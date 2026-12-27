import { Check, Clock } from "lucide-react"
import { useState } from "react"
import { Page } from "@/components/layout/Page"
import { AddSomeone } from "@/components/team/AddSomeone"
import { MemberDialog } from "@/components/team/MemberDialog"
import { Button } from "@/components/ui/button"
import { Badge, Card, Choices, Hint, Load, Person } from "@/components/ui/kit"
import { type Column, Table } from "@/components/ui/table"
import { useGet } from "@/hooks/useData"
import { JOBS } from "@/lib/access"
import { managedOrganisation, useUser } from "@/lib/auth"
import { day } from "@/lib/format"
import type { TeamMember } from "@/lib/types"

type View = "all" | "managers" | "volunteers" | "invited"

const VIEWS: Record<View, (member: TeamMember) => boolean> = {
  all: () => true,
  managers: (member) => member.is_manager,
  volunteers: (member) => !member.is_manager,
  invited: (member) => member.is_invited,
}

export function TeamPage() {
  const base = `/organisations/${managedOrganisation(useUser())!.id}/team`
  const team = useGet<TeamMember[]>(base)
  const [view, setView] = useState<View>("all")
  const [open, setOpen] = useState<string>()
  const chosen = team.data?.find((member) => member.id === open)
  const columns: Column<TeamMember>[] = [
    { head: "Person", cell: (member) => <Person name={member.full_name} detail={member.phone ?? member.email} tone="blue" /> },
    { head: "Job", isPlain: true, cell: (member) => <Jobs member={member} /> },
    { head: "Status", isPlain: true, cell: (member) => (member.is_invited ? <Badge tone="warn" icon={Clock}>Invited</Badge> : <Badge tone="ok" icon={Check}>Active</Badge>) },
    { cell: (member) => <Button kind="line" aria-label={`Manage ${member.full_name}`} onClick={() => setOpen(member.id)}>Manage</Button> },
  ]
  return (
    <Page title="Team">
      <AddSomeone base={base} />
      <Card title="Everyone">
        <Choices label="Show" options={[["all", "All"], ["managers", "Managers"], ["volunteers", "Volunteers"], ["invited", "Invited"]]} value={view} onChange={setView} />
        <Load from={team}>{(members) => <Table label="Team" rows={members.filter(VIEWS[view])} columns={columns} empty="Nobody here yet" />}</Load>
      </Card>
      <Card title="What each job can open">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Object.entries(JOBS).map(([key, job]) => <div key={key} className="flex flex-col items-start gap-1.5"><Badge tone={job.tone}>{job.label}</Badge><Hint>{job.opens}</Hint></div>)}
        </div>
      </Card>
      {chosen && <MemberDialog key={chosen.id} base={base} member={chosen} onClose={() => setOpen(undefined)} />}
    </Page>
  )
}

function Jobs({ member }: { member: TeamMember }) {
  if (member.is_manager) return <span className="flex flex-wrap items-center gap-2"><Badge tone="blue">Manager</Badge><Hint>All camps</Hint></span>
  if (member.jobs.length === 0) return <Hint>No job yet</Hint>
  return (
    <div className="flex flex-col items-end gap-1.5 md:items-start">
      {member.jobs.map((job) => (
        <span key={job.camp_id} className="flex flex-wrap items-center justify-end gap-2 md:justify-start">
          <Badge tone={JOBS[job.job]?.tone ?? "grey"}>{JOBS[job.job]?.label ?? job.job}</Badge>
          <Hint>{job.camp_name}, {job.has_ended ? "ended" : "until"} {day(job.access_ends)}</Hint>
        </span>
      ))}
    </div>
  )
}
