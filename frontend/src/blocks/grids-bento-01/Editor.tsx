import type { BlockRenderProps } from '@/types'
import { BentoGridEditorBase } from '@/blocks/_shared/grids/BentoGridEditor'

export function GridsBento01Editor(props: BlockRenderProps) {
  return <BentoGridEditorBase {...props} forcedVariant="01" />
}
