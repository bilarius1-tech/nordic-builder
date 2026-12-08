import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { protoRegistry, type ProtoStatus, type ProtoViewMode } from '@/proto/registry'
import { authApiMe } from '@utils/authApi'
import { SectionBackgroundMediaFrame } from '@/blocks/_shared/SectionBackgroundMediaFrame'

function isProtoEnabledByEnv() {
  // Быстрый “рубильник” для сборки/окружения.
  // В dev всегда включено. На проде можно включить сборкой через VITE_ENABLE_PROTO=1.
  return Boolean(import.meta.env.DEV || import.meta.env.VITE_ENABLE_PROTO === '1')
}

const VIEWPORT_PRESETS: Array<{ key: string; label: string; width: number; mode: ProtoViewMode }> = [
  // 1140 — максимально близко к “живой” ширине контента в реальных блоках.
  { key: 'desktop', label: 'Desktop', width: 1140, mode: 'desktop' },
  { key: 'tablet', label: 'Tablet', width: 820, mode: 'tablet' },
  { key: 'mobile', label: 'Mobile', width: 390, mode: 'mobile' },
]

function pick<T>(arr: T[], predicate: (x: T) => boolean, fallback: T) {
  return arr.find(predicate) ?? fallback
}

function statusLabel(status?: ProtoStatus) {
  if (status === 'in-progress') return 'В работе'
  if (status === 'ready') return 'Готов'
  if (status === 'archived') return 'Архив'
  return 'Новый'
}

function statusClass(status?: ProtoStatus) {
  if (status === 'in-progress') return 'text-amber-600'
  if (status === 'ready') return 'text-pine'
  if (status === 'archived') return 'text-slate'
  return 'text-slate'
}

const AGENT_A_PROMPT = `Ты — Агент A (дизайн/PROTO) в репозитории Nordic Builder.

Цель: быстро собрать 3 визуальных варианта одного блока в PROTO, выбрать лучший, и оформить handoff для promote.

Перед началом прочитай (быстро):
- docs/guides/PROTO_BLOCKS_WORKFLOW.md (этот процесс)
- docs/guides/PROTO_MINI_TZ_HERO.md (мини‑ТЗ по hero‑прототипам + типовые правки)
- docs/blocks/BLOCKS_PLAYBOOK.md (примитивы дизайн-системы)
- docs/guides/STYLE_SLOTS.md (пресеты ролей / Style Slots — как держать типографику/кнопки единообразно)
- docs/checklists/NEW_BLOCK_CHECKLIST.md (строгие запреты по теням/цветам)

Входные данные от пользователя:
- идея/назначение блока: <...>
- protoId (если задан): <...>
- категория (если известна): <...>
- ключевые требования по сетке/контенту: <...>

Жёсткие правила:
1) Ровно 3 варианта: v1/v2/v3 (никаких v4).
2) Нельзя добавлять новые npm-зависимости.
3) Нельзя подключать внешние ресурсы (Google Fonts/CDN/внешние картинки).
4) Иконки — только из нашей системы (NbIcon + lucide:*). Нельзя вставлять inline <svg>.
5) Интерактив: только в рамках того, что поддерживается конструктором/экспортом; если не уверен — делай статичный визуальный концепт и явно пометь.
6) Дизайн-система — строго:
  - Тени: ТОЛЬКО shadow-nordic / shadow-nordic-lg. Запрещено: shadow-[...], shadow-md/lg и т.п.
  - Цвета: нельзя #hex/rgb/hsl и нельзя Tailwind arbitrary цвета (bg-[#...], text-[#...]).
  - Запрещены Tailwind-палитры с цифрами (text-slate-300, bg-blue-500, hover:bg-gray-100 и т.п.). Используй только наши семантические токены/примитивы.
  - Запрещены градиенты (bg-gradient-to-*, from-*, via-*, to-*).
  - Поверхности: nb-surface / nb-card / nb-media.
  - Текст: на светлой поверхности — text-night + text-slate; на тёмной — text-white + белый с прозрачностью (white/..), без “цветных” акцентов.
7) Контент-модель должна совпадать у v1/v2/v3: один тип данных + один getDefaultData(), чтобы Агент B мог промоутить без больших правок.
8) Если сомневаешься — копируй паттерн из sample-proto-01 (витрина примитивов в /__proto).

Самопроверка перед handoff:
- запусти: npm run proto:validate
- устрани предупреждения по цветам/теням/иконкам до status: 'ready'
- важно: если поставить status: 'ready' без handoff-файла, proto:validate упадёт (handoff gate)

Что МОЖНО (чтобы блоки не были “шаблонными”):
- Смелая композиция/сетку/типографику (но в рамках наших токенов и существующих шрифтов проекта).
- Микро‑анимации и интерактив, которые не требуют JS и не ломают экспорт:
  - hover/focus: transition, transform, opacity (например лёгкий scale/подъём/подсветка бордера через border-* токены).
  - аккуратные анимации появления (opacity/translate) — только если есть нормальный fallback и учтён prefers-reduced-motion.
  - кнопки: использовать global-button + (если нужно) data-button-animation с поддерживаемыми значениями.
- Скролл‑эффекты, которые безопасны:
  - sticky‑элементы, scroll-snap, “разделы” с правильными линиями/поверхностями.
  - бегущие строки/марки (marquee) через CSS‑keyframes (без внешних библиотек), с отключением при prefers-reduced-motion.
- Параллакс/“глубина” — можно как визуальный концепт в PROTO, но:
  - делать максимально CSS‑only;
  - обязательно оставить статичный вид, если эффект отключён/не поддерживается;
  - в handoff явно пометить: EXPORT‑SAFE или PROTO‑ONLY.

Ограничение: если эффект требует сложного JS/scroll listeners — по умолчанию считай его PROTO‑ONLY и предложи статичный вариант для promote.

Что сделать:
A) Добавь запись в frontend/src/proto/registry.ts для protoId с 3 вариантами.
B) Реализуй компоненты в frontend/src/proto/blocks/<protoId>/... (каждый вариант отдельно).
C) Обеспечь адаптив под viewMode (desktop/tablet/mobile).
  Мини-чеклист адаптива (чтобы потом можно было promote без боли):
  - Layout делай через CSS-breakpoints (sm/md/lg), а НЕ через isMobile от viewMode. viewMode используй только чтобы отключать тяжёлые эффекты.
  - Избегай hover-only UX: всё, что “появляется на hover”, должно иметь нормальный вид без hover (особенно на touch).
  - Большую типографику задавай через clamp()/vw аккуратно: не допускай горизонтального скролла и не режь строки.
  - prefers-reduced-motion: любые анимации/скролл-эффекты должны иметь отключаемый/статичный fallback.
  - Не вешай window scroll listeners без нужды; если эффект требует JS — помечай PROTO-ONLY и предлагай статичный promote-вариант.
D) Дай пользователю ссылки на проверку (desktop + минимум 1 mobile):
  - /__proto?proto=<protoId>&v=v1&vp=desktop
  - /__proto?proto=<protoId>&v=v2&vp=desktop
  - /__proto?proto=<protoId>&v=v3&vp=desktop
E) Когда пользователь выбрал финальный вариант:
  - поставь прототипу status: 'ready'
  - создай handoff-файл docs/handoffs/<protoId>.md по шаблону docs/templates/PROTO_HANDOFF_TEMPLATE.md
  - заполни chosenVariant и promoteToBlockId.

Если пользователь не видит новый прототип на /__proto:
- убедись, что он открыл именно /__proto (а не старую вкладку) и сделал hard refresh;
- для проверки изменений без деплоя используй dev-сервер: npm run dev, затем открой /__proto на dev-URL;
- не придумывай порт/URL (типа 8081): возьми точный адрес из вывода Vite в терминале;
- в prod доступ есть только у admin или при сборке с VITE_ENABLE_PROTO=1;
- изменения в исходниках видны на сайте только после пересборки/деплоя.

Вывод:
- список изменённых файлов
- готовые ссылки
- путь к handoff-файлу docs/handoffs/<protoId>.md`

const AGENT_B_PROMPT = `Ты — Агент B (promote/блок) в репозитории Nordic Builder.

Цель: взять handoff-контракт из PROTO и собрать полноценный блок конструктора по стандартам проекта.

Вход:
- handoff: docs/handoffs/<protoId>.md

Правило:
- Handoff — единственный источник правды. Если данных не хватает — задай до 3 уточняющих вопросов.

Что сделать:
1) Прочитай handoff и зафиксируй promoteToBlockId.
2) Создай каркас блока (npm run gen:block) и подключи его в реестр.
3) Перенеси визуал выбранного варианта в Editor.tsx, соблюдая layout/skin/типографику/иконки и ограничения экспорта.
4) Реализуй schema.ts и data.ts строго по контент-модели из handoff.
5) Добавь element overrides (минимум для заголовков/кнопок, если они есть) и зарегистрируй в frontend/src/overrides/blockOverridesRegistry.ts.
6) Прогони проверки:
  - npm run validate-blocks -- --only <blockId> --strict
  - npm run build:check

Вывод:
- список изменённых файлов
- команды, которые прогнал
- если что-то спорно — короткий список решений/компромиссов`

export default function ProtoPage() {
  const [params, setParams] = useSearchParams()

  const previewWrapRef = useRef<HTMLDivElement | null>(null)
  const [previewWrapWidth, setPreviewWrapWidth] = useState(0)

  const envEnabled = isProtoEnabledByEnv()
  const [authChecked, setAuthChecked] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    if (envEnabled) return

    let mounted = true
    void authApiMe()
      .then((r) => {
        if (!mounted) return
        const ok = !!r.user && String(r.user.role) === 'admin'
        setIsAdmin(ok)
      })
      .catch(() => {
        if (!mounted) return
        setIsAdmin(false)
      })
      .finally(() => {
        if (!mounted) return
        setAuthChecked(true)
      })

    return () => {
      mounted = false
    }
  }, [envEnabled])

  const enabled = envEnabled || isAdmin

  const [showPanel, setShowPanel] = useState(true)
  const [showArchived, setShowArchived] = useState(false)

  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const all = useMemo(() => {
    const base = showArchived ? protoRegistry : protoRegistry.filter((p) => p.status !== 'archived')
    const rank = (s?: ProtoStatus) => {
      if (s === 'in-progress') return 0
      if (s === 'new' || !s) return 1
      if (s === 'ready') return 2
      if (s === 'archived') return 3
      return 9
    }
    return [...base].sort((a, b) => {
      const ra = rank(a.status)
      const rb = rank(b.status)
      if (ra !== rb) return ra - rb
      return String(a.protoId).localeCompare(String(b.protoId))
    })
  }, [showArchived])

  const protoId = params.get('proto') || all[0]?.protoId || ''
  const variantKey = params.get('v')
  const presetKey = params.get('vp')
  const compareMode = params.get('cmp') === '1'

  const currentProto = useMemo(() => all.find((p) => p.protoId === protoId) ?? null, [all, protoId])

  const variants = currentProto?.variants ?? []

  const compareVariants = useMemo(() => {
    if (!currentProto) return []
    const order = ['v1', 'v2', 'v3']
    const map = new Map(currentProto.variants.map((v) => [v.key, v]))
    const sorted = order.map((k) => map.get(k)).filter(Boolean)
    return sorted.length ? (sorted as typeof currentProto.variants) : currentProto.variants
  }, [currentProto])
  const currentVariant = useMemo(() => {
    if (!variants.length) return null
    if (variantKey) return variants.find((v) => v.key === variantKey) ?? variants[0]
    return variants[0]
  }, [variants, variantKey])

  const preset = useMemo(() => {
    const fallback = VIEWPORT_PRESETS[0]
    if (!presetKey) return fallback
    return pick(VIEWPORT_PRESETS, (p) => p.key === presetKey, fallback)
  }, [presetKey])

  const viewMode: ProtoViewMode = preset.mode

  useEffect(() => {
    const el = previewWrapRef.current
    if (!el) return

    const update = () => {
      const rect = el.getBoundingClientRect()
      setPreviewWrapWidth(Math.max(0, Math.round(rect.width)))
    }

    update()

    // Prefer ResizeObserver when available
    const RO = (globalThis as any).ResizeObserver as (typeof ResizeObserver) | undefined
    if (typeof RO === 'function') {
      const ro = new RO(() => update())
      ro.observe(el)
      return () => ro.disconnect()
    }

    // Fallback
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [showPanel])

  const fitScale = useMemo(() => {
    if (compareMode) return 1
    if (!previewWrapWidth) return 1
    const available = Math.max(0, previewWrapWidth)
    return Math.min(1, available / preset.width)
  }, [compareMode, previewWrapWidth, preset.width])

  const scaledFrameWidth = Math.max(1, Math.round(preset.width * fitScale))

  const sampleDesktopLink = `/${'__proto'}?proto=${encodeURIComponent('sample-proto-01')}&v=v1&vp=desktop`
  const sampleMobileLink = `/${'__proto'}?proto=${encodeURIComponent('sample-proto-01')}&v=v1&vp=mobile`

  const directLink = `/${'__proto'}?proto=${encodeURIComponent(protoId)}&v=${encodeURIComponent(currentVariant?.key ?? '')}&vp=${encodeURIComponent(preset.key)}${compareMode ? '&cmp=1' : ''}`

  async function copyText(text: string, key: string) {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text)
      } else {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.setAttribute('readonly', 'true')
        ta.style.position = 'fixed'
        ta.style.left = '-9999px'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }

      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1200)
    } catch {
      // ignore
    }
  }

  function setParam(next: Record<string, string | null | undefined>) {
    const nextParams = new URLSearchParams(params)
    Object.entries(next).forEach(([k, v]) => {
      if (!v) nextParams.delete(k)
      else nextParams.set(k, v)
    })
    setParams(nextParams, { replace: true })
  }

  if (!enabled) {
    return (
      <div className="min-h-screen bg-snow text-night">
        <div className="max-w-3xl mx-auto px-6 py-10 space-y-3">
          <div className="text-lg font-semibold">PROTO недоступен</div>
          {!envEnabled && !authChecked ? (
            <div className="text-sm text-slate">Проверяю права доступа…</div>
          ) : (
            <div className="text-sm text-slate">
              Этот сервисный роут скрыт на проде для всех, кроме admin.
              <div className="mt-2">
                Варианты включения:
                <ul className="list-disc pl-5 mt-1 space-y-1">
                  <li>
                    Войти как admin (сессия) — тогда PROTO откроется автоматически.
                  </li>
                  <li>
                    Включить флагом сборки: <span className="font-mono">VITE_ENABLE_PROTO=1</span>.
                  </li>
                </ul>
              </div>
            </div>
          )}
          <div className="text-sm">
            <div className="flex flex-wrap gap-3">
              <Link className="underline" to="/account">
                Открыть аккаунт
              </Link>
              <Link className="underline" to="/admin">
                Открыть админку
              </Link>
              <Link className="underline" to="/docs">
                Открыть документацию
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-snow text-night">
      <div className="border-b border-light-gray bg-white">
        <div className="w-full px-6 py-3 space-y-1">
          <div className="text-xs text-slate">Service route</div>
          <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-3">
            <div className="text-xl font-semibold">PROTO: витрина прототипов</div>
            <div className="text-xs text-slate">/__proto</div>
          </div>

          <div className="text-sm text-slate">
            Цель: быстро собрать 3 варианта, выбрать лучший, затем “promote” в настоящий блок.
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowPanel((v) => !v)}
              title={showPanel ? 'Скрыть панель' : 'Показать панель'}
            >
              {showPanel ? 'Скрыть панель' : 'Показать панель'}
            </button>

            <label className="flex items-center gap-2 text-xs text-slate">
              <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
              Показать архив
            </label>
          </div>
        </div>
      </div>

      <div className="w-full px-6 py-4 space-y-6">
        <div className={showPanel ? 'grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6' : 'grid grid-cols-1 gap-6'}>
          {showPanel ? (
            <div className="space-y-4">
            <div className="nb-surface p-4 rounded-[var(--surface-radius)]">
              <div className="text-sm font-semibold">Прототипы</div>
              <div className="mt-3 space-y-1">
                {all.length ? (
                  all.map((p) => {
                    const active = p.protoId === protoId
                    return (
                      <button
                        key={p.protoId}
                        className={
                          'w-full text-left px-3 py-2 rounded-lg border ' +
                          (active ? 'border-pine bg-snow' : 'border-light-gray bg-white hover:bg-snow')
                        }
                        onClick={() => setParam({ proto: p.protoId, v: null })}
                      >
                        <div className="text-sm font-medium">{p.title}</div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs text-slate">{p.protoId}</div>
                          <div className={"text-[11px] " + statusClass(p.status)}>{statusLabel(p.status)}</div>
                        </div>
                      </button>
                    )
                  })
                ) : (
                  <div className="text-sm text-slate">
                    Реестр пуст. Добавьте записи в <span className="font-mono">frontend/src/proto/registry.ts</span>.
                  </div>
                )}
              </div>
            </div>

            <div className="nb-surface p-4 rounded-[var(--surface-radius)] space-y-3">
              <div className="text-sm font-semibold">Канва</div>
              <label className="text-xs text-slate">
                Viewport
                <select
                  className="mt-1 w-full border border-light-gray rounded-lg px-3 py-2 bg-white text-night"
                  value={preset.key}
                  onChange={(e) => setParam({ vp: e.target.value })}
                >
                  {VIEWPORT_PRESETS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label} — {p.width}px
                    </option>
                  ))}
                </select>
              </label>
              <div className="text-xs text-slate">
                Переключение работает через <span className="font-mono">viewMode</span> (рекомендуемый способ для блоков) и ширину фрейма.
                Для проверки CSS-breakpoints используйте DevTools Responsive.
              </div>
            </div>

            <div className="nb-surface p-4 rounded-[var(--surface-radius)] space-y-2">
              <div className="text-sm font-semibold">Где что лежит</div>
              <div className="text-xs text-slate">
                <div>
                  Прототипы: <span className="font-mono">frontend/src/proto/blocks/...</span>
                </div>
                <div>
                  Реестр: <span className="font-mono">frontend/src/proto/registry.ts</span>
                </div>
                <div className="mt-2">
                  Гайды:
                  <ul className="list-disc pl-5 mt-1 space-y-1">
                    <li>
                      <span className="font-mono">docs/guides/NEW_BLOCK_MASTER_GUIDE.md</span>
                    </li>
                    <li>
                      <span className="font-mono">docs/guides/NEW_BLOCK_PROMPT.md</span>
                    </li>
                    <li>
                      <span className="font-mono">docs/guides/PROTO_BLOCKS_WORKFLOW.md</span>
                    </li>
                  </ul>
                </div>
                <div className="mt-2">
                  Удаление/архив: поставьте <span className="font-mono">status: 'archived'</span> в реестре (скроется из списка),
                  либо удалите запись из <span className="font-mono">protoRegistry</span>.
                </div>
              </div>
              <div className="text-xs">
                <Link className="underline" to="/docs">
                  Открыть документацию
                </Link>
              </div>
            </div>

            <div className="nb-surface p-4 rounded-[var(--surface-radius)] space-y-3">
              <div className="text-sm font-semibold">Два агента (copy‑paste)</div>
              <div className="text-xs text-slate">
                Быстрый режим: Агент A делает PROTO и handoff, Агент B делает promote.
                Шаблон: <span className="font-mono">docs/templates/PROTO_HANDOFF_TEMPLATE.md</span>.
                Хранение: <span className="font-mono">docs/handoffs/&lt;protoId&gt;.md</span>.
              </div>

              <div className="text-xs text-slate">
                Если нужно «как правильно» — посмотри витрину примитивов:{' '}
                <span className="font-mono">sample-proto-01</span>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <Link className="underline text-xs" to={sampleDesktopLink}>
                    Открыть sample (desktop)
                  </Link>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void copyText(sampleDesktopLink, 'sampleDesktop')}
                    title="Скопировать ссылку в буфер"
                  >
                    {copiedKey === 'sampleDesktop' ? 'Скопировано' : 'Скопировать'}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Link className="underline text-xs" to={sampleMobileLink}>
                    Открыть sample (mobile)
                  </Link>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void copyText(sampleMobileLink, 'sampleMobile')}
                    title="Скопировать ссылку в буфер"
                  >
                    {copiedKey === 'sampleMobile' ? 'Скопировано' : 'Скопировать'}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-semibold">Промт для Агента A (дизайн/PROTO)</div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void copyText(AGENT_A_PROMPT, 'agentA')}
                    title="Скопировать промт в буфер"
                  >
                    {copiedKey === 'agentA' ? 'Скопировано' : 'Скопировать'}
                  </button>
                </div>
                <pre className="text-[11px] whitespace-pre-wrap font-mono border border-light-gray rounded-lg p-3 bg-white text-night">
                  {AGENT_A_PROMPT}
                </pre>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-semibold">Промт для Агента B (promote/блок)</div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void copyText(AGENT_B_PROMPT, 'agentB')}
                    title="Скопировать промт в буфер"
                  >
                    {copiedKey === 'agentB' ? 'Скопировано' : 'Скопировать'}
                  </button>
                </div>
                <pre className="text-[11px] whitespace-pre-wrap font-mono border border-light-gray rounded-lg p-3 bg-white text-night">
                  {AGENT_B_PROMPT}
                </pre>
              </div>

              <div className="text-xs">
                <Link className="underline" to="/docs">
                  Открыть документацию
                </Link>
              </div>
            </div>
          </div>
          ) : null}

          <div className={'space-y-4 min-w-0'}>
            <div className="nb-surface p-4 rounded-[var(--surface-radius)] space-y-3">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold">{currentProto?.title ?? '—'}</div>
                  <div className="flex items-center gap-2 text-xs text-slate">
                    <span>{currentProto?.protoId ?? ''}</span>
                    {currentProto ? (
                      <span className={statusClass(currentProto.status)}>
                        • {statusLabel(currentProto.status)}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {variants.map((v) => (
                    <button
                      key={v.key}
                      className={
                        'px-3 py-1.5 text-xs rounded-lg border ' +
                        (v.key === currentVariant?.key
                          ? 'border-pine bg-snow'
                          : 'border-light-gray bg-white hover:bg-snow')
                      }
                      onClick={() => setParam({ v: v.key })}
                    >
                      {v.title}
                    </button>
                  ))}
                </div>
              </div>

              {currentVariant?.description ? (
                <div className="text-sm text-slate">{currentVariant.description}</div>
              ) : null}

              {currentVariant?.promoteToBlockId ? (
                <div className="text-xs text-slate">
                  Promote target: <span className="font-mono">{currentVariant.promoteToBlockId}</span>
                </div>
              ) : null}

              <div className="text-xs text-slate flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                <div>
                  Прямая ссылка: <span className="font-mono">{directLink}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void copyText(directLink, 'directLink')}
                  title="Скопировать ссылку в буфер"
                >
                  {copiedKey === 'directLink' ? 'Скопировано' : 'Скопировать ссылку'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  className={"btn " + (compareMode ? 'btn-primary' : 'btn-secondary')}
                  onClick={() => setParam({ cmp: compareMode ? null : '1' })}
                  title={compareMode ? 'Выключить сравнение' : 'Сравнить v1/v2/v3 рядом'}
                >
                  {compareMode ? 'Сравнение: ON' : 'Сравнить v1/v2/v3'}
                </button>
                {compareMode ? (
                  <div className="text-xs text-slate">
                    Подсказка: блоки стоят рядом и могут требовать горизонтальный скролл.
                  </div>
                ) : null}
              </div>
            </div>

            <div className="nb-surface p-4 rounded-[var(--surface-radius)]">
              <div className="text-sm font-semibold mb-3">Предпросмотр</div>

              <div ref={previewWrapRef} className={compareMode ? 'w-full overflow-x-auto' : 'w-full overflow-x-hidden'}>
                <div className="pb-2">
                  <div className="text-[11px] text-slate mb-2">
                    Canvas width: <span className="font-mono">{preset.width}px</span> (default: 1140)
                    {!compareMode && fitScale < 1 ? (
                      <>
                        {' '}
                        • Fit: <span className="font-mono">{Math.round(fitScale * 100)}%</span>
                      </>
                    ) : null}
                  </div>

                  {compareMode && currentProto ? (
                    <div className="flex items-start gap-4">
                      {compareVariants.map((v) => (
                        <div key={v.key} className="shrink-0" style={{ width: preset.width }}>
                          <div className="text-xs text-slate mb-2 flex items-center justify-between gap-2">
                            <span className="font-semibold text-night">{v.title}</span>
                            <span className="font-mono">{v.key}</span>
                          </div>
                          <div
                            className="border border-light-gray rounded-xl overflow-hidden shadow-nordic bg-white"
                            {...(viewMode === 'mobile' ? { 'data-view-mode': 'mobile' } : {})}
                          >
                            <div className="min-h-[520px]">
                              {(() => {
                                const VariantRenderer = v.Render
                                return (
                                  <div className="nb-page">
                                    {(() => {
                                      const data = v.getDefaultData()
                                      return (
                                        <SectionBackgroundMediaFrame data={data}>
                                          <VariantRenderer data={data} viewMode={viewMode} />
                                        </SectionBackgroundMediaFrame>
                                      )
                                    })()}
                                  </div>
                                )
                              })()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex justify-center">
                      <div style={{ width: scaledFrameWidth, minHeight: Math.round(520 * fitScale) }}>
                        <div
                          className="border border-light-gray rounded-xl overflow-hidden shadow-nordic bg-white"
                          style={{ width: preset.width, transform: `scale(${fitScale})`, transformOrigin: 'top left' }}
                          {...(viewMode === 'mobile' ? { 'data-view-mode': 'mobile' } : {})}
                        >
                          <div className="min-h-[520px]">
                            {currentVariant && currentProto ? (
                              (() => {
                                const VariantRenderer = currentVariant.Render
                                return (
                                  <div className="nb-page">
                                    {(() => {
                                      const data = currentVariant.getDefaultData()
                                      return (
                                        <SectionBackgroundMediaFrame data={data}>
                                          <VariantRenderer data={data} viewMode={viewMode} />
                                        </SectionBackgroundMediaFrame>
                                      )
                                    })()}
                                  </div>
                                )
                              })()
                            ) : (
                              <div className="min-h-[240px] flex items-center justify-center text-slate">Выберите прототип и вариант</div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 text-xs text-slate">
                Совет: для быстрого сравнения вариантов откройте 2–3 вкладки с разными параметрами <span className="font-mono">v</span>.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
