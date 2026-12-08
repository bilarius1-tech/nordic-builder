export function clamp(n: number, min: number, max: number) {
  if (!Number.isFinite(n)) return min
  return Math.max(min, Math.min(max, n))
}

export function clamp01(n: number) {
  return clamp(n, 0, 1)
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const raw = String(hex || '').trim().replace(/^#/, '')
  if (!raw) return null
  const h = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null
  const n = parseInt(h, 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

/**
 * Converts hex color to rgba() string.
 * If color already looks like CSS rgb()/rgba()/hsl()/hsla(), returns it as-is.
 */
export function toRgba(color: string, alpha: number, fallback = 'rgba(0,0,0,0.55)') {
  const c = String(color || '').trim()
  if (!c) return fallback

  if (c === 'transparent') return 'transparent'
  if (/^(?:rgb|hsl)a?\(/i.test(c)) return c

  const rgb = hexToRgb(c)
  if (!rgb) return fallback

  const a = clamp01(Number(alpha))
  return `rgba(${rgb.r},${rgb.g},${rgb.b},${a})`
}
