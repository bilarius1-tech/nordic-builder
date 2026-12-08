export const ASSET_REF_PREFIX = 'nb-asset://'

export type AssetKind = 'image' | 'file'

export function isAssetRef(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(ASSET_REF_PREFIX)
}

export function assetRef(assetId: string): string {
  return `${ASSET_REF_PREFIX}${assetId}`
}

export function parseAssetRef(ref: string): string | null {
  if (!isAssetRef(ref)) return null
  const id = ref.slice(ASSET_REF_PREFIX.length).trim()
  return id || null
}

export function guessExt({ mime, name }: { mime?: string; name?: string }): string {
  const n = String(name || '').toLowerCase()
  const m = String(mime || '').toLowerCase()

  const fromName = n.includes('.') ? n.split('.').pop() : ''
  if (fromName && /^[a-z0-9]{1,8}$/.test(fromName)) return fromName

  if (m === 'image/jpeg') return 'jpg'
  if (m === 'image/png') return 'png'
  if (m === 'image/webp') return 'webp'
  if (m === 'image/gif') return 'gif'
  if (m === 'image/svg+xml') return 'svg'

  if (m === 'application/pdf') return 'pdf'
  if (m === 'application/zip') return 'zip'
  if (m === 'application/x-zip-compressed') return 'zip'
  if (m === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'docx'
  if (m === 'application/msword') return 'doc'
  if (m === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') return 'xlsx'
  if (m === 'application/vnd.ms-excel') return 'xls'
  if (m === 'application/vnd.openxmlformats-officedocument.presentationml.presentation') return 'pptx'
  if (m === 'application/vnd.ms-powerpoint') return 'ppt'

  return 'bin'
}
