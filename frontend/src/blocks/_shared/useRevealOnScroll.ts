import { useEffect, useRef, useState } from 'react'

type Options = {
  enabled?: boolean
  once?: boolean
  rootMargin?: string
  threshold?: number
}

export function useRevealOnScroll(options: Options = {}) {
  const {
    enabled = true,
    once = true,
    rootMargin = '0px 0px -10% 0px',
    threshold = 0.12,
  } = options

  const ref = useRef<HTMLElement | null>(null)
  // В SSR/статическом рендере нет IntersectionObserver/useEffect.
  // Если оставить isVisible=false, в HTML останутся классы opacity-0 и контент будет скрыт.
  const isServer = typeof window === 'undefined'
  const isStaticExport = !isServer && !!(window as any).__NB_STATIC_EXPORT__
  const [isVisible, setIsVisible] = useState(!enabled || isServer || isStaticExport)

  useEffect(() => {
    if (!enabled) {
      setIsVisible(true)
      return
    }

    const el = ref.current
    if (!el) return

    // Already visible (e.g. from previous mount)
    if (isVisible && once) return

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        if (entry.isIntersecting || entry.intersectionRatio >= threshold) {
          setIsVisible(true)
          if (once) io.disconnect()
        } else if (!once) {
          setIsVisible(false)
        }
      },
      { root: null, rootMargin, threshold }
    )

    io.observe(el)

    return () => {
      io.disconnect()
    }
  }, [enabled, once, rootMargin, threshold, isVisible])

  return { ref, isVisible }
}
