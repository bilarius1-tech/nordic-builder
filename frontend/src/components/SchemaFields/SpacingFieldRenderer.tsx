import React, { useMemo } from 'react'
import { SchemaField } from '@/types'

type SpacingValue = {
  top: number
  right: number
  bottom: number
  left: number
  unit?: 'px' | 'rem'
}

interface SpacingFieldRendererProps {
  field: SchemaField
  value?: Partial<SpacingValue>
  onChange: (value: SpacingValue) => void
  disabled?: boolean
  uiVariant?: 'default' | 'compact'
}

function toNumber(value: unknown, fallback: number) {
  const n = typeof value === 'number' ? value : parseInt(String(value ?? ''), 10)
  return Number.isFinite(n) ? n : fallback
}

export const SpacingFieldRenderer: React.FC<SpacingFieldRendererProps> = ({
  field,
  value,
  onChange,
  disabled = false,
  uiVariant: _uiVariant,
}) => {
  const v = useMemo<SpacingValue>(() => {
    const base = (value ?? {}) as any
    return {
      top: toNumber(base.top, 0),
      right: toNumber(base.right, 0),
      bottom: toNumber(base.bottom, 0),
      left: toNumber(base.left, 0),
      unit: (base.unit === 'rem' ? 'rem' : 'px') as 'px' | 'rem',
    }
  }, [value])

  const set = (patch: Partial<SpacingValue>) => onChange({ ...v, ...patch })

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <label className="block text-[12px] font-medium text-slate mb-1">
            {field.label}
            {field.required && <span className="text-red-500 ml-1">*</span>}
          </label>
          {field.description && <p className="text-xs text-gray-500">{field.description}</p>}
        </div>

        <select
          disabled={disabled}
          value={v.unit || 'px'}
          onChange={(e) => set({ unit: e.target.value as 'px' | 'rem' })}
          className={`px-3 py-2 border border-light-gray rounded-lg bg-white text-[13px] focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine/40 ${
            disabled ? 'bg-gray-100 cursor-not-allowed text-gray-500' : ''
          }`}
        >
          <option value="px">px</option>
          <option value="rem">rem</option>
        </select>
      </div>

      <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2">
        <input
          disabled={disabled}
          type="number"
          value={v.top}
          onChange={(e) => set({ top: toNumber(e.target.value, 0) })}
          className={`w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-[13px] focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine/40 ${
            disabled ? 'bg-gray-100 cursor-not-allowed text-gray-500' : ''
          }`}
          placeholder="top"
        />
        <input
          disabled={disabled}
          type="number"
          value={v.right}
          onChange={(e) => set({ right: toNumber(e.target.value, 0) })}
          className={`w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-[13px] focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine/40 ${
            disabled ? 'bg-gray-100 cursor-not-allowed text-gray-500' : ''
          }`}
          placeholder="right"
        />
        <input
          disabled={disabled}
          type="number"
          value={v.bottom}
          onChange={(e) => set({ bottom: toNumber(e.target.value, 0) })}
          className={`w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-[13px] focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine/40 ${
            disabled ? 'bg-gray-100 cursor-not-allowed text-gray-500' : ''
          }`}
          placeholder="bottom"
        />
        <input
          disabled={disabled}
          type="number"
          value={v.left}
          onChange={(e) => set({ left: toNumber(e.target.value, 0) })}
          className={`w-full px-3 py-2 border border-light-gray rounded-lg bg-white text-[13px] focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine/40 ${
            disabled ? 'bg-gray-100 cursor-not-allowed text-gray-500' : ''
          }`}
          placeholder="left"
        />
      </div>

      <div className="mt-2 text-xs text-gray-500">Порядок: top / right / bottom / left</div>
    </div>
  )
}
