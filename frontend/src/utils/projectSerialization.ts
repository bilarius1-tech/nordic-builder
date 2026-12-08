import type { Project } from '@/types'

const RESERVED_PREFIXES = ['__nb', '__NB_']

function isPlainObject(v: any): v is Record<string, any> {
  if (!v || typeof v !== 'object') return false
  const proto = Object.getPrototypeOf(v)
  return proto === Object.prototype || proto === null
}

function isReservedKey(key: string): boolean {
  const k = String(key || '')
  return RESERVED_PREFIXES.some((p) => k.startsWith(p))
}

function stripReservedDeep(value: any): any {
  if (Array.isArray(value)) return value.map(stripReservedDeep)
  if (!isPlainObject(value)) return value

  const out: Record<string, any> = {}
  for (const [k, v] of Object.entries(value)) {
    if (isReservedKey(k)) continue
    if (k === 'resolvedData') continue
    out[k] = stripReservedDeep(v)
  }
  return out
}

/**
 * Готовит проект к сохранению в .nordic / localStorage / nordic-template.json.
 *
 * Политика:
 * - проект сериализуется как JSON
 * - ключи, начинающиеся с __nb / __NB_ — вычисляемые и не должны сохраняться
 */
export function sanitizeProjectForSerialization(project: Project): Project {
  // JSON-clone убирает функции/классы/undefined и гарантирует сериализуемость.
  const cloned = JSON.parse(JSON.stringify(project || null)) as Project
  return stripReservedDeep(cloned)
}
