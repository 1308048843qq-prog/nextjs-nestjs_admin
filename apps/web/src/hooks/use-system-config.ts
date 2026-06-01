import { useEffect } from 'react'
import {
  useSystemConfigStore,
} from '@/stores/system-config-store'
import { applyFaviconToDom } from '@/lib/dom-utils'

function preloadImage(
  src: string,
  onLoad: () => void,
  onError: () => void,
): () => void {
  const img = new Image()
  img.onload = onLoad
  img.onerror = onError
  img.src = src

  return () => {
    img.onload = null
    img.onerror = null
  }
}

/**
 * System config hook: reads from Zustand store + handles logo preloading.
 *
 * Data is written to the store exclusively by usePublicConfig()
 * (which fetches /api/sys/config/public). This hook is a pure consumer.
 *
 * @example
 * const { systemName, logo, loading, logoLoaded } = useSystemConfig()
 */
export function useSystemConfig() {
  const {
    config,
    loading,
    loadedLogoUrl,
    setLoadedLogoUrl,
  } = useSystemConfigStore()

  useEffect(() => {
    const { logo } = config

    if (!logo || logo === loadedLogoUrl) return

    return preloadImage(
      logo,
      () => {
        setLoadedLogoUrl(logo)
        applyFaviconToDom(logo)
      },
      () => {
        setLoadedLogoUrl(logo)
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only re-run when logo URL changes
  }, [config.logo, loadedLogoUrl, setLoadedLogoUrl])

  useEffect(() => {
    if (config.systemName && typeof document !== 'undefined') {
      document.title = config.systemName
    }
  }, [config.systemName])

  return {
    ...config,
    loading,
    logoLoaded: config.logo === loadedLogoUrl && !!loadedLogoUrl,
  }
}
