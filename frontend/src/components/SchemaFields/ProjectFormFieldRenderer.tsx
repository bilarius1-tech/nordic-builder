import React, { useMemo } from 'react'
import type { SchemaField } from '@/types'
import { useEditorStore } from '@store/editorStore'

interface ProjectFormFieldRendererProps {
  field: SchemaField
  value?: string
  onChange: (value: string) => void
  disabled?: boolean
}

export const ProjectFormFieldRenderer: React.FC<ProjectFormFieldRendererProps> = ({
  field,
  value,
  onChange,
  disabled = false,
}) => {
  const forms = useEditorStore((s) => ((s.project as any)?.settings?.forms as any[]) || [])

  const options = useMemo(() => {
    const list = Array.isArray(forms) ? forms : []
    return list
      .map((f) => {
        const id = String(f?.id || '').trim()
        if (!id) return null
        const title = String(f?.title || '').trim()
        const formKey = String(f?.formKey || '').trim()
        const label = title ? `${title}${formKey ? ` (${formKey})` : ''}` : id
        return { value: id, label }
      })
      .filter(Boolean) as Array<{ value: string; label: string }>
  }, [forms])

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-slate">{field.label}</label>
      <select
        className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine disabled:opacity-50"
        value={String(value || '')}
        onChange={(e) => onChange(String(e.target.value || ''))}
        disabled={disabled}
      >
        <option value="">— не выбрано —</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {field.description ? <div className="text-xs text-slate">{field.description}</div> : null}
      {!options.length ? (
        <div className="text-xs text-slate">Нет форм в проекте. Создайте форму через кнопку «Формы» в шапке.</div>
      ) : null}
    </div>
  )
}
