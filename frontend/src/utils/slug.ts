export type SlugifyOptions = {
  allowSlashes?: boolean
  maxLength?: number
}

const RU_MAP: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'i',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
}

function transliterateRu(input: string): string {
  const s = String(input || '')
  let out = ''
  for (const ch of s) {
    const lower = ch.toLowerCase()
    if (RU_MAP[lower] !== undefined) {
      const rep = RU_MAP[lower]
      out += rep
      continue
    }

    // Basic Ukrainian/Belarusian extras (best-effort)
    if (lower === 'і') {
      out += 'i'
      continue
    }
    if (lower === 'ї') {
      out += 'yi'
      continue
    }
    if (lower === 'є') {
      out += 'ye'
      continue
    }
    if (lower === 'ґ') {
      out += 'g'
      continue
    }

    out += ch
  }
  return out
}

export function sanitizeSlugPath(raw: string, opts: SlugifyOptions = {}): string {
  const allowSlashes = opts.allowSlashes !== false
  const maxLength = typeof opts.maxLength === 'number' ? opts.maxLength : 80

  let s = transliterateRu(String(raw || '')).trim().toLowerCase()

  // Common replacements
  s = s.replace(/&/g, ' and ')

  // Normalize separators
  s = s.replace(/\s+/g, '-')
  s = s.replace(/_+/g, '-')

  // Normalize backslashes (best-effort)
  if (allowSlashes) s = s.replace(/\\+/g, '/')

  // Strip dangerous path parts
  s = s.replace(/\.\.(\/|\\)/g, '')

  // Allowed chars
  const allowed = allowSlashes ? /[^a-z0-9/_-]+/g : /[^a-z0-9_-]+/g
  s = s.replace(allowed, '-')

  // Collapse repeats
  if (allowSlashes) {
    s = s.replace(/\/+/g, '/')
    // Remove hyphens around slashes that can appear from "a / b" -> "a-/-b"
    s = s.replace(/-+\/+-+/g, '/')
    s = s.replace(/-+\/+/g, '/')
    s = s.replace(/\/+-+/g, '/')
    s = s.replace(/\/+$/g, '')
    s = s.replace(/^\/+/, '')
  }
  s = s.replace(/-+/g, '-')
  s = s.replace(/^-+|-+$/g, '')

  // Final: ensure no leading/trailing slashes remain after hyphen trimming
  if (allowSlashes) {
    s = s.replace(/\/+/g, '/')
    s = s.replace(/\/+$/g, '')
    s = s.replace(/^\/+/, '')
  }

  // Avoid reserved index (we use "index" internally for home)
  if (!s) s = 'page'

  if (maxLength > 0 && s.length > maxLength) {
    s = s.slice(0, maxLength).replace(/-+$/g, '')
  }

  return s
}

export function slugFromTitle(title: string, opts: SlugifyOptions = {}): string {
  const s = sanitizeSlugPath(title, opts)
  return s || 'page'
}

export function ensureUniqueSlug(desired: string, existing: Iterable<string>, currentSlug?: string): string {
  const normalizedExisting = new Set(
    [...existing]
      .map((s) => String(s || '').trim().toLowerCase())
      .filter(Boolean)
  )

  const base = String(desired || '').trim().toLowerCase() || 'page'
  const current = String(currentSlug || '').trim().toLowerCase()

  if (current && base === current) return base
  if (!normalizedExisting.has(base)) return base

  let i = 2
  while (i < 10_000) {
    const candidate = `${base}-${i}`
    if (!normalizedExisting.has(candidate)) return candidate
    i += 1
  }

  return `${base}-${Date.now()}`
}
