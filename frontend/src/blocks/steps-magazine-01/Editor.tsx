import type { BlockRenderProps } from '@/types'
import { StepsMagazineEditorBase } from '@/blocks/_shared/steps/StepsMagazineEditor'

export function StepsMagazine01Editor(props: BlockRenderProps) {
  return <StepsMagazineEditorBase {...props} forcedVariant="01" />
}
