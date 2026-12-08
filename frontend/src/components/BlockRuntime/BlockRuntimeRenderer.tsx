import { NodeRendererTree } from '@/nodes/NodeRenderer'
import type { Block, BlockRenderProps } from '@/types'
import { useResolvedBlockData } from '@/content-binding/useResolvedBlockData'

type BlockRuntimeRendererProps = {
  block: Block
  blockDef: any
  renderProps: BlockRenderProps & Record<string, any>
  hideWhenEmpty?: boolean
}

export default function BlockRuntimeRenderer({
  block,
  blockDef,
  renderProps,
  hideWhenEmpty = false,
}: BlockRuntimeRendererProps) {
  const { data, bindingState, shouldHide, isBinding } = useResolvedBlockData(block)
  const hasNodes = typeof blockDef?.toNodes === 'function'
  const EditorComponent = blockDef?.Editor || blockDef?.EditorComponent

  if (!EditorComponent && !hasNodes) {
    return null
  }

  if (hideWhenEmpty && shouldHide) {
    return null
  }

  const effectiveProps: BlockRenderProps & Record<string, any> = isBinding
    ? {
        ...renderProps,
        block,
        data,
        resolvedData: data,
        bindingState,
        onUpdate: undefined,
        isSelected: false,
      }
    : {
        ...renderProps,
        block,
        data,
        resolvedData: data,
        bindingState,
      }

  if (hasNodes) {
    return (
      <NodeRendererTree
        nodes={blockDef.toNodes(effectiveProps)}
        props={effectiveProps}
        ctx={{
          mode: 'editor',
          viewMode: effectiveProps?.viewMode,
          editable: effectiveProps?.isSelected === true,
        }}
      />
    )
  }

  return <EditorComponent {...effectiveProps} />
}
