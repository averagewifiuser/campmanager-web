import type { CSSProperties, ReactNode } from "react"
import { usePageTitle } from "@/hooks/usePageTitle"
import { API_URL } from "@/lib/api"
import type { Brand } from "@/lib/types"

interface Props {
  title: string
  detail?: string
  organisation?: Brand
  children: ReactNode
}

/** Pages for campers, in their church's colour. Made for a phone first. */
export function PublicPage({ title, detail, organisation, children }: Props) {
  usePageTitle(title)
  return (
    <div className="min-h-dvh" style={organisation && ({ "--section": organisation.colour } as CSSProperties)}>
      <header className="bg-section py-[18px] text-white">
        <div className="mx-auto flex max-w-xl items-center gap-3 px-5">
          {organisation?.logo_url && <img src={API_URL + organisation.logo_url} alt={organisation.name} className="h-12 w-12 flex-none rounded-lg bg-white object-contain p-1" />}
          <div className="min-w-0">
            <div className="break-words text-xl font-extrabold">{title}</div>
            {detail && <div className="text-sm">{detail}</div>}
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-4 p-5">{children}</main>
    </div>
  )
}

export function PublicTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-[26px] font-extrabold leading-tight">{children}</h1>
}
