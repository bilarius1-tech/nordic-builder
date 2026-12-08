import type { CSSProperties } from 'react'

export function getTextColorOverrides(data: any): {
  textStyle?: CSSProperties
  mutedStyle?: CSSProperties
} {
  if (!data?.useCustomTextColors) return {}

  const textColor = String(data?.textColor || '').trim()
  const mutedTextColor = String(data?.mutedTextColor || '').trim()

  return {
    textStyle: textColor ? { color: textColor } : undefined,
    mutedStyle: mutedTextColor ? { color: mutedTextColor } : undefined,
  }
}
