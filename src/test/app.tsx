import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ReactNode } from "react"
import { MemoryRouter, useLocation } from "react-router-dom"
import { AuthProvider } from "@/components/AuthProvider"
import { Toaster } from "@/components/ui/toaster"
import { staffTokens } from "@/lib/api"
import type { User } from "@/lib/types"
import { AppRoutes } from "@/routes"
import { server } from "./server"

let address = ""
/** Where the app is now, such as "/camps/c1/people?q=ama". */
export const at = () => address
function Watch() {
  const { pathname, search } = useLocation()
  address = pathname + search
  return null
}

export function show(ui: ReactNode, path = "/") {
  const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const view = render(
    <QueryClientProvider client={queries}>
      <MemoryRouter initialEntries={[path]}><AuthProvider>{ui}<Watch /></AuthProvider></MemoryRouter>
      <Toaster />
    </QueryClientProvider>,
  )
  return { ...view, user: userEvent.setup({ delay: null }) }
}

/** The whole app at an address, signed in as someone or not at all. */
export function open(path: string, who?: User) {
  if (who) {
    staffTokens.save("access", "refresh")
    server.on("GET /auth/me", who)
  }
  return show(<AppRoutes />, path)
}
