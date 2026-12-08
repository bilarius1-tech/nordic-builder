export function normalizeElementsOnly(rawOverrides: unknown): Record<string, Record<string, any>> {
  const raw = rawOverrides && typeof rawOverrides === 'object' ? (rawOverrides as any) : {}
  const elements = raw?.elements
  return elements && typeof elements === 'object' ? (elements as Record<string, Record<string, any>>) : {}
}
