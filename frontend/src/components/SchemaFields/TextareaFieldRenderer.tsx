import { useMemo } from 'react'
import { SchemaField } from '@/types'
import { stripRichTextToPlainText } from '@/utils/richText'

interface TextareaFieldRendererProps {
  field: SchemaField
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  uiVariant?: 'default' | 'compact'
}

export const TextareaFieldRenderer: React.FC<TextareaFieldRendererProps> = ({
  field,
  value,
  onChange,
  disabled = false,
  uiVariant: _uiVariant,
}) => {
  const rows = field.rows || 3
  const displayValue = useMemo(() => {
    const raw = String(value || '')
    if (!/[<>]/.test(raw)) return raw
    return stripRichTextToPlainText(raw)
  }, [value])

  return (
    <div>
      <label className="nb-sidebar-label">
        {field.label}
      </label>
      <textarea
        disabled={disabled}
        value={displayValue}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder}
        rows={rows}
        maxLength={field.maxLength}
        className="nb-sidebar-control resize-none"
      />
    </div>
  )
}
