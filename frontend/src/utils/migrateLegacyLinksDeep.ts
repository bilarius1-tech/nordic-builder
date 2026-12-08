import { coerceLinkValue, type LinkValue } from '@/utils/linkContract'

function isPlainObject(v: any): v is Record<string, any> {
  return !!v && typeof v === 'object' && !Array.isArray(v) && (v.constructor === Object || v.constructor == null)
}

function isLegacyHrefTargetObject(v: any): v is { href: string; target?: '_self' | '_blank' } {
  if (!isPlainObject(v)) return false
  if (typeof v.kind === 'string') return false
  if (typeof v.href !== 'string') return false
  if (v.target !== undefined && v.target !== '_self' && v.target !== '_blank') return false

  // Safety: only treat small objects with href/target as legacy link values.
  const keys = Object.keys(v)
  return keys.length > 0 && keys.every((k) => k === 'href' || k === 'target')
}

function migrateAny(value: any): any {
  if (Array.isArray(value)) {
    let changed = false
    const next = value.map((item) => {
      const migrated = migrateAny(item)
      if (migrated !== item) changed = true
      return migrated
    })
    return changed ? next : value
  }

  if (isLegacyHrefTargetObject(value)) {
    const base: LinkValue = coerceLinkValue(value.href)
    return ({
      kind: base.kind,
      href: base.href,
      target: value.target ?? base.target,
    } as LinkValue)
  }

  if (isPlainObject(value)) {
    let changed = false
    const out: Record<string, any> = {}
    for (const [k, v] of Object.entries(value)) {
      const migrated = migrateAny(v)
      out[k] = migrated
      if (migrated !== v) changed = true
    }
    return changed ? out : value
  }

  return value
}

export function migrateLegacyLinksDeep<T>(input: T): T {
  return migrateAny(input) as T
}
