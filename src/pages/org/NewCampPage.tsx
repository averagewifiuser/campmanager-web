import { Check } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router-dom"
import { Page } from "@/components/layout/Page"
import { CampFields } from "@/components/setup/CampFields"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/fields"
import { Card, Columns, Hint, Problem } from "@/components/ui/kit"
import { useGet, useSave } from "@/hooks/useData"
import { campPath } from "@/lib/access"
import { api } from "@/lib/api"
import { managedOrganisation, useAuth, useUser } from "@/lib/auth"
import { type CampInput, campDetails } from "@/lib/camp-form"
import type { Camp } from "@/lib/types"

export function NewCampPage() {
  const go = useNavigate()
  const { reload } = useAuth()
  const organisation = managedOrganisation(useUser())
  const camps = useGet<Camp[]>("/camps")
  const [copyFrom, setCopyFrom] = useState("")
  const form = useForm<CampInput>()
  const save = useSave((input: CampInput) => api.post<Camp>("/camps", { ...campDetails(input), organisation_id: organisation?.id, copy_from_camp_id: copyFrom || null }), {
    done: (camp) => `${camp.name} is ready to set up`,
    // The new camp's pages need it in the account first
    onDone: (camp) => void reload().then(() => go(campPath(camp.id, copyFrom ? "setup" : "setup/categories"))),
    showsOwnError: true,
  })
  return (
    <Page title="New camp" back={{ to: "/camps", label: "Camps" }}>
      <form noValidate onSubmit={form.handleSubmit((input) => save.mutate(input))}>
        <Columns
          main={<CampFields form={form} />}
          side={<>
            <Card title="Save time">
              <Hint>Copy categories, questions and rooms from an earlier camp. Campers and payments are never copied.</Hint>
              <Select label="Copy setup from" blank="Do not copy" options={(camps.data ?? []).map((camp) => [camp.id, camp.name])} value={copyFrom} onChange={(event) => setCopyFrom(event.target.value)} />
            </Card>
            <Card title="What happens next">
              <Hint>You will set categories and questions, then share the registration form.</Hint>
              <Problem error={save.error} />
              <Button type="submit" icon={Check} busy={save.isPending}>Create camp</Button>
            </Card>
          </>}
        />
      </form>
    </Page>
  )
}
