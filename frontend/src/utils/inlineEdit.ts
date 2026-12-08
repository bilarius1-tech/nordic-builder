import type React from 'react'

export function cleanInlineText(raw: string, opts: { multiline?: boolean } = {}): string {
  const value = String(raw ?? '')
    .replace(/\u00A0/g, ' ') // nbsp
    .replace(/\s+$/g, '')

  if (opts.multiline) return value
  return value.replace(/\s+/g, ' ').trim()
}

export function stopNavInEditor(e: React.MouseEvent, enabled: boolean) {
  if (!enabled) return
  e.preventDefault()
  e.stopPropagation()
}
