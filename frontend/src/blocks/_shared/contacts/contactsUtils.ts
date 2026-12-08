export type MapProvider = 'yandex' | '2gis' | 'none'
export type MapMode = 'coords' | 'address' | 'custom'

export type LinkKind = 'none' | 'external' | 'internal' | 'scroll' | 'phone' | 'email' | 'file' | 'custom'

export type LinkValue = {
  kind?: LinkKind
  href?: string
  target?: '_self' | '_blank'
}

export function normalizePhone(raw: string): string {
  const v = String(raw || '').trim()
  if (!v) return ''
  const cleaned = v.replace(/[^+\d]/g, '')
  if (!cleaned) return ''
  if (cleaned.startsWith('+')) return cleaned
  if (cleaned.length === 11 && cleaned.startsWith('8')) return '+7' + cleaned.slice(1)
  return '+' + cleaned
}

export function phoneHref(raw: string): string {
  const v = normalizePhone(raw)
  return v ? `tel:${v}` : ''
}

export function emailHref(raw: string): string {
  const v = String(raw || '').trim()
  if (!v) return ''
  return `mailto:${v}`
}

export function normalizeLink(link: unknown): { href?: string; target?: '_self' | '_blank' } {
  if (!link) return {}
  if (typeof link === 'string') {
    const raw = link.trim()
    if (!raw) return {}
    const target: '_self' | '_blank' = raw.startsWith('http') ? '_blank' : '_self'
    return { href: raw, target }
  }

  const v = link as LinkValue
  const hrefRaw = String(v?.href || '').trim()
  if (!hrefRaw || String(v?.kind || '') === 'none') return {}

  const kind = String(v?.kind || '')
  if (kind === 'phone') {
    const raw = hrefRaw.replace(/^tel:/i, '').replace(/\s+/g, '').trim()
    return raw ? { href: `tel:${raw}`, target: '_self' } : {}
  }
  if (kind === 'email') {
    const raw = hrefRaw.replace(/^mailto:/i, '').trim()
    return raw ? { href: `mailto:${raw}`, target: '_self' } : {}
  }
  if (kind === 'scroll') {
    const raw = hrefRaw.replace(/^#/, '').trim()
    return raw ? { href: `#${raw}`, target: '_self' } : {}
  }

  return { href: hrefRaw, target: v?.target }
}

export function buildYandexEmbed({
  lat,
  lng,
  zoom,
  address,
}: {
  lat?: number
  lng?: number
  zoom?: number
  address?: string
}): string {
  const z = typeof zoom === 'number' && isFinite(zoom) ? zoom : 16
  if (typeof lat === 'number' && typeof lng === 'number' && isFinite(lat) && isFinite(lng)) {
    const ll = `${lng},${lat}`
    return `https://yandex.ru/map-widget/v1/?ll=${encodeURIComponent(ll)}&z=${z}&pt=${encodeURIComponent(ll)},pm2rdm`
  }
  const q = String(address || '').trim()
  if (!q) return ''
  return `https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(q)}&z=${z}`
}

export function build2GisEmbed({
  lat,
  lng,
  zoom,
  address,
}: {
  lat?: number
  lng?: number
  zoom?: number
  address?: string
}): string {
  const z = typeof zoom === 'number' && isFinite(zoom) ? zoom : 16
  if (typeof lat === 'number' && typeof lng === 'number' && isFinite(lat) && isFinite(lng)) {
    const ll = `${lng},${lat}`
    return `https://2gis.ru/widget?type=map&ll=${encodeURIComponent(ll)}&z=${z}&marker=${encodeURIComponent(ll)}`
  }
  const q = String(address || '').trim()
  if (!q) return ''
  return `https://2gis.ru/search/${encodeURIComponent(q)}`
}

export function buildMapEmbedUrl({
  provider,
  mode,
  lat,
  lng,
  zoom,
  address,
  customUrl,
}: {
  provider: MapProvider
  mode: MapMode
  lat?: number
  lng?: number
  zoom?: number
  address?: string
  customUrl?: string
}): string {
  if (provider === 'none') return ''
  if (mode === 'custom') return String(customUrl || '').trim()
  if (provider === '2gis') return build2GisEmbed({ lat, lng, zoom, address })
  return buildYandexEmbed({ lat, lng, zoom, address })
}

export function buildMapOpenUrl({
  provider,
  lat,
  lng,
  zoom,
  address,
}: {
  provider: MapProvider
  lat?: number
  lng?: number
  zoom?: number
  address?: string
}): string {
  const z = typeof zoom === 'number' && isFinite(zoom) ? zoom : 16
  if (provider === '2gis') {
    if (typeof lat === 'number' && typeof lng === 'number' && isFinite(lat) && isFinite(lng)) {
      return `https://2gis.ru/?m=${encodeURIComponent(`${lng},${lat}`)}/${z}`
    }
    const q = String(address || '').trim()
    return q ? `https://2gis.ru/search/${encodeURIComponent(q)}` : ''
  }

  if (typeof lat === 'number' && typeof lng === 'number' && isFinite(lat) && isFinite(lng)) {
    const ll = `${lng},${lat}`
    return `https://yandex.ru/maps/?ll=${encodeURIComponent(ll)}&z=${z}&pt=${encodeURIComponent(ll)}`
  }
  const q = String(address || '').trim()
  return q ? `https://yandex.ru/maps/?text=${encodeURIComponent(q)}` : ''
}
