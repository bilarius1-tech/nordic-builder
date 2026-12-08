import React, { useMemo } from 'react'

import type { BlockRenderProps } from '../types'
import type { NbNodeOrList } from './types'
import { NodeRendererTree } from './NodeRenderer'
import { useEditorStore } from '@/store/editorStore'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'

export type BlockToNodes = (props: BlockRenderProps) => NbNodeOrList

export function makeNodeBlockEditor(toNodes: BlockToNodes): React.ComponentType<BlockRenderProps> {
  function NodeBlockEditor(props: BlockRenderProps) {
    const resolveUrl = useAssetUrlResolver()

    const rawSectionBgImage = String((props.data as any)?.sectionBgImage || '')
    const rawSectionBgVideoPoster = String((props.data as any)?.sectionBgVideoPoster || '')

    const resolvedData = useMemo(() => {
      const d: any = props.data
      if (!d || typeof d !== 'object') return d

      const sectionBgImage = resolveUrl(rawSectionBgImage)
      const sectionBgVideoPoster = resolveUrl(rawSectionBgVideoPoster)

      if (sectionBgImage === rawSectionBgImage && sectionBgVideoPoster === rawSectionBgVideoPoster) return d

      return {
        ...d,
        sectionBgImage,
        sectionBgVideoPoster,
      }
    }, [props.data, resolveUrl, rawSectionBgImage, rawSectionBgVideoPoster])

    const resolvedProps = resolvedData === props.data ? props : ({ ...props, data: resolvedData } as BlockRenderProps)

    const nodes = toNodes(resolvedProps)

    const onUpdate = props.onUpdate

    const setOverrideElement = useEditorStore((s) => s.setOverrideElement)

    return (
      <NodeRendererTree
        nodes={nodes}
        props={resolvedProps}
        ctx={{
          mode: 'editor',
          viewMode: resolvedProps.viewMode,
          editable: resolvedProps.isSelected === true,
          onSelectOverrideElement: (key) => {
            if (!resolvedProps.blockId) return
            setOverrideElement(resolvedProps.blockId, key)
          },
          onUpdateData: (patch) => {
            if (!onUpdate) return
            onUpdate({ ...(resolvedProps.data ?? {}), ...(patch ?? {}) })
          },
        }}
      />
    )
  }

  NodeBlockEditor.displayName = 'NodeBlockEditor'

  return NodeBlockEditor
}
