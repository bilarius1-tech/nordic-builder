export function resolveImageAlt(data: any, imageKey: string, fallback = ''): string {
  if (!data || !imageKey) return fallback

  const altKey = `${imageKey}Alt`
  const v = (data as any)?.[altKey]
  if (typeof v === 'string') {
    const trimmed = v.trim()
    if (trimmed) return trimmed
  }

  const legacy = (data as any)?.alt
  if (typeof legacy === 'string') {
    const trimmed = legacy.trim()
    if (trimmed) return trimmed
  }

  return fallback
}
