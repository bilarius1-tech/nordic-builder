import { SchemaBasedSettings } from '@/components/SchemaBasedSettings'
import { buildContentBindingFromPanelData, getContentBindingPanelData, makeContentBindingPanelSchema } from '@/content-binding/panelSchema'
import type { Block, BlockContentBindingDefinition } from '@/types'

type ContentBindingPanelProps = {
  block: Block
  bindingDef?: BlockContentBindingDefinition
  updateBlock: (blockId: string, updates: any) => void
}

export default function ContentBindingPanel({
  block,
  bindingDef,
  updateBlock,
}: ContentBindingPanelProps) {
  if (!bindingDef?.supported) return null

  const panelData = getContentBindingPanelData(block, bindingDef)
  const panelSchema = makeContentBindingPanelSchema(bindingDef)
  const bindingPreset = String(bindingDef.mappingPreset || block.binding?.mapping?.preset || '').trim()

  return (
    <div className="rounded-xl border border-light-gray bg-light-gray/20 p-3">
      <div className="mb-3">
        <div className="text-[11px] font-semibold text-slate tracking-wide">LIVE-КОНТЕНТ</div>
        <div className="mt-1 text-xs text-slate">
          Блок может работать либо в ручном режиме, либо live-подключаться к данным InstantCMS.
        </div>
        {bindingPreset ? (
          <div className="mt-2 text-[11px] text-slate">
            Binding preset: <span className="font-semibold text-night">{bindingPreset}</span>
          </div>
        ) : null}
      </div>

      <SchemaBasedSettings
        schema={panelSchema}
        data={panelData as any}
        onChange={(nextPanelData) => {
          const next = buildContentBindingFromPanelData(nextPanelData as any, bindingDef)
          updateBlock(block.id, { block: next })
        }}
        title="Источник данных"
        panelTab="content"
        includeRelatedFromOtherTabInSameGroup={false}
        persistKey={`binding:${block.id}`}
      />
    </div>
  )
}
