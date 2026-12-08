interface ColorInputProps {
  value: string
  onChange: (value: string) => void
  showOpacity?: boolean
  opacity?: number
  onOpacityChange?: (opacity: number) => void
  className?: string
}

function normalizeHexColor(value: string): string {
  const trimmed = (value || '').trim()
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : '#000000'
}

export default function ColorInput({ 
  value, 
  onChange, 
  showOpacity = false,
  opacity = 100,
  onOpacityChange,
  className = ''
}: ColorInputProps) {
  const colorValue = normalizeHexColor(value)
  return (
    <div className={`flex gap-2 ${className}`}>
      <input
        type="color"
        value={colorValue}
        onChange={(e) => onChange(e.target.value)}
        className="nb-sidebar-color w-12 h-10 hover:border-pine/50"
        style={{ padding: '2px' }}
      />
      <input
        type="text"
        value={value.toUpperCase()}
        onChange={(e) => onChange(e.target.value)}
        className="nb-sidebar-control flex-1 text-sm uppercase font-mono"
        placeholder="#FFFFFF"
        maxLength={7}
      />
      {showOpacity && onOpacityChange && (
        <>
          <input
            type="number"
            value={opacity}
            onChange={(e) => onOpacityChange(parseInt(e.target.value) || 0)}
            min="0"
            max="100"
            className="nb-sidebar-control w-16 px-2 text-sm text-right"
          />
          <div className="px-3 py-2 bg-light-gray/50 rounded-lg text-sm text-slate flex items-center font-medium">
            %
          </div>
        </>
      )}
    </div>
  )
}
