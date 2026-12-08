import { useState, useRef, useEffect } from 'react'
import NbIcon from '@components/UI/NbIcon'

interface NumberInputProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  className?: string
  placeholder?: string
}

export default function NumberInput({ 
  value, 
  onChange, 
  min, 
  max, 
  step = 1,
  className = '',
  placeholder 
}: NumberInputProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [startX, setStartX] = useState(0)
  const [startValue, setStartValue] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isDragging) {
      const handleMouseMove = (e: MouseEvent) => {
        const delta = e.clientX - startX
        const change = Math.round(delta / 2) * step // Каждые 2px = 1 шаг
        let newValue = startValue + change

        if (min !== undefined) newValue = Math.max(min, newValue)
        if (max !== undefined) newValue = Math.min(max, newValue)

        onChange(newValue)
      }

      const handleMouseUp = () => {
        setIsDragging(false)
        document.body.style.cursor = 'default'
      }

      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)

      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, startX, startValue, step, min, max, onChange])

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === inputRef.current) return // Клик на input для редактирования
    
    setIsDragging(true)
    setStartX(e.clientX)
    setStartValue(value)
    document.body.style.cursor = 'ew-resize'
    e.preventDefault()
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = parseInt(e.target.value) || 0
    onChange(newValue)
  }

  return (
    <div
      className={`relative flex items-center ${className}`}
      onMouseDown={handleMouseDown}
    >
      <input
        ref={inputRef}
        type="number"
        value={value}
        onChange={handleInputChange}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        className="nb-sidebar-control w-full text-sm text-right pr-2 cursor-text"
        onClick={(e) => e.stopPropagation()}
      />
      <div className="absolute left-2 text-slate text-xs pointer-events-none select-none">
        <NbIcon icon="fa-arrows-alt-h" className="w-4 h-4 opacity-50" />
      </div>
    </div>
  )
}
