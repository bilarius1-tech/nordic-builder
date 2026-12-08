import { useEffect, useMemo, useRef, useState } from 'react'
import NbIcon, { LUCIDE_ICON_NAMES, normalizeIconRef } from '@components/UI/NbIcon'
import { addAssetFromFile, listAssets } from '@utils/assetDb'
import { assetRef, isAssetRef, parseAssetRef } from '@utils/assetRef'
import { useAssetStore } from '@store/assetStore'

interface IconPickerProps {
  value?: string
  iconStyle?: string
  color?: string
  size?: number | null
  onSelect: (icon: string) => void
  onStyleChange?: (style: string) => void
  onColorChange?: (color: string) => void
  onSizeChange?: (size: number | null) => void
}

type IconCategory = {
  id: string
  label: string
  match: (name: string) => boolean
}

const ALL_LUCIDE_ICONS = LUCIDE_ICON_NAMES

// Категории — это просто быстрые фильтры.
const LUCIDE_CATEGORIES: IconCategory[] = [
  {
    id: 'ui',
    label: 'UI',
    match: (n) =>
      /^(x(-circle)?|check(-circle)?|search|menu|settings|filter|plus|minus|trash|info|circle-help|alert-|loader|eye(-off)?|copy|download|upload|link|edit|pencil|pen|save|sliders-|more-)/.test(
        n
      ),
  },
  {
    id: 'arrows',
    label: 'Стрелки',
    match: (n) => /(arrow|chevron|corner|move|rotate|turn|undo|redo|expand|shrink)/.test(n),
  },
  {
    id: 'common',
    label: 'Общее',
    match: (n) => /(star|heart|home|user|users|phone|mail|message|calendar|map|pin|globe|tag|briefcase|camera|image|video|music|play|pause|shield|lock)/.test(n),
  },
  {
    id: 'comm',
    label: 'Коммуникации',
    match: (n) => /(phone|mail|message|send|chat|share|rss|telegram|whatsapp|instagram|facebook|twitter|youtube)/.test(n),
  },
]

function toLucideRef(name: string): string {
  const n = String(name || '').trim()
  if (!n) return ''
  return n.startsWith('lucide:') ? n : `lucide:${n}`
}

function isSvgIconRef(value: string): boolean {
  const v = String(value || '').trim()
  if (!v) return false
  if (v.includes('nb-asset://')) return true
  if (/^data:image\/svg\+xml/i.test(v)) return true
  if (/\.svg(?:[?#].*)?$/i.test(v)) return true
  return false
}

function normalizeToLucideName(value: string): string {
  const n = normalizeIconRef(value)
  return n || 'star'
}

export default function IconPicker({ 
  value = 'fa-star', 
  iconStyle = 'fas',
  color = '#2C5F2D',
  size,
  onSelect, 
  onStyleChange,
  onColorChange,
  onSizeChange
}: IconPickerProps) {
  const resolveAsset = useAssetStore((s) => s.resolve)

  const initialMode: 'lucide' | 'svg' = isSvgIconRef(value) || iconStyle === 'svg' ? 'svg' : 'lucide'
  const [mode, setMode] = useState<'lucide' | 'svg'>(initialMode)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [_localIconStyle, setLocalIconStyle] = useState<string>(iconStyle)
  const [localColor, setLocalColor] = useState(color)
  const [localIcon, setLocalIcon] = useState(value)
  const [visibleCount, setVisibleCount] = useState<number>(240)

  const svgFileInputRef = useRef<HTMLInputElement>(null)
  const [svgAssets, setSvgAssets] = useState<Array<{ id: string; name: string; mime: string; size: number; createdAt: number }>>([])
  const [svgUrlInput, setSvgUrlInput] = useState('')

  const isCustomSize = typeof size === 'number' && !isNaN(size)
  const localSizeForPreview = isCustomSize ? Math.max(6, Math.min(256, size)) : 32

  const RECENT_KEY = 'nb.iconPicker.recent'
  type RecentIcon = { icon: string; style: string }
  const [recent, setRecent] = useState<RecentIcon[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      return parsed
        .filter((x) => x && typeof x === 'object' && typeof x.icon === 'string' && typeof x.style === 'string')
        .map((x) => ({ icon: String((x as any).icon), style: String((x as any).style) }))
        .slice(0, 24)
    } catch {
      return []
    }
  })

  const pushRecent = (item: RecentIcon) => {
    try {
      const next = [item, ...recent.filter((r) => !(r.icon === item.icon && r.style === item.style))].slice(0, 24)
      setRecent(next)
      localStorage.setItem(RECENT_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const previewIconRef = useMemo(() => {
    if (isSvgIconRef(localIcon)) return localIcon
    return toLucideRef(normalizeToLucideName(localIcon))
  }, [localIcon])

  const loadSvgAssets = async () => {
    const metas = await listAssets('file')
    const svgs = metas.filter((m) => {
      const mime = String(m.mime || '').toLowerCase()
      const name = String(m.name || '').toLowerCase()
      return mime === 'image/svg+xml' || name.endsWith('.svg')
    })
    setSvgAssets(svgs)
    for (const s of svgs) {
      resolveAsset(assetRef(s.id))
    }
  }

  useEffect(() => {
    if (mode !== 'svg') return
    void loadSvgAssets()
  }, [mode])
  
  const categories = useMemo(() => LUCIDE_CATEGORIES.map((c) => c.id), [])
  const categoryIcons = useMemo(() => {
    const res: Record<string, string[]> = {}
    for (const c of LUCIDE_CATEGORIES) {
      res[c.id] = ALL_LUCIDE_ICONS.filter((n) => c.match(n))
    }
    return res
  }, [])
  
  // Фильтруем иконки
  const getFilteredIcons = () => {
    let allIcons: readonly string[] = []

    if (selectedCategory) {
      allIcons = categoryIcons[selectedCategory] || []
    } else {
      allIcons = ALL_LUCIDE_ICONS
    }
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      return allIcons.filter((icon) => icon.toLowerCase().includes(q))
    }
    
    return allIcons
  }
  
  const filteredIcons = getFilteredIcons()
  const visibleIcons = filteredIcons.slice(0, Math.max(0, visibleCount))

  useEffect(() => {
    setVisibleCount(240)
  }, [searchQuery, selectedCategory])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px,1fr] gap-6">
      {/* Левая колонка: настройки */}
      <div className="space-y-4">
        {/* Текущая иконка */}
        <div className="flex items-center gap-3 p-4 bg-light-gray rounded-lg">
          <NbIcon
            icon={previewIconRef}
            style={{ color: localColor }}
            size={localSizeForPreview}
            className="shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-night truncate">{previewIconRef}</div>
            <div className="text-xs text-slate">
              {mode === 'svg' ? 'SVG (файл/URL)' : 'SVG'}
              {!isCustomSize ? <span className="ml-2 text-[11px] text-slate/80">• размер по умолчанию</span> : null}
            </div>
          </div>
        </div>

        {/* Стиль иконки */}
        {onStyleChange ? (
          <div>
            <label className="block text-xs text-slate mb-2">Набор</label>
            <button
              type="button"
              onClick={() => {
                setMode('lucide')
                setLocalIconStyle('lucide')
                setSelectedCategory(null)
                onStyleChange?.('lucide')
              }}
              className="w-full px-3 py-2 rounded-lg text-sm font-medium bg-light-gray text-slate"
              title="Сейчас используется локальный набор SVG-иконок (Lucide)"
            >
              Lucide (SVG)
            </button>
          </div>
        ) : null}

        {/* Цвет иконки */}
        {onColorChange && (
          <div>
            <label className="block text-xs text-slate mb-2">Цвет иконки</label>
            <div className="flex gap-2">
              <input
                type="color"
                value={localColor}
                onChange={(e) => {
                  const next = e.target.value
                  setLocalColor(next)
                  onColorChange?.(next)
                }}
                className="w-12 h-10 rounded-lg border border-light-gray cursor-pointer"
              />
              <input
                type="text"
                value={localColor}
                onChange={(e) => {
                  const next = e.target.value
                  setLocalColor(next)
                  onColorChange?.(next)
                }}
                className="flex-1 px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine font-mono text-sm"
                placeholder="#2C5F2D"
              />
            </div>
          </div>
        )}

        {/* Размер */}
        {onSizeChange && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs text-slate">Размер (px)</label>
              <button
                type="button"
                onClick={() => onSizeChange?.(null)}
                disabled={!isCustomSize}
                className={`text-[11px] transition ${
                  isCustomSize ? 'text-slate hover:text-night' : 'text-slate/40 cursor-not-allowed'
                }`}
                title="Сбросить размер и вернуться к значению по умолчанию"
              >
                Сбросить (по умолчанию)
              </button>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={10}
                max={96}
                step={1}
                value={localSizeForPreview}
                onChange={(e) => {
                  const next = Math.max(10, Math.min(96, parseInt(e.target.value || '32', 10)))
                  onSizeChange?.(next)
                }}
                className="flex-1"
              />
              <input
                type="number"
                min={10}
                max={256}
                value={localSizeForPreview}
                onChange={(e) => {
                  const next = Math.max(10, Math.min(256, parseInt(e.target.value || '32', 10)))
                  onSizeChange?.(next)
                }}
                className="w-24 px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine font-mono text-sm"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {[16, 20, 24, 32, 40, 48, 64].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSizeChange?.(p)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                    localSizeForPreview === p && isCustomSize
                      ? 'bg-pine text-white'
                      : 'bg-light-gray text-slate hover:bg-pine/10'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="mt-1 text-[11px] text-slate">
              Размер сохраняется только если вы его меняли. «Сбросить» убирает сохранённый размер.
            </div>
          </div>
        )}
      </div>

      {/* Правая колонка: поиск + список */}
      <div className="space-y-4">
        {/* Режим выбора */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('lucide')
              setLocalIconStyle('lucide')
              setSelectedCategory(null)
              onStyleChange?.('lucide')
            }}
            className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${
              mode === 'lucide' ? 'bg-pine text-white border-pine' : 'bg-white text-slate border-light-gray hover:bg-light-gray/60'
            }`}
          >
            Lucide
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('svg')
              setLocalIconStyle('svg')
              setSelectedCategory(null)
              onStyleChange?.('svg')
            }}
            className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${
              mode === 'svg' ? 'bg-pine text-white border-pine' : 'bg-white text-slate border-light-gray hover:bg-light-gray/60'
            }`}
          >
            SVG (файл)
          </button>
        </div>

        {mode === 'svg' ? (
          <>
            {/* Загрузка SVG */}
            <div
              onClick={() => svgFileInputRef.current?.click()}
              className="border-2 border-dashed border-light-gray rounded-lg p-6 text-center cursor-pointer hover:border-pine hover:bg-pine/5 transition"
            >
              <NbIcon icon="cloud-upload" className="mx-auto mb-2 text-slate" size={40} />
              <div className="text-sm font-medium text-night">Загрузить SVG</div>
              <div className="text-xs text-slate mt-1">Официальный логотип в формате .svg</div>
              <input
                ref={svgFileInputRef}
                type="file"
                accept="image/svg+xml,.svg"
                onChange={async (e) => {
                  const files = e.target.files
                  if (!files || files.length === 0) return

                  for (let i = 0; i < files.length; i++) {
                    const f = files[i]
                    const isSvg = (f.type && f.type === 'image/svg+xml') || String(f.name || '').toLowerCase().endsWith('.svg')
                    if (!isSvg) continue

                    const meta = await addAssetFromFile(f, 'file')
                    useAssetStore.getState().registerBlob(meta.id, f, { ...meta, kind: 'file' })
                    const ref = assetRef(meta.id)
                    setLocalIconStyle('svg')
                    setLocalIcon(ref)
                    onStyleChange?.('svg')
                    onSelect(ref)
                    pushRecent({ icon: ref, style: 'svg' })
                  }

                  await loadSvgAssets()
                  e.target.value = ''
                }}
                className="hidden"
              />
            </div>

            {/* Список загруженных SVG */}
            <div className="border border-light-gray rounded-lg p-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-medium text-slate">Загруженные SVG ({svgAssets.length})</div>
                <button
                  type="button"
                  className="text-[11px] text-slate hover:text-night transition"
                  onClick={() => void loadSvgAssets()}
                >
                  Обновить
                </button>
              </div>

              {svgAssets.length === 0 ? (
                <div className="text-xs text-slate mt-2">Пока нет SVG. Загрузите файл выше.</div>
              ) : (
                <div className="mt-3 grid grid-cols-8 sm:grid-cols-10 lg:grid-cols-12 gap-2">
                  {svgAssets.slice(0, 96).map((a) => {
                    const ref = assetRef(a.id)
                    const selectedId = isAssetRef(localIcon) ? parseAssetRef(localIcon) : null
                    const isSelected = selectedId === a.id || localIcon === ref
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setLocalIconStyle('svg')
                          setLocalIcon(ref)
                          onStyleChange?.('svg')
                          onSelect(ref)
                          pushRecent({ icon: ref, style: 'svg' })
                        }}
                        className={`aspect-square flex items-center justify-center rounded-lg transition hover:bg-pine/10 ${
                          isSelected ? 'bg-pine text-white' : 'bg-white text-slate hover:text-pine'
                        }`}
                        title={a.name}
                      >
                        <NbIcon icon={ref} size={22} />
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* URL SVG */}
            <div className="border border-light-gray rounded-lg p-3">
              <div className="text-xs font-medium text-slate mb-2">SVG по URL</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={svgUrlInput}
                  onChange={(e) => setSvgUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return
                    const raw = svgUrlInput.trim()
                    if (!raw) return
                    setLocalIconStyle('svg')
                    setLocalIcon(raw)
                    onStyleChange?.('svg')
                    onSelect(raw)
                    pushRecent({ icon: raw, style: 'svg' })
                    setSvgUrlInput('')
                  }}
                  placeholder="https://example.com/logo.svg"
                  className="flex-1 px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                />
                <button
                  type="button"
                  onClick={() => {
                    const raw = svgUrlInput.trim()
                    if (!raw) return
                    setLocalIconStyle('svg')
                    setLocalIcon(raw)
                    onStyleChange?.('svg')
                    onSelect(raw)
                    pushRecent({ icon: raw, style: 'svg' })
                    setSvgUrlInput('')
                  }}
                  className="px-4 py-2 bg-pine text-white rounded-lg hover:bg-pine/90 transition"
                  title="Применить"
                >
                  <NbIcon icon="check" className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-2 text-[11px] text-slate">
                Для экспорта ZIP надёжнее загружать SVG в медиатеку (nb-asset://...).
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Поиск */}
            <div className="relative">
          <NbIcon icon="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate w-4 h-4" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск иконок..."
            className="w-full pl-10 pr-4 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
          />
            </div>

        {/* Категории */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`flex-none px-3 py-1 rounded-full text-xs font-medium transition ${
              !selectedCategory ? 'bg-pine text-white' : 'bg-light-gray text-slate hover:bg-pine/10'
            }`}
          >
            Все
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat === selectedCategory ? null : cat)}
              className={`flex-none px-3 py-1 rounded-full text-xs font-medium transition ${
                selectedCategory === cat ? 'bg-pine text-white' : 'bg-light-gray text-slate hover:bg-pine/10'
              }`}
            >
              {LUCIDE_CATEGORIES.find((c) => c.id === cat)?.label || cat}
            </button>
          ))}
        </div>

        {/* Недавние */}
        {recent.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-medium text-slate">Недавние</div>
              <button
                type="button"
                className="text-[11px] text-slate hover:text-night transition"
                onClick={() => {
                  try {
                    localStorage.removeItem(RECENT_KEY)
                  } catch {
                    // ignore
                  }
                  setRecent([])
                }}
              >
                Очистить
              </button>
            </div>
            <div className="grid grid-cols-8 sm:grid-cols-10 lg:grid-cols-12 gap-2">
              {recent.slice(0, 24).map((r) => (
                <button
                  key={`${r.style}:${r.icon}`}
                  type="button"
                  onClick={() => {
                    const nextMode: 'lucide' | 'svg' = isSvgIconRef(r.icon) || r.style === 'svg' ? 'svg' : 'lucide'
                    setMode(nextMode)
                    setLocalIconStyle(nextMode)
                    setSelectedCategory(null)
                    setLocalIcon(r.icon)
                    onStyleChange?.(nextMode)
                    onSelect(r.icon)
                    pushRecent({ icon: r.icon, style: nextMode })
                  }}
                  className={`aspect-square flex items-center justify-center rounded-lg text-2xl transition hover:bg-pine/10 ${
                    localIcon === r.icon
                      ? 'bg-pine text-white'
                      : 'bg-white text-slate hover:text-pine'
                  }`}
                  title={`${r.style} ${r.icon}`}
                >
                  <NbIcon icon={r.icon} size={22} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Сетка иконок (увеличенная область видимости) */}
        <div
          className="min-h-[360px] max-h-[60vh] overflow-y-auto border border-light-gray rounded-lg p-2"
          onScroll={(e) => {
            const el = e.currentTarget
            const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 240
            if (nearBottom && visibleCount < filteredIcons.length) {
              setVisibleCount((v) => Math.min(filteredIcons.length, v + 240))
            }
          }}
        >
          {filteredIcons.length === 0 ? (
            <div className="text-center py-12 text-slate">
              <NbIcon icon="search" className="w-10 h-10 mb-2 opacity-30 inline-block" />
              <p className="text-sm">Иконки не найдены</p>
            </div>
          ) : (
            <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12 gap-2">
              {visibleIcons.map((icon) => (
                <button
                  key={icon}
                  onClick={() => {
                    const ref = `lucide:${icon}`
                    setLocalIconStyle('lucide')
                    setLocalIcon(ref)
                    onStyleChange?.('lucide')
                    onSelect(ref)
                    pushRecent({ icon: ref, style: 'lucide' })
                  }}
                  className={`aspect-square flex items-center justify-center rounded-lg text-2xl transition hover:bg-pine/10 ${
                    normalizeToLucideName(localIcon) === icon ? 'bg-pine text-white' : 'bg-white text-slate hover:text-pine'
                  }`}
                  title={`lucide:${icon}`}
                >
                  <NbIcon icon={`lucide:${icon}`} size={22} />
                </button>
              ))}
            </div>
          )}
        </div>

            <div className="text-xs text-slate text-center">
              Показано {visibleIcons.length} из {filteredIcons.length}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
