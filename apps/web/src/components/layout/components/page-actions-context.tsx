"use client"

import { createContext, useContext, useState, useCallback, type ReactNode } from "react"

interface PageActionsContextValue {
  actions: ReactNode
  setActions: (node: ReactNode) => void
}

const PageActionsContext = createContext<PageActionsContextValue>({
  actions: null,
  setActions: () => {},
})

export function usePageActions() {
  return useContext(PageActionsContext)
}

/**
 * Wrapper that provides the page actions context.
 * Place inside SectionPageLayout.Content so child components can register actions.
 */
export function PageActionsProvider({ children }: { children: ReactNode }) {
  const [actions, setActions] = useState<ReactNode>(null)

  const setActionsStable = useCallback((node: ReactNode) => {
    setActions(node)
  }, [])

  return (
    <PageActionsContext.Provider value={{ actions, setActions: setActionsStable }}>
      {children}
    </PageActionsContext.Provider>
  )
}
