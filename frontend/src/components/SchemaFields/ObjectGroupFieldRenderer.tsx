import React, { useMemo, useState } from 'react'
import { BlockSchema, SchemaField } from '@/types'

interface ObjectGroupFieldRendererProps {
  fieldKey: string
  field: SchemaField
  value: any
  rootData: any
  onChange: (value: any) => void
  disabled?: boolean
  uiVariant?: 'default' | 'compact'
  renderField: (args: {
    fieldKey: string
    field: SchemaField
    value: any
    onChange: (value: any) => void
    disabled?: boolean
    rootData: any
  }) => React.ReactNode
}

function isSchema(schema: any): schema is BlockSchema {
  return !!schema && typeof schema === 'object'
}

export const ObjectGroupFieldRenderer: React.FC<ObjectGroupFieldRendererProps> = ({
  fieldKey,
  field,
  value,
  rootData,
  onChange,
  disabled = false,
  uiVariant = 'default',
  renderField,
}) => {
  const [open, setOpen] = useState(true)

  const schema = field.fields
  const obj = useMemo(() => (value && typeof value === 'object' ? value : {}), [value])

  const defaultsObj = useMemo(() => {
    if (!isSchema(schema)) return {}
    const out: Record<string, any> = {}
    for (const [childKey, childField] of Object.entries(schema)) {
      if (childField && typeof childField === 'object' && 'default' in (childField as any)) {
        out[childKey] = (childField as any).default
      }
    }
    return out
  }, [schema])

  const effectiveObj = useMemo(() => {
    return { ...defaultsObj, ...(obj && typeof obj === 'object' ? obj : {}) }
  }, [defaultsObj, obj])

  const ctx = useMemo(() => {
    const root = rootData && typeof rootData === 'object' ? rootData : {}
    const local = effectiveObj && typeof effectiveObj === 'object' ? effectiveObj : {}
    return { ...root, ...local }
  }, [rootData, effectiveObj])

  if (!isSchema(schema)) {
    return (
      <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-[13px] text-yellow-800">
        <strong>{field.label}</strong> (тип: {field.type}) — не задано поле <code>fields</code>
      </div>
    )
  }

  const entries = Object.entries(schema)

  const compact = uiVariant === 'compact'
  const wrapperClass = compact ? 'overflow-hidden' : 'border border-light-gray rounded-xl overflow-hidden'
  const headerClass = compact
    ? 'w-full flex items-center justify-between px-0 py-2 bg-transparent hover:bg-light-gray/40 transition'
    : 'w-full flex items-center justify-between px-3 py-2 bg-light-gray/30 hover:bg-light-gray/50 transition'
  const bodyClass = compact ? 'pt-2 pb-0 bg-white' : 'p-3 bg-white'

  return (
    <div className={wrapperClass}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={headerClass}
      >
        <div className="text-[13px] font-medium text-night">{field.label}</div>
        <div className="text-xs text-gray-500">{open ? 'Свернуть' : 'Развернуть'}</div>
      </button>

      {open && (
        <div className={bodyClass}>
          {field.description && <div className="mb-3 text-xs text-gray-500">{field.description}</div>}

          <div className="space-y-1">
            {entries.map(([childKey, childField]) => {
              if (childField.showIf && !childField.showIf(ctx)) return null
              const childDisabled = disabled || (childField.disabledIf ? childField.disabledIf(ctx) : false)

              return (
                <React.Fragment key={`${fieldKey}.${childKey}`}>
                  {renderField({
                    fieldKey: `${fieldKey}.${childKey}`,
                    field: childField,
                    value: (effectiveObj as any)?.[childKey],
                    onChange: (next) => onChange({ ...defaultsObj, ...obj, [childKey]: next }),
                    disabled: childDisabled,
                    rootData: ctx,
                  })}
                </React.Fragment>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
