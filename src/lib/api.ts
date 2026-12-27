import axios, { type AxiosInstance, type InternalAxiosRequestConfig, isAxiosError } from "axios"

export const API_URL: string = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"

const ACCESS_KEY = "camp_manager_token"
const REFRESH_KEY = "camp_manager_refresh_token"

export const staffTokens = {
  access: () => localStorage.getItem(ACCESS_KEY),
  refresh: () => localStorage.getItem(REFRESH_KEY),
  save(access: string, refresh?: string) {
    localStorage.setItem(ACCESS_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

export interface Paged<T> {
  data: T[]
  pagination: { page: number; per_page: number; total: number }
}

/** Every body and answer is wrapped in `data`; these calls wrap and unwrap it. */
function verbs(http: AxiosInstance) {
  return {
    get: async <T>(path: string, params?: object) => (await http.get<{ data: T }>(path, { params })).data.data,
    page: async <T>(path: string, params?: object) => (await http.get<Paged<T>>(path, { params })).data,
    post: async <T>(path: string, data: object = {}) => (await http.post<{ data: T }>(path, { data })).data.data,
    put: async <T>(path: string, data: object) => (await http.put<{ data: T }>(path, { data })).data.data,
    patch: async <T>(path: string, data: object = {}) => (await http.patch<{ data: T }>(path, { data })).data.data,
    remove: async <T>(path: string, params?: object) => (await http.delete<{ data: T }>(path, { params })).data.data,
  }
}

// --- Staff ---------------------------------------------------------------------------

export const staffHttp = axios.create({ baseURL: API_URL })
export const api = verbs(staffHttp)

let onSignedOut = () => {}
export function whenSignedOut(callback: () => void) {
  onSignedOut = callback
}

staffHttp.interceptors.request.use((config) => {
  const token = staffTokens.access()
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`
  return config
})

let refreshing: Promise<string> | null = null

/** Several requests can fail at once when a token runs out; they share one refresh. */
function newAccessToken(): Promise<string> {
  refreshing ??= axios
    .post<{ data: { access_token: string } }>(`${API_URL}/auth/refresh`, {}, {
      headers: { Authorization: `Bearer ${staffTokens.refresh()}` },
    })
    .then((answer) => {
      staffTokens.save(answer.data.data.access_token)
      return answer.data.data.access_token
    })
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

type Retried = InternalAxiosRequestConfig & { retried?: boolean }

staffHttp.interceptors.response.use(undefined, async (error: unknown) => {
  const request = isAxiosError(error) ? (error.config as Retried | undefined) : undefined
  const expired = isAxiosError(error) && error.response?.status === 401
  if (!expired || !request || request.retried || !staffTokens.refresh()) throw error
  try {
    const token = await newAccessToken()
    request.retried = true
    request.headers.Authorization = `Bearer ${token}`
  } catch (refreshError) {
    // Only a refusal ends the session. A dropped connection must not sign anyone out.
    if (isAxiosError(refreshError) && refreshError.response) {
      staffTokens.clear()
      onSignedOut()
    }
    throw error
  }
  return staffHttp(request)
})

// --- Campers -------------------------------------------------------------------------

const CAMPER_KEY = "camper_session"

export interface CamperSession {
  id: string
  token: string
}

/** Kept for this browser tab only, because campers often borrow a phone. */
export const camperSession = {
  read(): CamperSession | null {
    return JSON.parse(sessionStorage.getItem(CAMPER_KEY) ?? "null")
  },
  save: (session: CamperSession) => sessionStorage.setItem(CAMPER_KEY, JSON.stringify(session)),
  clear: () => sessionStorage.removeItem(CAMPER_KEY),
}

const publicHttp = axios.create({ baseURL: API_URL })
publicHttp.interceptors.request.use((config) => {
  const session = camperSession.read()
  if (session) config.headers.Authorization = `Bearer ${session.token}`
  return config
})

/** For pages without a staff sign-in: registering, and a camper's own record. */
export const publicApi = verbs(publicHttp)

// --- Errors --------------------------------------------------------------------------

const NO_ANSWER = "We could not reach the server. Check your connection and try again."
const NO_REASON = "Something went wrong. Try again."

/** One sentence a person can act on. */
export function errorText(error: unknown): string {
  if (!isAxiosError(error)) return error instanceof Error ? error.message : NO_REASON
  if (!error.response) return NO_ANSWER
  const answer = error.response.data?.data
  return fieldProblem(answer?.details) ?? answer?.message ?? NO_REASON
}

export function errorCode(error: unknown): string | undefined {
  return isAxiosError(error) ? error.response?.data?.data?.code : undefined
}

export function errorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined
}

/** Validation details are nested by field: find the first message and name its field. */
function fieldProblem(details: unknown, field = ""): string | undefined {
  if (Array.isArray(details) && typeof details[0] === "string") {
    const label = field.replace(/_/g, " ")
    return label ? `${label[0].toUpperCase()}${label.slice(1)}: ${details[0]}` : details[0]
  }
  if (details === null || typeof details !== "object") return undefined
  for (const [name, inner] of Object.entries(details)) {
    const problem = fieldProblem(inner, /^(\d+|json|data|query|_schema)$/.test(name) ? field : name)
    if (problem) return problem
  }
  return undefined
}
