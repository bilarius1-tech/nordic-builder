 
import { SchemaField } from '@/types'

interface BooleanFieldRendererProps {
  field: SchemaField
  value: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
  uiVariant?: 'default' | 'compact'
}

export const BooleanFieldRenderer: React.FC<BooleanFieldRendererProps> = ({
  field,
  value,
  onChange,
  disabled = false,
  uiVariant: _uiVariant,
}) => {
  const isChecked = value !== undefined ? value : field.default || false

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex-1">
        <label className="nb-sidebar-label mb-0">{field.label}</label>
        {field.description && (
          <p className="nb-sidebar-help">{field.description}</p>
        )}
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => (disabled ? null : onChange(!isChecked))}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          isChecked ? 'bg-pine' : 'bg-gray-300'
        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            isChecked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  )
}
