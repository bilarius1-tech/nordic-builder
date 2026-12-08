import { useMemo, useState } from 'react'
import { SchemaField } from '@/types'
import { stripRichTextToPlainText } from '@/utils/richText'

interface TextFieldRendererProps {
  field: SchemaField
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  uiVariant?: 'default' | 'compact'
}

export const TextFieldRenderer: React.FC<TextFieldRendererProps> = ({
  field,
  value,
  onChange,
  disabled = false,
  uiVariant = 'default',
}) => {
  const [error, setError] = useState<string | null>(null)
  const displayValue = useMemo(() => {
    const raw = String(value || '')
    if (!/[<>]/.test(raw)) return raw
    return stripRichTextToPlainText(raw)
  }, [value])

  const handleChange = (newValue: string) => {
    // Validation
    if (field.validation) {
      const validationError = field.validation(newValue)
      setError(validationError)
    }
    onChange(newValue)
  }

  const labelNode = (
    <label className="nb-sidebar-label mb-0">
      {field.label}
      {field.required && <span className="text-red-500 ml-1">*</span>}
    </label>
  )

  const inputNode = (
    <input
      type="text"
      value={displayValue}
      onChange={(e) => handleChange(e.target.value)}
      placeholder={field.placeholder}
      disabled={disabled}
      list={field.suggestions ? `suggestions-${field.label}` : undefined}
      className={`nb-sidebar-control ${error ? 'border-red-300' : ''}`}
    />
  )

  const datalistNode = field.suggestions ? (
    <datalist id={`suggestions-${field.label}`}>
      {field.suggestions.map((suggestion, i) => (
        <option key={i} value={suggestion} />
      ))}
    </datalist>
  ) : null

  if (uiVariant === 'compact') {
    return (
      <div className="min-w-0">
        {labelNode}
        <div className="mt-1">{inputNode}</div>
        {datalistNode}
        {error && <p className="mt-0.5 text-[10px] text-red-500">{error}</p>}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[7.5rem_1fr] items-center gap-x-3 gap-y-1">
      {labelNode}
      {inputNode}
      {datalistNode}
      {error && <p className="col-start-2 mt-0.5 text-xs text-red-500">{error}</p>}
    </div>
  )
}
