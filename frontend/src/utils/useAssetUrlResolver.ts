import { useAssetStore } from '@store/assetStore'
import { isAssetRef, parseAssetRef } from '@utils/assetRef'

/**
 * React hook: resolves `nb-asset://<id>` into an objectURL from IndexedDB.
 * For non-asset URLs returns the original string.
 */
export function useAssetUrlResolver() {
  const assetUrls = useAssetStore((s) => s.assetUrls)
  const resolve = useAssetStore((s) => s.resolve)

  const normalizeLegacyPublicUrl = (input: string): string => {
    const raw = String(input || '')
    if (!raw) return ''

    const [pathPart, suffix = ''] = raw.split(/(?=[?#])/, 2)
    if (/^\/fotos\//i.test(pathPart)) {
      return `/${pathPart.replace(/^\/fotos\//i, '')}${suffix}`
    }

    return raw
  }

  return (maybeUrl?: string) => {
    const v = String(maybeUrl || '')
    if (!v) return ''
    if (!isAssetRef(v)) return normalizeLegacyPublicUrl(v)

    const id = parseAssetRef(v)
    if (!id) return ''

    return assetUrls[id] || resolve(v) || ''
  }
}
