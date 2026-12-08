import type { CSSProperties } from 'react'

type SetCssVarOptions = {
  allowZero?: boolean
  unit?: string
}

export function setCssVar(
  vars: CSSProperties,
  name: string,
  value: unknown,
  options: SetCssVarOptions = {}
) {
  if (value === undefined || value === null) return

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return
    if (value === 0 && !options.allowZero) return
    const suffix = options.unit ? String(options.unit) : ''
    vars[name as keyof CSSProperties] = `${value}${suffix}` as any
    return
  }

  const str = String(value).trim()
  if (!str) return
  if (str === '0' && !options.allowZero) return

  vars[name as keyof CSSProperties] = str as any
}
