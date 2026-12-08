import { useEffect, useMemo, useState } from 'react'
import { useEditorStore } from '@store/editorStore'
import { getBundledDirForFamily, getBundledWeightsForFamily } from '@/generated/fontManifest'

const ALWAYS_TEST_FAMILIES: string[] = [
  'PT Sans Narrow',
  'Play',
  'Fira Sans Condensed',
  'Great Vibes',
  'Unbounded',
  'Advent Pro',
  'Montserrat Alternates',
  'Montserrat',
  'Amatic SC',
  'Yanone Kaffeesatz',
  'Russo One',
  'Alumni Sans',
  'Philosopher',
  'Playfair Display SC',
  'Sofia Sans Condensed',
  'Poiret One',
  'Dela Gothic One',
  'Cuprum',
  'Science Gothic',
  'Fira Sans Extra Condensed',
  'Noto Serif Display',
  'Cormorant Infant',
  'Cormorant Unicase',
  'Oranienbaum',
]

type FontCheckResult = {
  family: string
  weight: number
  style: 'normal' | 'italic'
  ok: boolean
}

function normalizeFamily(raw: string): string {
  return String(raw ?? '').trim()
}

function cssFontString(family: string, weight: number, style: 'normal' | 'italic', sizePx: number) {
  const safeFamily = family.includes('"') ? family.replace(/"/g, '\\"') : family
  return `${style} ${weight} ${sizePx}px "${safeFamily}"`
}

async function checkFont(family: string, weight: number, style: 'normal' | 'italic'): Promise<boolean> {
  if (typeof document === 'undefined' || !document.fonts) return true

  const f = normalizeFamily(family)
  if (!f) return false

  // Try to load (non-blocking for most browsers; resolves when available or fails silently)
  try {
    await document.fonts.load(cssFontString(f, weight, style, 16), 'АБВ abc 123')
  } catch {
    // ignore
  }

  try {
    return document.fonts.check(cssFontString(f, weight, style, 16), 'АБВ abc 123')
  } catch {
    return false
  }
}

async function ensureBundledSelfHostedCssLoaded(family: string): Promise<void> {
  if (typeof document === 'undefined') return
  const dir = getBundledDirForFamily(family)
  if (!dir) return

  const id = `nb-self-hosted-font-${dir}`
  if (document.getElementById(id)) return

  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = `/assets/fonts/${encodeURIComponent(dir)}/__generated.css`

  const loaded = new Promise<void>((resolve) => {
    link.onload = () => resolve()
    link.onerror = () => resolve()
  })

  try {
    document.head.appendChild(link)
  } catch {
    return
  }

  // Avoid hanging forever on network/fs issues
  await Promise.race([loaded, new Promise<void>((resolve) => setTimeout(resolve, 5000))])
}

export default function TypographySmokePage() {
  const project = useEditorStore((s) => s.project)

  const tokensTypography = (project?.globalDesign as any)?.tokens?.typography || {}
  const legacyTypography = (project?.globalDesign as any)?.typography || {}

  const headingFamily = normalizeFamily(tokensTypography.fontHeading || legacyTypography.headingFont || 'Inter')
  const baseFamily = normalizeFamily(tokensTypography.fontBase || legacyTypography.subheadingFont || 'Inter')
  const headingWeight = Number(tokensTypography.weightHeading ?? legacyTypography.headingWeight ?? 700)
  const baseWeight = Number(tokensTypography.weightBase ?? legacyTypography.subheadingWeight ?? 400)

  const familiesToTest = useMemo(() => {
    const customFonts = Array.isArray((project?.globalDesign as any)?.fonts) ? (project?.globalDesign as any).fonts : []
    const customFamilies = customFonts.map((f: any) => normalizeFamily(f?.name)).filter(Boolean)
    const always = ALWAYS_TEST_FAMILIES.map(normalizeFamily).filter(Boolean)
    const uniq = new Set<string>([headingFamily, baseFamily, ...customFamilies, ...always])
    return Array.from(uniq)
  }, [project?.globalDesign, headingFamily, baseFamily])

  const [results, setResults] = useState<FontCheckResult[]>([])
  const [isChecking, setIsChecking] = useState(false)

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      setIsChecking(true)
      const out: FontCheckResult[] = []

      for (const family of familiesToTest) {
        await ensureBundledSelfHostedCssLoaded(family)
        const bundled = getBundledWeightsForFamily(family)
        const weights = bundled && bundled.length ? bundled : [300, 400, 500, 600, 700, 800, 900]

        const extra: number[] = []
        if (family === headingFamily) extra.push(headingWeight)
        if (family === baseFamily) extra.push(baseWeight)

        const uniq = Array.from(new Set<number>([...weights, ...extra])).sort((a, b) => a - b)

        for (const w of uniq) {
          const ok = await checkFont(family, w, 'normal')
          out.push({ family, weight: w, style: 'normal', ok })
        }
      }

      if (!cancelled) setResults(out)
      if (!cancelled) setIsChecking(false)
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [familiesToTest, headingWeight, baseWeight])

  const byFamily = useMemo(() => {
    const m = new Map<string, FontCheckResult[]>()
    for (const r of results) {
      const list = m.get(r.family) || []
      list.push(r)
      m.set(r.family, list)
    }
    for (const [k, v] of m) {
      v.sort((a, b) => a.weight - b.weight)
      m.set(k, v)
    }
    return m
  }, [results])

  return (
    <div className="min-h-screen bg-white text-night">
      <div className="px-10 py-8 border-b border-light-gray">
        <div className="text-sm text-slate">Typography smoke (service route)</div>
        <div className="text-lg font-semibold">Проверка шрифтов/весов</div>
        <div className="mt-2 text-xs text-slate">
          Heading: <span className="font-semibold">{headingFamily}</span> / {headingWeight} · Base:{' '}
          <span className="font-semibold">{baseFamily}</span> / {baseWeight}
        </div>
      </div>

      <div className="px-10 py-10 space-y-8">
        <div className="rounded-xl border border-light-gray bg-snow p-4">
          <div className="text-sm font-semibold text-night">Как читать результат</div>
          <div className="text-xs text-slate mt-1">
            Если вес для семейства не доступен в сборке/не загрузился, он будет помечен как “missing”. Это помогает поймать ситуацию,
            когда выбран 300, а реально есть только 400/700 — браузер может синтезировать или уйти на fallback.
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className={`text-xs ${isChecking ? 'text-slate' : 'text-emerald-700'}`}>{isChecking ? 'Проверяю…' : 'Готово'}</div>
        </div>

        {familiesToTest.map((family) => {
          const list = byFamily.get(family) || []
          const missing = list.filter((x) => !x.ok).map((x) => x.weight)
          return (
            <div key={family} className="rounded-2xl border border-light-gray p-5">
              <div className="flex items-baseline justify-between gap-6">
                <div>
                  <div className="text-sm font-semibold" style={{ fontFamily: `'${family}', sans-serif` }}>{family}</div>
                  <div className="text-xs text-slate mt-1">
                    missing: {missing.length ? missing.join(', ') : '—'}
                  </div>
                </div>
                <div className="text-xs text-slate">document.fonts.check/load</div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-light-gray bg-white p-4">
                  <div className="text-xs text-slate mb-2">Превью заголовка</div>
                  <div style={{ fontFamily: `'${family}', sans-serif`, fontWeight: headingWeight }} className="text-3xl leading-tight">
                    Съешь ещё этих мягких французских булок
                  </div>
                </div>
                <div className="rounded-xl border border-light-gray bg-white p-4">
                  <div className="text-xs text-slate mb-2">Превью текста</div>
                  <div style={{ fontFamily: `'${family}', sans-serif`, fontWeight: baseWeight }} className="text-base leading-relaxed">
                    Тест: Русский текст + English + 123. Это быстрый smoke, чтобы увидеть, что семейство реально применяется.
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {list.map((r) => (
                  <span
                    key={`${r.family}-${r.weight}`}
                    className={`text-[11px] px-2 py-1 rounded-full border ${r.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}
                  >
                    {r.weight}: {r.ok ? 'ok' : 'missing'}
                  </span>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
