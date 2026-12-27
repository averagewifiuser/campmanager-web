import type { CampJob, Permission } from "./types"

export interface JobInput {
  job: string
  camp_id: string
  permissions: Permission[]
  access_ends: string
}

export const blankJob: JobInput = { job: "gate", camp_id: "", permissions: [], access_ends: "" }

/** A job that ends with its camp keeps an empty date, so it still does if the camp moves. */
export function jobInput(job: CampJob, campEnds: string | undefined): JobInput {
  const access_ends = job.access_ends === campEnds ? "" : job.access_ends
  return { job: job.job, camp_id: job.camp_id, permissions: job.permissions, access_ends }
}

/** The pages of a named job are the server's to decide; only a custom job sends its own. */
export function jobDetails({ job, permissions, access_ends }: Omit<JobInput, "camp_id">) {
  return {
    job,
    ...(job === "custom" && { permissions }),
    ...(access_ends && { access_ends }),
  }
}
