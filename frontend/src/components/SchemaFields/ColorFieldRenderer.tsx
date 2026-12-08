 
import { SchemaField } from '@/types'

interface ColorFieldRendererProps {
  field: SchemaField
  value?: string
  onChange: (value: string) => void
  disabled?: boolean
  uiVariant?: 'default' | 'compact'
}

export const ColorFieldRenderer: React.FC<ColorFieldRendererProps> = ({
  field,
  value,
  onChange,
  disabled = false,
  uiVariant = 'default',
}) => {
  const raw = (value ?? (field.default as any) ?? '') as string
  const textValue = String(raw)
  const colorValue = /^#[0-9a-fA-F]{6}$/.test(textValue.trim()) ? textValue : '#000000'

  const labelNode = <label className="nb-sidebar-label mb-0">{field.label}</label>
  const controlsNode = (
    <div className="flex items-center gap-2 min-w-0">
      <input
        type="color"
        disabled={disabled}
        value={colorValue}
        onChange={(e) => onChange(e.target.value)}
        className="nb-sidebar-color"
      />
      <input
        type="text"
        disabled={disabled}
        value={textValue}
        onChange={(e) => onChange(e.target.value)}
        placeholder="#000000"
        className="nb-sidebar-control min-w-0"
      />
    </div>
  )

  if (uiVariant === 'compact') {
    return (
      <div className="min-w-0">
        {labelNode}
        <div className="mt-1">{controlsNode}</div>
        {field.description && <p className="nb-sidebar-help">{field.description}</p>}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[7.5rem_1fr] items-center gap-x-3 gap-y-1">
      {labelNode}
      {controlsNode}
      {field.description && <p className="nb-sidebar-help col-start-2">{field.description}</p>}
    </div>
  )
}
