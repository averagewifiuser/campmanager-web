import { createContext, useContext } from "react"
import type { MyOrganisation, Session, User } from "./types"

export interface Auth {
  user: User | null
  isLoading: boolean
  signIn: (session: Session) => void
  signOut: () => void
  /** Read the account again after camps, jobs or settings change. */
  reload: () => Promise<void>
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error("useAuth needs an AuthProvider above it")
  return auth
}

/** The signed-in person. Only for pages behind the sign-in. */
export function useUser(): User {
  const { user } = useAuth()
  if (!user) throw new Error("useUser needs someone signed in")
  return user
}

/** The organisation this person manages. Every manager page works on this one. */
export function managedOrganisation(user: User): MyOrganisation | undefined {
  return user.organisations.find((organisation) => organisation.is_manager)
}
