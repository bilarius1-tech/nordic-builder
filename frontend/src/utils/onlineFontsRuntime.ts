type ApplyOnlineFontsRuntimeOpts = {
  globalDesign: any
  resolvedTokens: any
  customFonts: any[]
  bundledFontFamilies: Set<string>
  builtinFontFamilies: Set<string>
}

function extractFirstFontFamilyName(raw: unknown): string | null {
  const v = String(raw ?? '').trim()
  if (!v) return null
  if (v.startsWith('var(')) return null

  const first = v.split(',')[0]?.trim() ?? ''
  const unquoted = first.replace(/^['"]+|['"]+$/g, '').trim()
  return unquoted || null
}

function buildCss2Url(families: string[]): string {
  if (!__NB_ENABLE_GOOGLE_FONTS__) return ''
  const origin = String(__NB_GOOGLE_FONTS_CSS2_ORIGIN__ || '').trim()
  if (!origin) return ''
  const uniqueFonts = [...new Set((families || []).map((f) => String(f || '').trim()).filter(Boolean))]
  if (!uniqueFonts.length) return ''
  const fontQuery = uniqueFonts
    .map((f) => `${f.replace(/ /g, '+')}:wght@300;400;500;600;700;800`)
    .join('&family=')
  return `${origin}/css2?family=${fontQuery}&display=swap&subset=cyrillic,cyrillic-ext,latin`
}

function upsertLink(href: string) {
  if (typeof document === 'undefined') return
  if (!__NB_ENABLE_GOOGLE_FONTS__) return

  const id = 'nb-google-fonts'
  const existing = document.getElementById(id) as HTMLLinkElement | null
  const normalized = String(href || '').trim()

  if (!normalized) {
    if (existing) existing.remove()
    return
  }

  if (!existing) {
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = normalized
    document.head.appendChild(link)
    return
  }

  if (existing.getAttribute('href') !== normalized) {
    existing.setAttribute('href', normalized)
  }
}

export function applyOnlineFontsRuntime(opts: ApplyOnlineFontsRuntimeOpts) {
  const { globalDesign, resolvedTokens, customFonts, bundledFontFamilies, builtinFontFamilies } = opts

  const allowEnv = import.meta.env.VITE_ALLOW_GOOGLE_FONTS === '1'
  const allowProject = ((globalDesign as any)?.site?.allowGoogleFontsRuntime ?? false) === true
  const allow = allowEnv && allowProject

  if (!allow) {
    upsertLink('')
    return
  }

  const customFontNames = new Set((customFonts || []).map((f: any) => String(f?.name || '').trim()).filter(Boolean))
  const candidates = [
    extractFirstFontFamilyName((resolvedTokens as any)?.typography?.fontHeading),
    extractFirstFontFamilyName((resolvedTokens as any)?.typography?.fontBase),
  ].filter(Boolean) as string[]

  const curatedFamilies = [...new Set(candidates)].filter((family) => {
    const name = String(family || '').trim()
    if (!name) return false
    if (customFontNames.has(name)) return false
    if (bundledFontFamilies.has(name)) return false
    return builtinFontFamilies.has(name)
  })

  const url = buildCss2Url(curatedFamilies)
  upsertLink(url)
}
