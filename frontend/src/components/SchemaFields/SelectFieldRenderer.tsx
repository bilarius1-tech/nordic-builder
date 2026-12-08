import { useEffect, useState } from 'react'
import { SchemaField } from '@/types'

interface SelectFieldRendererProps {
  fieldKey?: string
  field: SchemaField
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  uiVariant?: 'default' | 'compact'
  rootData?: any
}

export const SelectFieldRenderer: React.FC<SelectFieldRendererProps> = ({
  fieldKey,
  field,
  value,
  onChange,
  disabled = false,
  uiVariant = 'default',
  rootData,
}) => {
  const [options, setOptions] = useState<Array<{ label: string; value: any }>>(
    Array.isArray(field.options) ? field.options : []
  )
  const [loading, setLoading] = useState<boolean>(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (field.options === 'dynamic' && field.loadOptions) {
        try {
          setLoading(true)
          const opts = await field.loadOptions({ rootData, fieldKey })
          if (!cancelled) setOptions(opts)
        } finally {
          if (!cancelled) setLoading(false)
        }
      }
    }
    load()
    return () => { cancelled = true }
  }, [field.options, field.loadOptions, rootData, fieldKey])

  const hasOptions = options.length > 0

  const optionValues = new Set(options.map((o) => String(o.value)))
  const normalizedValue = String(value ?? '')
  const effectiveValue = optionValues.has(normalizedValue)
    ? normalizedValue
    : String(field.default ?? '')

  const labelNode = <label className="nb-sidebar-label mb-0">{field.label}</label>
  const selectNode = (
    <select
      value={effectiveValue}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled || loading}
      className="nb-sidebar-control"
    >
      {!hasOptions && (
        <option value="" disabled>
          {loading ? 'Загрузка…' : 'Нет доступных вариантов'}
        </option>
      )}
      {options.map((option) => (
        <option key={String(option.value)} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )

  if (uiVariant === 'compact') {
    return (
      <div className="min-w-0">
        {labelNode}
        <div className="mt-1">{selectNode}</div>
        {field.description && <p className="nb-sidebar-help">{field.description}</p>}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[7.5rem_1fr] items-center gap-x-3 gap-y-1">
      {labelNode}
      {selectNode}
      {field.description && <p className="nb-sidebar-help col-start-2">{field.description}</p>}
    </div>
  )
}
