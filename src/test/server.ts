/** A stand-in for the API: every request the app makes ends here instead of on the network. */
import axios, { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from "axios"

export interface Asked {
  method: string
  path: string
  params: Record<string, unknown>
  /** What was sent, without the `data` wrapper. */
  body: unknown
  token?: string
}

type Answer = unknown | ((asked: Asked) => unknown)

/** Answer with this to refuse a request. */
export class Refusal {
  constructor(public status: number, public message = "No", public code = "NO", public details: unknown = null) {}
}
/** An answer that is not wrapped in `data`, as lists with pages are. */
export class Whole {
  constructor(public body: object) {}
}
export const DROPPED = Symbol("the connection dropped")

export const pageOf = <T>(rows: T[], total = rows.length, page = 1, per_page = 25) => new Whole({ data: rows, pagination: { page, per_page, total } })

const answers = new Map<string, Answer>()

export const server = {
  asked: [] as Asked[],
  /** `on("GET /camps", [...])`. The last answer given for a route wins. */
  on(route: string, answer: Answer) {
    answers.set(route, answer)
  },
  reset() {
    answers.clear()
    server.asked = []
  },
  /** What was sent to a route, oldest first. */
  sent: (route: string) => server.asked.filter((one) => `${one.method} ${one.path}` === route).map((one) => one.body),
  /** The latest request to a route. */
  last: (route: string) => [...server.asked].reverse().find((one) => `${one.method} ${one.path}` === route),
  count: (route: string) => server.sent(route).length,
}

async function adapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const path = (config.url ?? "").replace(config.baseURL ?? "", "").replace(/^https?:\/\/[^/]+/, "")
  const sent = typeof config.data === "string" ? JSON.parse(config.data) : config.data
  const asked: Asked = {
    method: (config.method ?? "get").toUpperCase(), path, params: config.params ?? {},
    body: sent && "data" in sent ? sent.data : sent, token: config.headers.Authorization?.toString().replace("Bearer ", ""),
  }
  server.asked.push(asked)
  const route = `${asked.method} ${path}`
  if (!answers.has(route)) throw new Error(`The test has no answer for ${route}`)
  const answer = answers.get(route)
  const value = typeof answer === "function" ? await answer(asked) : answer
  if (value === DROPPED) throw new AxiosError("Network Error", "ERR_NETWORK", config)
  const isRefusal = value instanceof Refusal
  const response: AxiosResponse = {
    config, headers: new AxiosHeaders(), statusText: "", status: isRefusal ? value.status : 200,
    data: isRefusal ? { data: { code: value.code, message: value.message, details: value.details } } : value instanceof Whole ? value.body : { data: value },
  }
  if (isRefusal) throw new AxiosError("Refused", "ERR_BAD_REQUEST", config, null, response)
  return response
}

axios.defaults.adapter = adapter
