"use client"

import { createContext, useContext, useState, useCallback, type ReactNode } from "react"

interface PageTitleContextValue {
  titleOverride: ReactNode | null
  setTitleOverride: (node: ReactNode | null) => void
}

const PageTitleContext = createContext<PageTitleContextValue>({
  titleOverride: null,
  setTitleOverride: () => {},
})

export function usePageTitle() {
  return useContext(PageTitleContext)
}

/**
 * Provider that allows child components to override the page title.
 * Used by pages like chat (Badge in title) or dict (dynamic subtitle).
 */
export function PageTitleProvider({ children }: { children: ReactNode }) {
  const [titleOverride, setTitleOverride] = useState<ReactNode | null>(null)

  const setTitleOverrideStable = useCallback((node: ReactNode | null) => {
    setTitleOverride(node)
  }, [])

  return (
    <PageTitleContext.Provider value={{ titleOverride, setTitleOverride: setTitleOverrideStable }}>
      {children}
    </PageTitleContext.Provider>
  )
}
