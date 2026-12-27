import { createContext, useContext } from "react"

/** Lets a page header open the menu on phones. */
export const MenuContext = createContext<() => void>(() => {})

export const useMenu = () => useContext(MenuContext)
