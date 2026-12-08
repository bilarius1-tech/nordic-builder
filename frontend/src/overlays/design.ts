function escapeAttr(s: unknown) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function clamp01(v: number) {
  if (Number.isNaN(v)) return 1
  return Math.max(0, Math.min(1, v))
}

export function parseOpacity(v: unknown, fallback: number) {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''))
  return clamp01(Number.isFinite(n) ? n : fallback)
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const h = String(hex || '').trim()
  const m3 = h.match(/^#([0-9a-fA-F]{3})$/)
  if (m3) {
    const s = m3[1]
    const r = parseInt(s[0] + s[0], 16)
    const g = parseInt(s[1] + s[1], 16)
    const b = parseInt(s[2] + s[2], 16)
    return { r, g, b }
  }
  const m6 = h.match(/^#([0-9a-fA-F]{6})$/)
  if (m6) {
    const s = m6[1]
    const r = parseInt(s.slice(0, 2), 16)
    const g = parseInt(s.slice(2, 4), 16)
    const b = parseInt(s.slice(4, 6), 16)
    return { r, g, b }
  }
  return null
}

export function cssColorWithOpacity(
  color: unknown,
  opacity: unknown,
  fallbackColor: string,
  fallbackOpacity: number
) {
  const c = String(color ?? '').trim() || fallbackColor
  const o = parseOpacity(opacity, fallbackOpacity)
  const rgb = hexToRgb(c)
  if (rgb) return `rgba(${rgb.r},${rgb.g},${rgb.b},${o})`
  // If the user provided a non-hex CSS color (e.g. rgba(...)), keep it as-is.
  return c
}

export function buildCssVarsStyle(vars: Record<string, unknown>) {
  const parts: string[] = []
  for (const [k, v] of Object.entries(vars || {})) {
    const key = String(k || '').trim()
    if (!key.startsWith('--')) continue
    const val = String(v ?? '').trim()
    if (!val) continue
    parts.push(`${key}:${val}`)
  }
  if (!parts.length) return ''
  return ` style="${escapeAttr(parts.join(';') + ';')}"`
}
