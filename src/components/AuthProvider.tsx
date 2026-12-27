import { useQueryClient } from "@tanstack/react-query"
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react"
import { api, staffTokens, whenSignedOut } from "@/lib/api"
import { AuthContext } from "@/lib/auth"
import type { Session, User } from "@/lib/types"

export function AuthProvider({ children }: { children: ReactNode }) {
  const queries = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setLoading] = useState(() => staffTokens.access() !== null)

  const forget = useCallback(() => {
    staffTokens.clear()
    // The next person on this device must not see what the last one had open
    queries.clear()
    setUser(null)
  }, [queries])

  const reload = useCallback(async () => setUser(await api.get<User>("/auth/me")), [])

  useEffect(() => {
    whenSignedOut(forget)
    if (staffTokens.access()) reload().catch(() => undefined).finally(() => setLoading(false))
  }, [forget, reload])

  const auth = useMemo(() => ({
    user,
    isLoading,
    reload,
    signOut: forget,
    signIn(session: Session) {
      staffTokens.save(session.access_token, session.refresh_token)
      setUser(session.user)
    },
  }), [user, isLoading, reload, forget])

  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
}
