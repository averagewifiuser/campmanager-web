import { ArrowDown, ArrowUp, Eye, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { SectionTabs } from "@/components/layout/CampLayout"
import { Page } from "@/components/layout/Page"
import { Button, IconButton } from "@/components/ui/button"
import { buttonClass } from "@/components/ui/button-class"
import { Confirm, FormDialog } from "@/components/ui/dialog"
import { Area, Field, Select, Tick } from "@/components/ui/fields"
import { Badge, Card, Columns, Empty, Hint, Load } from "@/components/ui/kit"
import { useGet, useSave } from "@/hooks/useData"
import { api } from "@/lib/api"
import { useCamp } from "@/lib/camp"
import type { Question, QuestionType } from "@/lib/types"

const TYPES: [QuestionType, string][] = [["text", "Short text"], ["number", "Number"], ["date", "Date"], ["dropdown", "Choose one"], ["checkbox", "Tick any"]]
const hasOptions = (type: QuestionType) => type === "dropdown" || type === "checkbox"

const describe = (question: Question) =>
  [TYPES.find(([type]) => type === question.field_type)![1], question.options?.join(", ")].filter(Boolean).join(": ")

export function QuestionsPage() {
  const camp = useCamp()
  const questions = useGet<Question[]>(`${camp.api}/custom-fields`)
  const [editing, setEditing] = useState<Question | "new">()
  const sorted = [...(questions.data ?? [])].sort((one, two) => one.order - two.order)
  const move = useSave((order: Question[]) => Promise.all(order.map((one, at) => (one.order === at ? null : api.put(`/camps/custom-fields/${one.id}`, { order: at })))))
  const swap = (at: number, to: number) => {
    const next = [...sorted]
    ;[next[at], next[to]] = [next[to], next[at]]
    move.mutate(next)
  }
  return (
    <Page title="Setup" actions={<Button icon={Plus} onClick={() => setEditing("new")}>Add question</Button>}>
      <SectionTabs section="setup" />
      <Columns
        main={
          <Card title="Extra questions on the form">
            <Load from={questions}>
              {() => (sorted.length === 0
                ? <Empty title="No extra questions">Ask for things like T-shirt size or allergies.</Empty>
                : sorted.map((question, at) => (
                  <div key={question.id} className="flex flex-col gap-3 border-t border-hair pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0"><b className="break-words">{question.field_name}</b><Hint>{describe(question)}</Hint></div>
                    <div className="flex flex-none items-center gap-2">
                      <Badge tone={question.is_required ? "warn" : "grey"}>{question.is_required ? "Required" : "Optional"}</Badge>
                      <IconButton label={`Move ${question.field_name} up`} icon={ArrowUp} disabled={at === 0 || move.isPending} onClick={() => swap(at, at - 1)} />
                      <IconButton label={`Move ${question.field_name} down`} icon={ArrowDown} disabled={at === sorted.length - 1 || move.isPending} onClick={() => swap(at, at + 1)} />
                      <Button kind="line" aria-label={`Edit ${question.field_name}`} onClick={() => setEditing(question)}>Edit</Button>
                    </div>
                  </div>
                )))}
            </Load>
          </Card>
        }
        side={
          <Card title="Always asked">
            <Hint>Name, age, sex, phone, church, category and an emergency contact.</Hint>
            <a className={buttonClass("line")} href={`/register/${camp.id}`} target="_blank" rel="noreferrer"><Eye size={18} aria-hidden />See the form</a>
          </Card>
        }
      />
      {editing && <QuestionForm question={editing === "new" ? undefined : editing} order={sorted.length} onClose={() => setEditing(undefined)} />}
    </Page>
  )
}

interface QuestionInput {
  field_name: string
  field_type: QuestionType
  is_required: boolean
  options: string
}

const linesOf = (text: string) => [...new Set(text.split("\n").map((line) => line.trim()).filter(Boolean))]

function QuestionForm({ question, order, onClose }: { question?: Question; order: number; onClose: () => void }) {
  const camp = useCamp()
  const [isDeleting, setDeleting] = useState(false)
  const { register, handleSubmit, watch, formState: { errors } } = useForm<QuestionInput>({
    defaultValues: question ? { ...question, options: question.options?.join("\n") ?? "" } : { field_type: "text", is_required: false, options: "" },
  })
  const save = useSave(({ field_name, field_type, is_required, options }: QuestionInput) => {
    const details = { field_name, field_type, is_required, options: hasOptions(field_type) ? linesOf(options) : null }
    return question ? api.put(`/camps/custom-fields/${question.id}`, details) : api.post(`${camp.api}/custom-fields`, { ...details, order })
  }, { done: question ? "Question saved" : "Question added", onDone: onClose, showsOwnError: true })
  const remove = useSave(() => api.remove(`/camps/custom-fields/${question!.id}`), { done: "Question deleted", onDone: onClose, showsOwnError: true })
  if (isDeleting) return <Confirm title="Delete this question?" action="Delete question" save={{ ...remove, mutate: () => remove.mutate() }} onClose={() => setDeleting(false)}>Answers people already gave to "{question!.field_name}" will no longer show.</Confirm>
  return (
    <FormDialog
      title={question ? "Edit question" : "Add a question"} action={question ? "Save question" : "Add question"} save={save} onClose={onClose} onSubmit={handleSubmit((input) => save.mutate(input))}
      extra={question && <Button kind="danger" icon={Trash2} onClick={() => setDeleting(true)}>Delete</Button>}
    >
      <Field label="Question" placeholder="T-shirt size" error={errors.field_name} {...register("field_name", { required: "Fill this in", minLength: { value: 2, message: "At least 2 letters" } })} />
      <Select label="Kind of answer" options={TYPES} {...register("field_type")} />
      {hasOptions(watch("field_type")) && <Area label="Choices, one on each line" rows={5} error={errors.options} {...register("options", { validate: (text) => linesOf(text).length > 0 || "Add at least one choice" })} />}
      <Tick label="People must answer this" {...register("is_required")} />
    </FormDialog>
  )
}
