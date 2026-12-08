import { useEffect, useMemo, useState } from 'react'
import type { Block, ContentBindingState } from '@/types'
import { getInitialBindingState, resolveBlockRuntimeData } from './runtime'

export function useResolvedBlockData(block: Block | null | undefined): {
  data: Record<string, any>
  bindingState: ContentBindingState
  shouldHide: boolean
  isBinding: boolean
} {
  const isBinding = block?.contentMode === 'binding' && !!block?.binding
  const [data, setData] = useState<Record<string, any>>(block?.data || {})
  const [bindingState, setBindingState] = useState<ContentBindingState>(block ? getInitialBindingState(block) : { status: 'manual' })
  const [shouldHide, setShouldHide] = useState(false)

  useEffect(() => {
    if (!block) {
      setData({})
      setBindingState({ status: 'manual' })
      setShouldHide(false)
      return
    }

    if (!isBinding) {
      setData(block.data || {})
      setBindingState({ status: 'manual' })
      setShouldHide(false)
      return
    }

    let cancelled = false
    setData(block.data || {})
    setBindingState(getInitialBindingState(block))
    setShouldHide(false)

    void resolveBlockRuntimeData(block).then((result) => {
      if (cancelled) return
      setData(result.data || {})
      setBindingState(result.bindingState)
      setShouldHide(result.shouldHide)
    })

    return () => {
      cancelled = true
    }
  }, [block, isBinding])

  return useMemo(
    () => ({
      data,
      bindingState,
      shouldHide,
      isBinding,
    }),
    [bindingState, data, isBinding, shouldHide],
  )
}
