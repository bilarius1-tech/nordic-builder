import { useEffect, useRef, useState } from 'react'
import { SchemaField } from '@/types'

interface NumberFieldRendererProps {
  field: SchemaField
  value: number
  onChange: (value: number | '') => void
  disabled?: boolean
  uiVariant?: 'default' | 'compact'
}

export const NumberFieldRenderer: React.FC<NumberFieldRendererProps> = ({
  field,
  value,
  onChange,
  disabled = false,
  uiVariant = 'default',
}) => {
  const [error, setError] = useState<string | null>(null)

  const dragRef = useRef<{
    pointerId: number
    startX: number
    startValue: number
    active: boolean
  } | null>(null)

  useEffect(() => {
    return () => {
      try {
        if (document.body.style.cursor === 'ew-resize') document.body.style.cursor = ''
      } catch {
        // ignore
      }
    }
  }, [])

  const handleChange = (raw: string) => {
    const next = raw === '' ? '' : Number(raw)
    if (field.validation) {
      const validationError = field.validation(next)
      setError(validationError)
    }
    onChange(Number.isNaN(next) ? '' : next)
  }

  const clampToFieldRange = (n: number) => {
    let out = n
    if (typeof field.min === 'number') out = Math.max(field.min, out)
    if (typeof field.max === 'number') out = Math.min(field.max, out)
    return out
  }

  const commitNumber = (n: number) => {
    const next = clampToFieldRange(n)
    if (field.validation) {
      const validationError = field.validation(next)
      setError(validationError)
    }
    onChange(next)
  }

  const labelNode = (
    <label
      className={`nb-sidebar-label mb-0 select-none ${disabled ? '' : 'cursor-ew-resize'}`}
      title={disabled ? undefined : 'Потяните влево/вправо, чтобы изменить значение'}
      onPointerDown={(e) => {
        if (disabled) return
        if (e.button !== 0) return

        const step = typeof field.step === 'number' && Number.isFinite(field.step) ? field.step : 1
        const startValue = typeof value === 'number' && Number.isFinite(value) ? value : 0

        dragRef.current = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startValue,
          active: false,
        }

        try {
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        } catch {
          // ignore
        }

        const onMove = (ev: PointerEvent) => {
          const st = dragRef.current
          if (!st) return
          if (ev.pointerId !== st.pointerId) return

          const deltaX = ev.clientX - st.startX
          const threshold = 3
          const pxPerStep = 2
          if (!st.active) {
            if (Math.abs(deltaX) < threshold) return
            st.active = true
            try {
              document.body.style.cursor = 'ew-resize'
            } catch {
              /* ignore */
            }
          }

          const steps = Math.round(deltaX / pxPerStep)
          commitNumber(st.startValue + steps * step)
        }

        const cleanup = () => {
          dragRef.current = null
          try {
            document.body.style.cursor = ''
          } catch {
            /* ignore */
          }
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', cleanup)
          window.removeEventListener('pointercancel', cleanup)
        }

        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', cleanup)
        window.addEventListener('pointercancel', cleanup)

        // Prevent text selection during scrub.
        e.preventDefault()
      }}
    >
      {field.label}
      {field.required && <span className="text-red-500 ml-1">*</span>}
    </label>
  )

  const inputNode = (
    <div className={uiVariant === 'compact' ? 'relative' : 'flex items-center gap-2'}>
      <input
        type="number"
        value={value ?? ''}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={field.placeholder}
        disabled={disabled}
        min={typeof field.min === 'number' ? field.min : undefined}
        max={typeof field.max === 'number' ? field.max : undefined}
        step={typeof field.step === 'number' ? field.step : undefined}
        className={`nb-sidebar-control ${field.unit && uiVariant === 'compact' ? 'pr-9' : ''} ${error ? 'border-red-300' : ''}`}
      />
      {field.unit && uiVariant === 'compact' ? (
        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate">
          {field.unit}
        </span>
      ) : field.unit ? (
        <span className="text-[10px] text-slate">{field.unit}</span>
      ) : null}
    </div>
  )

  if (uiVariant === 'compact') {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,5.75rem)] items-center gap-x-2 gap-y-1 min-w-0">
        {labelNode}
        {inputNode}
        {error && <p className="col-start-2 mt-0.5 text-[10px] text-red-500">{error}</p>}
        {field.description && <p className="nb-sidebar-help col-start-2">{field.description}</p>}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[7.5rem_1fr] items-center gap-x-3 gap-y-1">
      {labelNode}
      {inputNode}
      {error && <p className="col-start-2 mt-0.5 text-xs text-red-500">{error}</p>}
      {field.description && <p className="nb-sidebar-help col-start-2">{field.description}</p>}
    </div>
  )
}
