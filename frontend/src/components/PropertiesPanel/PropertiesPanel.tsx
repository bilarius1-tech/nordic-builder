import { useEditorStore } from '@store/editorStore'
import type { Element, TextElement, ButtonElement, ImageElement, IconElement, ContainerElement } from '@/types/elements'
import { useEffect, useRef, useState } from 'react'
import { blockRegistry } from '@core/BlockRegistry'
import { SchemaBasedSettings } from '@components/SchemaBasedSettings'
import SeoAssistantPanel from '@components/SeoAssistant/SeoAssistantPanel'
import NumberInput from '@components/UI/NumberInput'
import ColorInput from '@components/UI/ColorInput'
import NbIcon from '@components/UI/NbIcon'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'
import DesignBlock01PropertiesPanel from '@blocks/design-block-01/DesignBlock01PropertiesPanel'
import ElementOverridesPanel from '@components/Overrides/ElementOverridesPanel'
import { blockOverridesRegistry } from '@/overrides/blockOverridesRegistry'
import ContentBindingPanel from '@/components/ContentBinding/ContentBindingPanel'

const GLOBAL_HEADER_BLOCK_ID = '__global_header__'
const GLOBAL_FOOTER_BLOCK_ID = '__global_footer__'

export default function PropertiesPanel() {
  const { 
    selectedBlockId, 
    project, 
    currentPageId, 
    updateBlock,
    removeBlock
  } = useEditorStore()
  const settingsFocus = useEditorStore((s) => s.settingsFocus)
  const selectedElement = useEditorStore(s => s.selectedElement)
  const selectedOverrideElement = useEditorStore((s) => s.selectedOverrideElement)
  const setOverrideElement = useEditorStore((s) => s.setOverrideElement)
  const [blockDef, setBlockDef] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<'content' | 'layout'>('content')
  const [contentMode, setContentMode] = useState<'settings' | 'ai'>('settings')

  const overridesPanelRef = useRef<HTMLDivElement | null>(null)

  // Вычисляем данные до использования хуков
  const currentPage = project?.pages.find(p => p.id === currentPageId)
  const pageSelectedBlock = currentPage?.blocks.find(b => b.id === selectedBlockId)
  const globalHeaderBlock = (project as any)?.settings?.globalHeaderBlock
  const globalFooterBlock = (project as any)?.settings?.globalFooterBlock
  const selectedBlock =
    selectedBlockId === GLOBAL_HEADER_BLOCK_ID
      ? globalHeaderBlock
      : selectedBlockId === GLOBAL_FOOTER_BLOCK_ID
        ? globalFooterBlock
      : pageSelectedBlock

  // useEffect должен быть вызван безусловно
  useEffect(() => {
    if (selectedBlock) {
      blockRegistry.loadBlock(selectedBlock.type).then(setBlockDef)
    } else {
      setBlockDef(null)
    }
  }, [selectedBlock?.type])

  // Сброс активного таба при смене блока
  useEffect(() => {
    setActiveTab('content')
    setContentMode('settings')
  }, [selectedBlockId])

  // Focus request from Canvas (e.g. "open background settings")
  useEffect(() => {
    if (!settingsFocus) return
    if (!selectedBlock) return
    if (settingsFocus.blockId !== selectedBlock.id) return

    if (activeTab !== settingsFocus.panelTab) {
      setActiveTab(settingsFocus.panelTab)
      return
    }

    if (settingsFocus.panelTab === 'content' && contentMode !== 'settings') {
      setContentMode('settings')
    }
  }, [
    settingsFocus?.nonce,
    settingsFocus?.blockId,
    settingsFocus?.panelTab,
    selectedBlock?.id,
    activeTab,
    contentMode,
  ])

  useEffect(() => {
    if (activeTab !== 'content') setContentMode('settings')
  }, [activeTab])

  // Автопрокрутка: при клике по элементу на холсте открываем Overrides и скроллим к ним.
  useEffect(() => {
    if (!selectedOverrideElement) return
    if (!selectedBlock) return
    if (selectedOverrideElement.blockId !== selectedBlock.id) return

    // Гарантируем, что панель настроек видима
    if (activeTab !== 'content') {
      setActiveTab('content')
      return
    }
    if (contentMode !== 'settings') {
      setContentMode('settings')
      // не return: можно сразу запланировать скролл
    }

    const el = overridesPanelRef.current
    if (!el) return

    const timer = window.setTimeout(() => {
      try {
        el.scrollIntoView({ block: 'start', behavior: 'smooth' })
      } catch {
        // ignore
      }
    }, 60)

    return () => {
      try { window.clearTimeout(timer) } catch { /* ignore */ }
    }
  }, [
    selectedOverrideElement?.blockId,
    selectedOverrideElement?.elementKey,
    selectedBlock?.id,
    activeTab,
    contentMode,
  ])

  // Автопрокрутка в Overrides при выборе element-based элемента.
  // Это не заменяет on-canvas выбор override-key, но помогает, когда где-то выставляется selectedElement.
  useEffect(() => {
    if (!selectedElement) return
    if (!selectedBlock) return
    if (selectedElement.blockId !== selectedBlock.id) return

    // Важно: работаем только для блоков с overrides registry.
    const registry = (blockOverridesRegistry as any)[selectedBlock.type]
    if (!registry) return

    // Переводим панель в Контент/Настройки, чтобы Overrides было видно.
    if (activeTab !== 'content') {
      setActiveTab('content')
      return
    }
    if (contentMode !== 'settings') {
      setContentMode('settings')
      // не return: можно сразу запланировать скролл
    }

    // Если elementId совпадает с ключом overrides — выбираем его, чтобы раскрылась нужная группа.
    try {
      const elementId = String(selectedElement.elementId || '').trim()
      if (elementId && registry?.elements && Object.prototype.hasOwnProperty.call(registry.elements, elementId)) {
        if (!selectedOverrideElement || selectedOverrideElement.blockId !== selectedBlock.id || selectedOverrideElement.elementKey !== elementId) {
          setOverrideElement(selectedBlock.id, elementId)
        }
      }
    } catch {
      // ignore
    }

    const el = overridesPanelRef.current
    if (!el) return

    const timer = window.setTimeout(() => {
      try {
        el.scrollIntoView({ block: 'start', behavior: 'smooth' })
      } catch {
        // ignore
      }
    }, 60)

    return () => {
      try { window.clearTimeout(timer) } catch { /* ignore */ }
    }
  }, [
    selectedElement?.blockId,
    selectedElement?.elementId,
    selectedBlock?.id,
    selectedBlock?.type,
    activeTab,
    contentMode,
    selectedOverrideElement?.blockId,
    selectedOverrideElement?.elementKey,
    setOverrideElement,
  ])

  // Условные return после всех хуков
  if (!selectedBlockId) {
    return (
      <aside className="w-80 h-full bg-white border-l border-light-gray overflow-y-auto nb-scrollbar-thin">
        <div className="p-4">
          {project && currentPage ? <SeoAssistantPanel project={project as any} page={currentPage as any} /> : null}

          <div className="mt-4 text-center text-slate">
            <NbIcon icon="file-text" className="mx-auto text-slate/60 opacity-30 mb-3" size={56} />
            <p className="text-sm">Выберите блок для редактирования</p>
            <p className="text-xs text-slate mt-2">Подсказки выше обновляются автоматически.</p>
          </div>
        </div>
      </aside>
    )
  }

  if (!selectedBlock) {
    return null
  }
  const hasSelectedElementForThisBlock = !!selectedElement && selectedElement.blockId === selectedBlock.id

  const isGlobalHeader = selectedBlockId === GLOBAL_HEADER_BLOCK_ID
  const isGlobalFooter = selectedBlockId === GLOBAL_FOOTER_BLOCK_ID

  const switchGlobalMenuType = async (nextType: string) => {
    if (!isGlobalHeader) return
    if (!nextType || nextType === selectedBlock.type) return
    try {
      await blockRegistry.loadBlock(nextType)
      const defaults = blockRegistry.getDefaultData(nextType) || {}
      const currentData = (selectedBlock as any)?.data || {}
      const mergedData = { ...defaults, ...currentData }
      updateBlock(selectedBlock.id, {
        block: {
          type: nextType,
          data: mergedData,
        },
      })
    } catch (e) {
      console.error('Failed to switch global menu type', e)
    }
  }

  const switchGlobalFooterType = async (nextType: string) => {
    if (!isGlobalFooter) return
    if (!nextType || nextType === selectedBlock.type) return
    try {
      await blockRegistry.loadBlock(nextType)
      const defaults = blockRegistry.getDefaultData(nextType) || {}
      const currentData = (selectedBlock as any)?.data || {}
      const mergedData = { ...defaults, ...currentData }
      updateBlock(selectedBlock.id, {
        block: {
          type: nextType,
          data: mergedData,
        },
      })
    } catch (e) {
      console.error('Failed to switch global footer type', e)
    }
  }

  return (
    <aside className="w-80 h-full bg-white border-l border-light-gray overflow-y-auto nb-scrollbar-thin">
      {/* Табы */}
      <div className="sticky top-0 z-10 bg-white border-b border-light-gray flex items-stretch">
        <button 
          onClick={() => setActiveTab('content')}
          className={`flex-1 px-3 py-3 text-xs font-medium border-b-2 transition ${
            activeTab === 'content' 
              ? 'border-pine text-pine' 
              : 'border-transparent text-slate hover:text-night'
          }`}
        >
          Контент
        </button>
        <button 
          onClick={() => setActiveTab('layout')}
          className={`flex-1 px-3 py-3 text-xs font-medium border-b-2 transition ${
            activeTab === 'layout' 
              ? 'border-pine text-pine' 
              : 'border-transparent text-slate hover:text-night'
          }`}
        >
          Дизайн
        </button>

        {activeTab === 'content' ? (
          <button
            type="button"
            onClick={() => setContentMode((m) => (m === 'settings' ? 'ai' : 'settings'))}
            className={`px-3 flex items-center justify-center border-b-2 transition ${
              contentMode === 'ai'
                ? 'border-pine text-pine'
                : 'border-transparent text-slate hover:text-night'
            }`}
            title={contentMode === 'ai' ? 'Вернуться к настройкам блока' : 'Открыть AI консультанта'}
            aria-label={contentMode === 'ai' ? 'Вернуться к настройкам блока' : 'Открыть AI консультанта'}
          >
            <NbIcon icon={contentMode === 'ai' ? 'fa-sliders-h' : 'fa-robot'} className="w-4 h-4" />
          </button>
        ) : null}
      </div>

      {/* Настройки */}
      <div className="p-4 space-y-5 text-[13px]">
        {activeTab === 'content' ? (
          <>
            {contentMode === 'ai' ? (
              <>
                {project && currentPage ? (
                  <SeoAssistantPanel project={project as any} page={currentPage as any} />
                ) : null}
                <div className="text-[11px] text-slate">
                  Подсказки и авто-исправления доступны здесь. Нажмите иконку <span className="font-mono">🤖</span> ещё раз, чтобы вернуться к настройкам блока.
                </div>
              </>
            ) : (
              <>
            <div>
              <h4 className="text-sm font-semibold text-slate mb-3">ТИП БЛОКА</h4>
              <p className="text-sm text-night font-medium">{selectedBlock.type}</p>
              {blockDef?.meta && (
                <p className="text-xs text-slate mt-1">{blockDef.meta.description}</p>
              )}
            </div>

            {!isGlobalHeader && !isGlobalFooter ? (
              <BlockAnchorSettings block={selectedBlock} updateBlock={updateBlock} />
            ) : null}

            {!isGlobalHeader && !isGlobalFooter ? (
              <ContentBindingPanel
                block={selectedBlock as any}
                bindingDef={blockDef?.contentBinding}
                updateBlock={updateBlock}
              />
            ) : null}

            {isGlobalHeader ? (
              <div className="rounded-xl border border-light-gray bg-light-gray/30 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-slate tracking-wide">ГЛОБАЛЬНОЕ МЕНЮ</div>
                    <div className="text-xs text-slate mt-1">Показывается на всех страницах</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Удалить глобальное меню?')) removeBlock(GLOBAL_HEADER_BLOCK_ID)
                    }}
                    className="h-9 px-3 inline-flex items-center gap-2 rounded-lg border border-light-gray bg-white text-slate hover:text-red-600 hover:bg-light-gray/40 transition"
                    title="Удалить глобальное меню"
                  >
                    <NbIcon icon="trash" size={16} />
                    Удалить
                  </button>
                </div>

                <div className="mt-3">
                  <label className="block text-[11px] font-semibold text-slate mb-1">Вариант меню</label>
                  <select
                    className="w-full px-3 py-2 border border-light-gray rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine/40"
                    value={selectedBlock.type}
                    onChange={(e) => switchGlobalMenuType(e.target.value)}
                  >
                    <option value="menu-magazine-01">Меню 01 — с правыми слотами (соц/тел/CTA)</option>
                    <option value="menu-magazine-02">Меню 02 — минимализм (лого по центру, меню ниже)</option>
                  </select>
                </div>
              </div>
            ) : null}

            {isGlobalFooter ? (
              <div className="rounded-xl border border-light-gray bg-light-gray/30 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-slate tracking-wide">ГЛОБАЛЬНЫЙ ПОДВАЛ</div>
                    <div className="text-xs text-slate mt-1">Показывается на всех страницах</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Удалить глобальный подвал?')) removeBlock(GLOBAL_FOOTER_BLOCK_ID)
                    }}
                    className="h-9 px-3 inline-flex items-center gap-2 rounded-lg border border-light-gray bg-white text-slate hover:text-red-600 hover:bg-light-gray/40 transition"
                    title="Удалить глобальный подвал"
                  >
                    <NbIcon icon="trash" size={16} />
                    Удалить
                  </button>
                </div>

                <div className="mt-3">
                  <label className="block text-[11px] font-semibold text-slate mb-1">Вариант подвала</label>
                  <select
                    className="w-full px-3 py-2 border border-light-gray rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine/40"
                    value={selectedBlock.type}
                    onChange={(e) => switchGlobalFooterType(e.target.value)}
                  >
                    <option value="footer-magazine-01">Подвал 01 — магазин (колонки ссылок и контакты)</option>
                    <option value="footer-magazine-02">Подвал 02 — карточная компоновка</option>
                    <option value="footer-magazine-03">Подвал 03 — минимализм по центру</option>
                  </select>
                </div>
              </div>
            ) : null}

            {/* Schema-driven контент */}
            {selectedBlock.type === 'design-block-01' ? (
              <DesignBlock01PropertiesPanel blockId={selectedBlock.id} data={selectedBlock.data as any} updateBlock={updateBlock} />
            ) : blockDef?.schema ? (
              <>
                <SchemaBasedSettings
                  schema={blockDef.schema}
                  data={selectedBlock.data}
                  onChange={(updates) => {
                    updateBlock(selectedBlock.id, updates)
                  }}
                  title="Настройки контента"
                  includeRelatedFromOtherTabInSameGroup={false}
                  panelTab="content"
                  focusSection={
                    settingsFocus && settingsFocus.blockId === selectedBlock.id && settingsFocus.panelTab === 'content'
                      ? settingsFocus.section
                      : undefined
                  }
                  focusNonce={
                    settingsFocus && settingsFocus.blockId === selectedBlock.id && settingsFocus.panelTab === 'content'
                      ? settingsFocus.nonce
                      : undefined
                  }
                />
                {blockOverridesRegistry[selectedBlock.type] ? (
                  <div ref={overridesPanelRef} data-nb-overrides-panel>
                    <ElementOverridesPanel
                      blockId={selectedBlock.id}
                      blockType={selectedBlock.type}
                      data={selectedBlock.data as any}
                      updateBlock={updateBlock}
                    />
                  </div>
                ) : null}
              </>
            ) : hasSelectedElementForThisBlock ? (
              <>
                <ElementSettingsPanel />
              </>
            ) : (
              <div className="text-center py-8">
                <NbIcon icon="settings" className="mx-auto text-slate mb-3" size={24} />
                <p className="text-sm text-slate">Выберите элемент для редактирования или добавьте schema</p>
              </div>
            )}
              </>
            )}
          </>
        ) : (
          <>
            <div>
              <h4 className="text-sm font-semibold text-slate mb-3">ТИП БЛОКА</h4>
              <p className="text-sm text-night font-medium">{selectedBlock.type}</p>
              {blockDef?.meta && (
                <p className="text-xs text-slate mt-1">{blockDef.meta.description}</p>
              )}
            </div>

            {blockDef?.schema ? (
              <SchemaBasedSettings
                schema={blockDef.schema}
                data={selectedBlock.data}
                onChange={(updates) => {
                  updateBlock(selectedBlock.id, updates)
                }}
                title="Пресеты"
                includeRelatedFromOtherTabInSameGroup={false}
                panelTab="layout"
                focusSection={
                  settingsFocus && settingsFocus.blockId === selectedBlock.id && settingsFocus.panelTab === 'layout'
                    ? settingsFocus.section
                    : undefined
                }
                focusNonce={
                  settingsFocus && settingsFocus.blockId === selectedBlock.id && settingsFocus.panelTab === 'layout'
                    ? settingsFocus.nonce
                    : undefined
                }
              />
            ) : null}

            <div className={blockDef?.schema ? 'mt-5' : ''}>
              <BlockLayoutSettings block={selectedBlock} updateBlock={updateBlock} />
            </div>
          </>
        )}
      </div>
    </aside>
  )
}

// ===== Element-based settings panel (MVP) =====
function ElementSettingsPanel() {
  const selectedElement = useEditorStore(s => s.selectedElement)
  const updateElement = useEditorStore(s => s.updateElement)
  const resolveUrl = useAssetUrlResolver()
  const [subTab, setSubTab] = useState<'main' | 'style' | 'advanced'>('main')
  if (!selectedElement) return null
  const { blockId, elementId, element } = selectedElement

  useEffect(() => {
    setSubTab('main')
  }, [elementId, element.type])

  const setProp = (prop: string, value: any) => {
    updateElement(blockId, elementId, (el: Element) => {
      switch (el.type) {
        case 'text': {
          const t = el as TextElement
          return { type: 'text', props: { ...t.props, [prop]: value } }
        }
        case 'button': {
          const b = el as ButtonElement
          return { type: 'button', props: { ...b.props, [prop]: value } }
        }
        case 'image': {
          const im = el as ImageElement
          return { type: 'image', props: { ...im.props, [prop]: value } }
        }
        case 'icon': {
          const ic = el as IconElement
          return { type: 'icon', props: { ...ic.props, [prop]: value } }
        }
        case 'container': {
          const c = el as ContainerElement
          return { type: 'container', props: { ...c.props, [prop]: value } }
        }
        default:
          return {}
      }
    })
  }

  const setContent = (value: string) => {
    updateElement(blockId, elementId, (el: Element) => {
      if (el.type !== 'text') return {}
      return { type: 'text', content: value }
    })
  }

  const inputClass =
    'w-full px-3 py-2 border border-light-gray rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine/40'
  const selectClass =
    'w-full px-3 py-2 border border-light-gray rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine/40'
  const tinyBtnClass =
    'h-9 w-9 inline-flex items-center justify-center rounded-lg border border-light-gray bg-white text-slate hover:text-night hover:bg-light-gray/40 transition'

  const colorTokens = [
    { label: 'Основной', value: 'primary' },
    { label: 'Вторичный', value: 'secondary' },
    { label: 'Акцент', value: 'accent' },
    { label: 'Фон', value: 'background' },
    { label: 'Поверхность', value: 'surface' },
    { label: 'Текст', value: 'text' },
    { label: 'Текст вторичный', value: 'text-muted' },
    { label: 'Граница', value: 'border' },
  ]

  const radiusTokens = [
    { label: 'SM', value: 'sm' },
    { label: 'MD', value: 'md' },
    { label: 'LG', value: 'lg' },
    { label: 'XL', value: 'xl' },
    { label: 'Full', value: 'full' },
  ]

  const getColorTokenValue = (value?: string) => {
    const v = String(value || '').trim()
    const match = /^var\(--color-([a-z-]+)\)$/.exec(v)
    return match ? match[1] : ''
  }

  const getRadiusTokenValue = (value?: number | string) => {
    if (typeof value !== 'string') return ''
    const v = String(value || '').trim()
    const match = /^var\(--radius-([a-z-]+)\)$/.exec(v)
    return match ? match[1] : ''
  }

  const toColorInputValue = (value?: string, fallback = '#000000') => {
    const v = String(value || '').trim()
    return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v) ? v : fallback
  }

  const ColorTokenField = ({
    label,
    value,
    onChange,
    fallback,
  }: {
    label: string
    value?: string
    onChange: (next: string | undefined) => void
    fallback?: string
  }) => {
    const token = getColorTokenValue(value)
    const selectValue = token || 'custom'
    return (
      <div>
        <label className="block text-[11px] text-slate mb-1">{label}</label>
        <div className="grid grid-cols-2 gap-2">
          <select
            className={selectClass}
            value={selectValue}
            onChange={(e) => {
              const next = e.target.value
              if (next === 'custom') {
                if (token) onChange(fallback || '#000000')
                return
              }
              onChange(`var(--color-${next})`)
            }}
          >
            <option value="custom">Свой цвет</option>
            {colorTokens.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {token ? (
            <input type="text" className={inputClass} value={`var(--color-${token})`} readOnly />
          ) : (
            <input
              type="color"
              className="w-full h-9 border border-light-gray rounded-lg"
              value={toColorInputValue(value, fallback)}
              onChange={(e) => onChange(e.target.value)}
            />
          )}
        </div>
      </div>
    )
  }

  const RadiusTokenField = ({
    label,
    value,
    onChange,
  }: {
    label: string
    value?: number | string
    onChange: (next: number | string | undefined) => void
  }) => {
    const token = getRadiusTokenValue(value)
    const selectValue = token || 'custom'
    return (
      <div>
        <label className="block text-[11px] text-slate mb-1">{label}</label>
        <div className="grid grid-cols-2 gap-2">
          <select
            className={selectClass}
            value={selectValue}
            onChange={(e) => {
              const next = e.target.value
              if (next === 'custom') {
                if (token) onChange(0)
                return
              }
              onChange(`var(--radius-${next})`)
            }}
          >
            <option value="custom">Свой радиус</option>
            {radiusTokens.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {token ? (
            <input type="text" className={inputClass} value={`var(--radius-${token})`} readOnly />
          ) : (
            <input
              type="number"
              className={inputClass}
              value={typeof value === 'number' ? value : 0}
              onChange={(e) => onChange(parseInt(e.target.value || '0', 10))}
            />
          )}
        </div>
      </div>
    )
  }

  const computeLinkType = (url: string): ButtonElement['props']['linkType'] => {
    const u = String(url || '').trim()
    if (!u) return 'internal'
    if (u.startsWith('#')) return 'scroll'
    if (u.startsWith('http://') || u.startsWith('https://')) return 'external'
    return 'internal'
  }

  const setButtonLink = (url: string) => {
    const nextUrl = String(url || '')
    const linkType = computeLinkType(nextUrl)
    setProp('link', nextUrl)
    setProp('linkType', linkType)
    if (linkType === 'external') {
      setProp('target', '_blank')
    } else {
      setProp('target', '_self')
    }
  }

  const setImageLink = (url: string) => {
    const nextUrl = String(url || '')
    setProp('link', nextUrl)
    const target = nextUrl.startsWith('http://') || nextUrl.startsWith('https://') ? '_blank' : '_self'
    setProp('linkTarget', target)
  }

  const MiniTabs = () => (
    <div className="flex gap-1 rounded-lg border border-light-gray bg-light-gray/40 p-1">
      <button
        type="button"
        onClick={() => setSubTab('main')}
        className={`flex-1 h-8 rounded-md text-xs font-medium transition ${
          subTab === 'main' ? 'bg-white shadow-sm text-night' : 'text-slate hover:text-night hover:bg-white/60'
        }`}
        title="Основное"
      >
        <NbIcon icon="sliders-horizontal" className="inline-block mr-2" size={14} />
        Основное
      </button>
      <button
        type="button"
        onClick={() => setSubTab('style')}
        className={`flex-1 h-8 rounded-md text-xs font-medium transition ${
          subTab === 'style' ? 'bg-white shadow-sm text-night' : 'text-slate hover:text-night hover:bg-white/60'
        }`}
        title="Стиль"
      >
        <NbIcon icon="palette" className="inline-block mr-2" size={14} />
        Стиль
      </button>
      <button
        type="button"
        onClick={() => setSubTab('advanced')}
        className={`flex-1 h-8 rounded-md text-xs font-medium transition ${
          subTab === 'advanced' ? 'bg-white shadow-sm text-night' : 'text-slate hover:text-night hover:bg-white/60'
        }`}
        title="Дополнительно"
      >
        <NbIcon icon="more-horizontal" className="inline-block mr-2" size={14} />
        Доп.
      </button>
    </div>
  )

  const Section = ({
    title,
    defaultOpen = true,
    children,
  }: {
    title: string
    defaultOpen?: boolean
    children: React.ReactNode
  }) => (
    <details className="group rounded-lg border border-light-gray bg-white" open={defaultOpen}>
      <summary className="flex items-center justify-between px-3 py-2 cursor-pointer select-none">
        <span className="text-xs font-semibold text-slate">{title}</span>
        <NbIcon
          icon="chevron-down"
          className="text-slate/70 transition-transform group-open:rotate-180"
          size={12}
        />
      </summary>
      <div className="px-3 pb-3 pt-2 space-y-3">{children}</div>
    </details>
  )

  const LinkRow = ({
    label,
    value,
    placeholder,
    onChange,
    onOpen,
    onClear,
  }: {
    label: string
    value: string
    placeholder?: string
    onChange: (v: string) => void
    onOpen?: () => void
    onClear?: () => void
  }) => (
    <div>
      <label className="block text-[11px] text-slate mb-1">{label}</label>
      <div className="flex gap-2 items-center">
        <input
          type="text"
          className="flex-1 px-3 py-2 border border-light-gray rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine/40"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
        {onOpen && (
          <button type="button" className={tinyBtnClass} onClick={onOpen} title="Открыть ссылку">
            <NbIcon icon="square-arrow-out-up-right" size={14} />
          </button>
        )}
        {onClear && (
          <button type="button" className={tinyBtnClass} onClick={onClear} title="Очистить">
            <NbIcon icon="x" size={14} />
          </button>
        )}
      </div>
    </div>
  )

  return (
    <div className="space-y-3">
      <div className="p-3 bg-light-gray/60 border border-light-gray rounded-lg space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate">Элемент: <strong>{element.type}</strong></p>
          <span className="text-[11px] text-slate/70 font-mono">#{elementId.slice(0, 6)}</span>
        </div>
        <MiniTabs />
      </div>

      {element.type === 'text' && (
        <>
          {subTab === 'main' && (
            <Section title="Текст" defaultOpen>
              <div>
                <label className="block text-[11px] text-slate mb-1">Содержимое (HTML)</label>
                <textarea
                  className={inputClass}
                  value={element.content || ''}
                  onChange={(e) => setContent(e.target.value)}
                  rows={4}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate mb-1">Тег</label>
                  <select
                    className={selectClass}
                    value={element.props.tag || 'p'}
                    onChange={(e) => setProp('tag', e.target.value)}
                  >
                    <option value="h1">H1</option>
                    <option value="h2">H2</option>
                    <option value="h3">H3</option>
                    <option value="h4">H4</option>
                    <option value="p">P</option>
                    <option value="ul">UL</option>
                    <option value="ol">OL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate mb-1">Макс. ширина (px)</label>
                  <input
                    type="number"
                    className={inputClass}
                    value={element.props.maxWidth || 0}
                    onChange={(e) => setProp('maxWidth', parseInt(e.target.value || '0', 10) || undefined)}
                    placeholder="0"
                  />
                </div>
              </div>
            </Section>
          )}

          {subTab === 'style' && (
            <>
              <Section title="Типографика" defaultOpen>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Шрифт</label>
                    <select
                      className={selectClass}
                      value={element.props.fontFamily || 'Roboto'}
                      onChange={(e) => setProp('fontFamily', e.target.value)}
                    >
                      <option value="Oswald">Oswald</option>
                      <option value="Roboto">Roboto</option>
                      <option value="Inter">Inter</option>
                      <option value="Merriweather">Merriweather</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Начертание</label>
                    <select
                      className={selectClass}
                      value={element.props.fontWeight || 600}
                      onChange={(e) => setProp('fontWeight', parseInt(e.target.value || '600', 10))}
                    >
                      <option value={300}>300</option>
                      <option value={400}>400</option>
                      <option value={500}>500</option>
                      <option value={600}>600</option>
                      <option value={700}>700</option>
                      <option value={800}>800</option>
                      <option value={900}>900</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Размер (desktop, px)</label>
                    <input
                      type="number"
                      className={inputClass}
                      value={element.props.fontSize || 16}
                      onChange={(e) => setProp('fontSize', parseInt(e.target.value || '16', 10))}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Размер (mobile, px)</label>
                    <input
                      type="number"
                      className={inputClass}
                      value={element.props.fontSizeMobile ?? ''}
                      onChange={(e) => {
                        const raw = (e.target.value || '').trim()
                        setProp('fontSizeMobile', raw === '' ? undefined : parseInt(raw, 10))
                      }}
                      placeholder="auto"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  <ColorTokenField
                    label="Цвет текста"
                    value={element.props.color}
                    onChange={(next) => setProp('color', next)}
                    fallback="#000000"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Line height</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={String(element.props.lineHeight ?? '')}
                      onChange={(e) => setProp('lineHeight', e.target.value || undefined)}
                      placeholder="например 1.4 или 24px"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Letter spacing (px)</label>
                    <input
                      type="number"
                      className={inputClass}
                      value={element.props.letterSpacing || 0}
                      onChange={(e) => setProp('letterSpacing', parseInt(e.target.value || '0', 10) || undefined)}
                    />
                  </div>
                </div>
              </Section>

              <Section title="Выравнивание" defaultOpen>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Align</label>
                    <select
                      className={selectClass}
                      value={element.props.textAlign || 'left'}
                      onChange={(e) => setProp('textAlign', e.target.value)}
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                      <option value="justify">Justify</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Transform</label>
                    <select
                      className={selectClass}
                      value={element.props.textTransform || 'none'}
                      onChange={(e) => setProp('textTransform', e.target.value)}
                    >
                      <option value="none">None</option>
                      <option value="uppercase">Uppercase</option>
                      <option value="lowercase">Lowercase</option>
                      <option value="capitalize">Capitalize</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Decor</label>
                    <select
                      className={selectClass}
                      value={element.props.textDecoration || 'none'}
                      onChange={(e) => setProp('textDecoration', e.target.value)}
                    >
                      <option value="none">None</option>
                      <option value="underline">Underline</option>
                      <option value="line-through">Line Through</option>
                    </select>
                  </div>
                </div>
              </Section>
            </>
          )}

          {subTab === 'advanced' && (
            <>
              <Section title="Тени и эффекты" defaultOpen>
                <div>
                  <label className="block text-[11px] text-slate mb-1">Text shadow</label>
                  <input
                    type="text"
                    className={inputClass}
                    value={element.props.textShadow || ''}
                    onChange={(e) => setProp('textShadow', e.target.value || undefined)}
                    placeholder="0 2px 10px rgba(0,0,0,.15)"
                  />
                </div>
              </Section>

              <Section title="Отступы" defaultOpen={false}>
                <div>
                  <label className="block text-[11px] text-slate mb-1">Margin (TRBL)</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(element.props.margin || [0, 0, 0, 0]).map((val, idx) => (
                      <input
                        key={idx}
                        type="number"
                        className={inputClass}
                        value={val}
                        onChange={(e) => {
                          const next = [...(element.props.margin || [0, 0, 0, 0])]
                          next[idx] = parseInt(e.target.value || String(next[idx]), 10)
                          setProp('margin', next)
                        }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-slate mb-1">Padding (TRBL)</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(element.props.padding || [0, 0, 0, 0]).map((val, idx) => (
                      <input
                        key={idx}
                        type="number"
                        className={inputClass}
                        value={val}
                        onChange={(e) => {
                          const next = [...(element.props.padding || [0, 0, 0, 0])]
                          next[idx] = parseInt(e.target.value || String(next[idx]), 10)
                          setProp('padding', next)
                        }}
                      />
                    ))}
                  </div>
                </div>
              </Section>
            </>
          )}
        </>
      )}

      {element.type === 'button' && (
        <>
          {subTab === 'main' && (
            <>
              <Section title="Контент" defaultOpen>
                <div>
                  <label className="block text-[11px] text-slate mb-1">Текст</label>
                  <input
                    type="text"
                    className={inputClass}
                    value={element.props.text || ''}
                    onChange={(e) => setProp('text', e.target.value)}
                  />
                </div>

                <LinkRow
                  label="Ссылка"
                  value={element.props.link || ''}
                  placeholder="https://... или #anchor"
                  onChange={(v) => setButtonLink(v)}
                  onOpen={element.props.link ? () => window.open(element.props.link, '_blank') : undefined}
                  onClear={element.props.link ? () => setButtonLink('') : undefined}
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Открытие</label>
                    <select
                      className={selectClass}
                      value={element.props.target || '_self'}
                      onChange={(e) => setProp('target', e.target.value)}
                    >
                      <option value="_self">В этой вкладке</option>
                      <option value="_blank">В новой вкладке</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Тип ссылки</label>
                    <select
                      className={selectClass}
                      value={element.props.linkType || computeLinkType(element.props.link || '')}
                      onChange={(e) => setProp('linkType', e.target.value)}
                    >
                      <option value="internal">Internal</option>
                      <option value="external">External</option>
                      <option value="scroll">Scroll (#...)</option>
                      <option value="modal">Modal</option>
                    </select>
                  </div>
                </div>
              </Section>
            </>
          )}

          {subTab === 'style' && (
            <>
              <Section title="Цвета" defaultOpen>
                <div className="grid grid-cols-2 gap-2">
                  <ColorTokenField
                    label="Фон"
                    value={element.props.backgroundColor}
                    onChange={(next) => setProp('backgroundColor', next)}
                    fallback="#2C5F2D"
                  />
                  <ColorTokenField
                    label="Текст"
                    value={element.props.textColor}
                    onChange={(next) => setProp('textColor', next)}
                    fallback="#FFFFFF"
                  />
                </div>
              </Section>

              <Section title="Форма" defaultOpen>
                <div className="grid grid-cols-2 gap-2">
                  <RadiusTokenField
                    label="Radius"
                    value={element.props.borderRadius}
                    onChange={(next) => setProp('borderRadius', next)}
                  />
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Тень</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={element.props.boxShadow || ''}
                      onChange={(e) => setProp('boxShadow', e.target.value || undefined)}
                      placeholder="0 10px 30px rgba(0,0,0,.1)"
                    />
                  </div>
                </div>
              </Section>

              <Section title="Иконка" defaultOpen>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[11px] text-slate mb-1">Font Awesome</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={element.props.icon || ''}
                      onChange={(e) => setProp('icon', e.target.value || undefined)}
                      placeholder="fa-rocket"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Позиция</label>
                    <select
                      className={selectClass}
                      value={element.props.iconPosition || 'right'}
                      onChange={(e) => setProp('iconPosition', e.target.value === 'left' ? 'left' : 'right')}
                    >
                      <option value="left">Left</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                </div>
              </Section>
            </>
          )}

          {subTab === 'advanced' && (
            <>
              <Section title="Отступы" defaultOpen>
                <div>
                  <label className="block text-[11px] text-slate mb-1">Padding (TRBL)</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(element.props.padding || [16, 40, 16, 40]).map((val, idx) => (
                      <input
                        key={idx}
                        type="number"
                        className={inputClass}
                        value={val}
                        onChange={(e) => {
                          const next = [...(element.props.padding || [16, 40, 16, 40])]
                          next[idx] = parseInt(e.target.value || String(next[idx]), 10)
                          setProp('padding', next)
                        }}
                      />
                    ))}
                  </div>
                </div>
              </Section>
              <Section title="Hover" defaultOpen={false}>
                <div className="grid grid-cols-2 gap-2">
                  <ColorTokenField
                    label="Hover bg"
                    value={element.props.hoverBackgroundColor}
                    onChange={(next) => setProp('hoverBackgroundColor', next)}
                    fallback="#2C5F2D"
                  />
                  <ColorTokenField
                    label="Hover text"
                    value={element.props.hoverTextColor}
                    onChange={(next) => setProp('hoverTextColor', next)}
                    fallback="#FFFFFF"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Transform</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={element.props.hoverTransform || ''}
                      onChange={(e) => setProp('hoverTransform', e.target.value || undefined)}
                      placeholder="scale(1.03)"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Transition</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={element.props.transition || ''}
                      onChange={(e) => setProp('transition', e.target.value || undefined)}
                      placeholder="all 0.3s ease"
                    />
                  </div>
                </div>
              </Section>
            </>
          )}
        </>
      )}

      {element.type === 'container' && (
        <>
          <div>
            <label className="block text-xs text-slate mb-1">Layout</label>
            <select className="w-full px-3 py-2 border rounded"
              value={element.props.layout}
              onChange={(e) => setProp('layout', e.target.value)}
            >
              <option value="flex">Flex</option>
              <option value="grid">Grid</option>
              <option value="stack">Stack</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-slate mb-1">Направление</label>
              <select className="w-full px-3 py-2 border rounded"
                value={element.props.direction || 'column'}
                onChange={(e) => setProp('direction', e.target.value)}
              >
                <option value="row">Row</option>
                <option value="column">Column</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate mb-1">Gap (px)</label>
              <input type="number" className="w-full px-2 py-1 border rounded"
                value={element.props.gap || 0}
                onChange={(e) => setProp('gap', parseInt(e.target.value || '0', 10))}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-slate mb-1">Align Items</label>
              <select className="w-full px-3 py-2 border rounded"
                value={element.props.alignItems || 'stretch'}
                onChange={(e) => setProp('alignItems', e.target.value)}
              >
                <option value="start">Start</option>
                <option value="center">Center</option>
                <option value="end">End</option>
                <option value="stretch">Stretch</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate mb-1">Justify Content</label>
              <select className="w-full px-3 py-2 border rounded"
                value={element.props.justifyContent || 'start'}
                onChange={(e) => setProp('justifyContent', e.target.value)}
              >
                <option value="start">Start</option>
                <option value="center">Center</option>
                <option value="end">End</option>
                <option value="between">Between</option>
                <option value="around">Around</option>
                <option value="evenly">Evenly</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <ColorTokenField
                label="Фон"
                value={element.props.backgroundColor}
                onChange={(next) => setProp('backgroundColor', next)}
                fallback="#FFFFFF"
              />
            </div>
            <div>
              <label className="block text-xs text-slate mb-1">Max Width (px)</label>
              <input type="number" className="w-full px-2 py-1 border rounded"
                value={element.props.maxWidth || 0}
                onChange={(e) => setProp('maxWidth', parseInt(e.target.value || '0', 10))}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate mb-1">Padding (TRBL)</label>
            <div className="grid grid-cols-4 gap-2">
              {(element.props.padding || [0,0,0,0]).map((val, idx) => (
                <input key={idx} type="number" className="w-full px-2 py-1 border rounded"
                  value={val}
                  onChange={(e) => {
                    const next = [...(element.props.padding || [0,0,0,0])]
                    next[idx] = parseInt(e.target.value || String(next[idx]), 10)
                    setProp('padding', next)
                  }}
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <RadiusTokenField
                label="Radius"
                value={element.props.borderRadius}
                onChange={(next) => setProp('borderRadius', next)}
              />
            </div>
            <div>
              <label className="block text-xs text-slate mb-1">Тень</label>
              <input type="text" className="w-full px-3 py-2 border rounded"
                value={element.props.boxShadow || ''}
                onChange={(e) => setProp('boxShadow', e.target.value)}
                placeholder="0 10px 30px rgba(0,0,0,.1)"
              />
            </div>
          </div>
        </>
      )}

      {element.type === 'image' && (
        <>
          {subTab === 'main' && (
            <>
              <Section title="Источник" defaultOpen>
                <div>
                  <label className="block text-[11px] text-slate mb-1">URL изображения</label>
                  <div className="flex gap-2 items-center">
                    {element.props.src && (
                      <img
                        src={resolveUrl(element.props.src) || 'https://via.placeholder.com/120x100?text=Loading'}
                        alt={String(element.props.alt || 'Предпросмотр изображения')}
                        className="w-12 h-10 object-cover rounded border"
                        onError={(e) => ((e.target as HTMLImageElement).style.opacity = '0.3')}
                      />
                    )}
                    <input
                      type="text"
                      className={inputClass}
                      value={element.props.src || ''}
                      onChange={(e) => setProp('src', e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-slate mb-1">Alt</label>
                  <input
                    type="text"
                    className={inputClass}
                    value={element.props.alt || ''}
                    onChange={(e) => setProp('alt', e.target.value || undefined)}
                    placeholder="Описание изображения (alt)"
                  />
                </div>
              </Section>

              <Section title="Ссылка" defaultOpen>
                <LinkRow
                  label="URL"
                  value={element.props.link || ''}
                  placeholder="https://... или #anchor"
                  onChange={(v) => setImageLink(v)}
                  onOpen={element.props.link ? () => window.open(element.props.link, '_blank') : undefined}
                  onClear={element.props.link ? () => setImageLink('') : undefined}
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Открытие</label>
                    <select
                      className={selectClass}
                      value={element.props.linkTarget || '_self'}
                      onChange={(e) => setProp('linkTarget', e.target.value)}
                    >
                      <option value="_self">В этой вкладке</option>
                      <option value="_blank">В новой вкладке</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Loading</label>
                    <select
                      className={selectClass}
                      value={element.props.loading || 'lazy'}
                      onChange={(e) => setProp('loading', e.target.value)}
                    >
                      <option value="lazy">Lazy</option>
                      <option value="eager">Eager</option>
                    </select>
                  </div>
                </div>
              </Section>
            </>
          )}

          {subTab === 'style' && (
            <>
              <Section title="Размер" defaultOpen>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Ширина (px / 100%)</label>
                    <input
                      type="number"
                      className={inputClass}
                      value={typeof element.props.width === 'number' ? element.props.width : 0}
                      onChange={(e) => {
                        const v = parseInt(e.target.value || '0', 10)
                        setProp('width', isNaN(v) ? undefined : v)
                      }}
                    />
                    <div className="mt-2 flex gap-2">
                      <button type="button" className="px-2 py-1 border border-light-gray rounded text-xs" onClick={() => setProp('width', '100%')}
                      >
                        Full
                      </button>
                      <button type="button" className="px-2 py-1 border border-light-gray rounded text-xs" onClick={() => setProp('width', 640)}>
                        640
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Высота (px / auto)</label>
                    <input
                      type="number"
                      className={inputClass}
                      value={typeof element.props.height === 'number' ? element.props.height : 0}
                      onChange={(e) => {
                        const v = parseInt(e.target.value || '0', 10)
                        setProp('height', isNaN(v) ? undefined : v)
                      }}
                    />
                    <div className="mt-2 flex gap-2">
                      <button type="button" className="px-2 py-1 border border-light-gray rounded text-xs" onClick={() => setProp('height', 'auto')}>
                        Auto
                      </button>
                      <button type="button" className="px-2 py-1 border border-light-gray rounded text-xs" onClick={() => setProp('height', 360)}>
                        360
                      </button>
                    </div>
                  </div>
                </div>
              </Section>

              <Section title="Оформление" defaultOpen>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Object fit</label>
                    <select
                      className={selectClass}
                      value={element.props.objectFit || 'cover'}
                      onChange={(e) => setProp('objectFit', e.target.value)}
                    >
                      <option value="cover">Cover</option>
                      <option value="contain">Contain</option>
                      <option value="fill">Fill</option>
                      <option value="none">None</option>
                      <option value="scale-down">Scale Down</option>
                    </select>
                  </div>
                  <RadiusTokenField
                    label="Radius"
                    value={element.props.borderRadius}
                    onChange={(next) => setProp('borderRadius', next)}
                  />
                  <div>
                    <label className="block text-[11px] text-slate mb-1">Opacity (%)</label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      className="w-full"
                      value={Math.round((element.props.opacity ?? 1) * 100)}
                      onChange={(e) => setProp('opacity', parseInt(e.target.value, 10) / 100)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-slate mb-1">Тень</label>
                  <input
                    type="text"
                    className={inputClass}
                    value={element.props.boxShadow || ''}
                    onChange={(e) => setProp('boxShadow', e.target.value || undefined)}
                    placeholder="0 10px 30px rgba(0,0,0,.1)"
                  />
                </div>
              </Section>
            </>
          )}

          {subTab === 'advanced' && (
            <>
              <Section title="Отступы" defaultOpen>
                <div>
                  <label className="block text-[11px] text-slate mb-1">Margin (TRBL)</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(element.props.margin || [0, 0, 0, 0]).map((val, idx) => (
                      <input
                        key={idx}
                        type="number"
                        className={inputClass}
                        value={val}
                        onChange={(e) => {
                          const next = [...(element.props.margin || [0, 0, 0, 0])]
                          next[idx] = parseInt(e.target.value || String(next[idx]), 10)
                          setProp('margin', next)
                        }}
                      />
                    ))}
                  </div>
                </div>
              </Section>
              <Section title="Пресеты" defaultOpen={false}>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    className="px-2 py-1 border border-light-gray rounded text-xs hover:bg-light-gray/40 transition"
                    onClick={() => {
                      setProp('objectFit', 'cover')
                      setProp('borderRadius', 12)
                      setProp('boxShadow', '0 10px 30px rgba(0,0,0,.1)')
                    }}
                  >
                    Card
                  </button>
                  <button
                    type="button"
                    className="px-2 py-1 border border-light-gray rounded text-xs hover:bg-light-gray/40 transition"
                    onClick={() => {
                      setProp('width', '100%')
                      setProp('height', 480)
                      setProp('objectFit', 'cover')
                      setProp('borderRadius', 0)
                    }}
                  >
                    Hero
                  </button>
                  <button
                    type="button"
                    className="px-2 py-1 border border-light-gray rounded text-xs hover:bg-light-gray/40 transition"
                    onClick={() => {
                      setProp('width', 160)
                      setProp('height', 160)
                      setProp('objectFit', 'cover')
                      setProp('borderRadius', 80)
                    }}
                  >
                    Avatar
                  </button>
                </div>
              </Section>
            </>
          )}
        </>
      )}

      {element.type === 'icon' && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs text-slate mb-1">Стиль</label>
              <select className="w-full px-3 py-2 border rounded"
                value={element.props.iconStyle || 'fas'}
                onChange={(e) => setProp('iconStyle', e.target.value)}
              >
                <option value="fas">Solid</option>
                <option value="far">Regular</option>
                <option value="fab">Brands</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-slate mb-1">Иконка (fa-...)</label>
              <input type="text" className="w-full px-3 py-2 border rounded"
                value={element.props.icon || ''}
                onChange={(e) => setProp('icon', e.target.value)}
                placeholder="fa-rocket"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs text-slate mb-1">Размер (px)</label>
              <input type="number" className="w-full px-2 py-1 border rounded"
                value={element.props.size || 24}
                onChange={(e) => setProp('size', parseInt(e.target.value || '24', 10))}
              />
            </div>
            <ColorTokenField
              label="Цвет"
              value={element.props.color}
              onChange={(next) => setProp('color', next)}
              fallback="#000000"
            />
            <ColorTokenField
              label="Фон"
              value={element.props.backgroundColor}
              onChange={(next) => setProp('backgroundColor', next)}
              fallback="#FFFFFF"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs text-slate mb-1">Padding</label>
              <input type="number" className="w-full px-2 py-1 border rounded"
                value={typeof element.props.padding === 'number' ? element.props.padding : 0}
                onChange={(e) => setProp('padding', parseInt(e.target.value || '0', 10))}
              />
            </div>
            <RadiusTokenField
              label="Radius"
              value={element.props.borderRadius}
              onChange={(next) => setProp('borderRadius', next)}
            />
            <div>
              <label className="block text-xs text-slate mb-1">Поворот (°)</label>
              <input type="number" className="w-full px-2 py-1 border rounded"
                value={element.props.rotation || 0}
                onChange={(e) => setProp('rotation', parseInt(e.target.value || '0', 10))}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate mb-1">Margin (TRBL)</label>
            <div className="grid grid-cols-4 gap-2">
              {(element.props.margin || [0,0,0,0]).map((val, idx) => (
                <input key={idx} type="number" className="w-full px-2 py-1 border rounded"
                  value={val}
                  onChange={(e) => {
                    const next = [...(element.props.margin || [0,0,0,0])]
                    next[idx] = parseInt(e.target.value || String(next[idx]), 10)
                    setProp('margin', next)
                  }}
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-slate mb-1">Анимация</label>
              <select className="w-full px-3 py-2 border rounded"
                value={element.props.animation || 'none'}
                onChange={(e) => setProp('animation', e.target.value)}
              >
                <option value="none">None</option>
                <option value="spin">Spin</option>
                <option value="pulse">Pulse</option>
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button className="px-2 py-1 border rounded text-xs"
                onClick={() => {
                  setProp('backgroundColor', '#1A1A1A');
                  setProp('color', '#FFFFFF');
                  setProp('borderRadius', 999);
                  setProp('padding', 8);
                }}
              >Badge</button>
              <button className="px-2 py-1 border rounded text-xs"
                onClick={() => {
                  setProp('backgroundColor', '#FFFFFF');
                  setProp('color', '#1A1A1A');
                  setProp('borderRadius', 999);
                  setProp('padding', 12);
                }}
              >Circle</button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function sanitizeAnchor(raw: string): string {
  return (raw || '')
    .trim()
    .replace(/^#/, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9\-_.:]/g, '')
}

function BlockAnchorSettings({ block, updateBlock }: { block: any; updateBlock: any }) {
  const anchor = block?.anchor || ''
  const setAnchor = (v: string) => {
    updateBlock(block.id, { block: { anchor: sanitizeAnchor(v) } })
  }

  return (
    <div className="rounded-xl border border-light-gray bg-white p-3">
      <div className="flex items-center gap-2 mb-2">
        <div className="h-7 w-7 rounded-lg border border-light-gray bg-light-gray/40 flex items-center justify-center text-slate">
          <NbIcon icon="anchor" size={14} />
        </div>
        <div className="text-[12px] font-semibold text-night uppercase tracking-wide">Якорь</div>
      </div>

      <p className="text-xs text-slate mb-2">
        Для ссылок вида <span className="font-mono">#anchor</span> и навигации.
      </p>

      <input
        type="text"
        value={anchor}
        onChange={(e) => setAnchor(e.target.value)}
        placeholder="hero-top"
        className="w-full px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine font-mono text-sm"
      />

      <div className="mt-2 text-xs text-gray-500">
        Будет применено как id блока: <span className="font-mono">#{anchor || '...'}</span>
      </div>
    </div>
  )
}

// Компонент для настроек размеров и отступов блока
function BlockLayoutSettings({ block, updateBlock }: { block: any; updateBlock: any }) {
  const project = useEditorStore(state => state.project)
  const viewMode = project?.viewMode || 'desktop'
  const isMobile = viewMode === 'mobile'
  
  const layout = block.layout || {
    contentWidth: 1140,
    contentWidthUnit: 'px',
    padding: [80, 20, 80, 20],
    minHeight: 600,
    heightUnit: 'px',
    background: { type: 'color', color: '#ffffff' }
  }

  const padTop = Array.isArray(layout.padding) ? layout.padding[0] : layout.paddingTop || 80
  const padRight = Array.isArray(layout.padding) ? layout.padding[1] : layout.paddingRight || 20
  const padBottom = Array.isArray(layout.padding) ? layout.padding[2] : layout.paddingBottom || 80
  const padLeft = Array.isArray(layout.padding) ? layout.padding[3] : layout.paddingLeft || 20

  const contentAlignValue = isMobile
    ? (layout.mobile?.contentAlign ?? layout.contentAlign ?? 'center')
    : (layout.contentAlign ?? 'center')

  const handleLayoutChange = (field: string, value: any) => {
    const updatedLayout = { ...layout, [field]: value }
    updateBlock(block.id, { layout: updatedLayout })
  }

  const handleMobileLayoutChange = (field: string, value: any) => {
    const updatedLayout = { 
      ...layout, 
      mobile: { ...layout.mobile, [field]: value }
    }
    updateBlock(block.id, { layout: updatedLayout })
  }

  return (
    <div className="space-y-6">
      {/* Ширина содержимого */}
      <div>
        <h4 className="text-sm font-semibold text-slate mb-3">ШИРИНА СОДЕРЖИМОГО</h4>
        <div className="flex gap-2 mb-3">
          <NumberInput
            value={layout.contentWidth}
            onChange={(value) => handleLayoutChange('contentWidth', value || 1140)}
            min={320}
            max={1920}
            step={10}
            className="flex-1"
          />
          <select
            value={layout.contentWidthUnit}
            onChange={(e) => handleLayoutChange('contentWidthUnit', e.target.value)}
            className="px-3 py-2 border border-light-gray rounded-lg text-sm bg-white"
          >
            <option value="px">px</option>
            <option value="vw">vw</option>
            <option value="%">%</option>
          </select>
        </div>
        <p className="text-xs text-slate">По умолчанию: 1140px</p>
      </div>

      {/* Выравнивание содержимого */}
      <div>
        <h4 className="text-sm font-semibold text-slate mb-3">
          ВЫРАВНИВАНИЕ СОДЕРЖИМОГО {isMobile && <span className="text-blue-500">(Мобильная)</span>}
        </h4>

        {isMobile ? (
          <div className="flex gap-2">
            <select
              value={contentAlignValue}
              onChange={(e) => handleMobileLayoutChange('contentAlign', e.target.value)}
              className="flex-1 px-3 py-2 border border-light-gray rounded-lg text-sm bg-white"
            >
              <option value="left">Слева</option>
              <option value="center">По центру</option>
              <option value="right">Справа</option>
              <option value="stretch">Растянуть</option>
            </select>

            <button
              type="button"
              onClick={() => handleMobileLayoutChange('contentAlign', undefined)}
              className="px-3 py-2 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
              title="Убрать мобильное значение и использовать десктоп"
            >
              Авто
            </button>
          </div>
        ) : (
          <select
            value={contentAlignValue}
            onChange={(e) => handleLayoutChange('contentAlign', e.target.value)}
            className="w-full px-3 py-2 border border-light-gray rounded-lg text-sm bg-white"
          >
            <option value="left">Слева</option>
            <option value="center">По центру</option>
            <option value="right">Справа</option>
            <option value="stretch">Растянуть</option>
          </select>
        )}

        <p className="text-xs text-slate mt-2">Влияет на выравнивание текстов и CTA в блоках, которые поддерживают layout.contentAlign</p>
      </div>

      {/* Фон блока */}
      <div className="bg-light-gray/40 border border-light-gray rounded-lg p-4">
        <div className="flex gap-3">
          <NbIcon icon="info" className="text-sky mt-0.5" size={16} />
          <div className="text-xs text-night">
            <p className="font-medium mb-1">Фон</p>
            <p className="text-slate">
              Фон/медиа/эффекты и типографика настраиваются во вкладке «Дизайн» (schema). Этот раздел отвечает за ширину/отступы/высоту и пресеты.
            </p>
          </div>
        </div>
      </div>

      {/* Внутренние отступы */}
      <div>
        <h4 className="text-sm font-semibold text-slate mb-3">
          ВНУТРЕННИЕ ОТСТУПЫ {isMobile && <span className="text-blue-500">(Мобильная)</span>}
        </h4>
        {isMobile ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate mb-1">Сверху</label>
                <NumberInput
                  value={layout.mobile?.paddingTop ?? padTop}
                  onChange={(value) => handleMobileLayoutChange('paddingTop', value || 0)}
                  min={0}
                  max={500}
                  step={10}
                  placeholder={`${layout.paddingTop}`}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-slate mb-1">Справа</label>
                <NumberInput
                  value={layout.mobile?.paddingRight ?? padRight}
                  onChange={(value) => handleMobileLayoutChange('paddingRight', value || 0)}
                  min={0}
                  max={500}
                  step={10}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-slate mb-1">Снизу</label>
                <NumberInput
                  value={layout.mobile?.paddingBottom ?? padBottom}
                  onChange={(value) => handleMobileLayoutChange('paddingBottom', value || 0)}
                  min={0}
                  max={500}
                  step={10}
                  placeholder={`${layout.paddingBottom}`}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-slate mb-1">Слева</label>
                <NumberInput
                  value={layout.mobile?.paddingLeft ?? padLeft}
                  onChange={(value) => handleMobileLayoutChange('paddingLeft', value || 0)}
                  min={0}
                  max={500}
                  step={10}
                  className="w-full"
                />
              </div>
            </div>
            <p className="text-xs text-slate mt-2">Пустые поля используют десктоп значения</p>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate mb-1">Сверху</label>
                <NumberInput
                  value={padTop}
                  onChange={(value) => {
                    const p = [value || 0, padRight, padBottom, padLeft]
                    handleLayoutChange('padding', p)
                  }}
                  min={0}
                  max={500}
                  step={10}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-slate mb-1">Справа</label>
                <NumberInput
                  value={padRight}
                  onChange={(value) => {
                    const p = [padTop, value || 0, padBottom, padLeft]
                    handleLayoutChange('padding', p)
                  }}
                  min={0}
                  max={500}
                  step={10}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-slate mb-1">Снизу</label>
                <NumberInput
                  value={padBottom}
                  onChange={(value) => {
                    const p = [padTop, padRight, value || 0, padLeft]
                    handleLayoutChange('padding', p)
                  }}
                  min={0}
                  max={500}
                  step={10}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs text-slate mb-1">Слева</label>
                <NumberInput
                  value={padLeft}
                  onChange={(value) => {
                    const p = [padTop, padRight, padBottom, value || 0]
                    handleLayoutChange('padding', p)
                  }}
                  min={0}
                  max={500}
                  step={10}
                  className="w-full"
                />
              </div>
            </div>
            <p className="text-xs text-slate mt-2">Все значения в пикселях</p>
          </>
        )}
      </div>

      {/* Высота блока */}
      <div>
        <h4 className="text-sm font-semibold text-slate mb-3">
          ВЫСОТА БЛОКА {isMobile && <span className="text-blue-500">(Мобильная)</span>}
        </h4>
        {isMobile ? (
          <>
            <div className="flex flex-wrap gap-2 mb-3">
              <button
                onClick={() => handleMobileLayoutChange('minHeight', undefined)}
                className="px-3 py-1.5 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
                title="Убрать мобильную высоту и использовать десктоп"
              >
                Авто (как на десктопе)
              </button>
              <button
                onClick={() => handleMobileLayoutChange('minHeight', 800)}
                className="px-3 py-1.5 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
              >
                800px
              </button>
              <button
                onClick={() => handleMobileLayoutChange('minHeight', 600)}
                className="px-3 py-1.5 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
              >
                600px
              </button>
              <button
                onClick={() => handleMobileLayoutChange('minHeight', 400)}
                className="px-3 py-1.5 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
              >
                400px
              </button>
            </div>
            <div className="flex gap-2 mb-3">
              <NumberInput
                value={layout.mobile?.minHeight || 0}
                onChange={(value) => handleMobileLayoutChange('minHeight', value || undefined)}
                min={0}
                max={2000}
                step={50}
                placeholder={`Авто (как на десктопе: ${layout.minHeight || 'авто'})`}
                className="flex-1"
              />
              <span className="px-3 py-2 border border-light-gray rounded-lg text-sm bg-gray-50">px</span>
            </div>
            <p className="text-xs text-slate mb-2">
              Оставьте пустым чтобы использовать настройки с десктопа
            </p>
          </>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mb-3">
              <button
                onClick={() => {
                  handleLayoutChange('minHeight', 100)
                  handleLayoutChange('heightUnit', 'vh')
                }}
                className="px-3 py-1.5 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
                title="100vh"
              >
                100vh
              </button>
              <button
                onClick={() => {
                  handleLayoutChange('minHeight', 50)
                  handleLayoutChange('heightUnit', 'vh')
                }}
                className="px-3 py-1.5 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
                title="50vh"
              >
                50vh
              </button>
              <button
                onClick={() => {
                  handleLayoutChange('minHeight', 800)
                  handleLayoutChange('heightUnit', 'px')
                }}
                className="px-3 py-1.5 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
              >
                800px
              </button>
              <button
                onClick={() => {
                  handleLayoutChange('minHeight', 600)
                  handleLayoutChange('heightUnit', 'px')
                }}
                className="px-3 py-1.5 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
              >
                600px
              </button>
              <button
                onClick={() => handleLayoutChange('heightUnit', 'auto')}
                className="px-3 py-1.5 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
                title="Высота по контенту"
              >
                auto
              </button>
            </div>
            <div className="flex gap-2 mb-3">
              <NumberInput
                value={layout.minHeight ?? 600}
                onChange={(value) => handleLayoutChange('minHeight', value ?? 600)}
                min={0}
                max={2000}
                step={50}
                placeholder="600"
                className="flex-1"
              />
              <select
                value={layout.heightUnit || 'auto'}
                onChange={(e) => handleLayoutChange('heightUnit', e.target.value)}
                className="px-3 py-2 border border-light-gray rounded-lg text-sm bg-white"
              >
                <option value="auto">auto</option>
                <option value="px">px</option>
                <option value="vh">vh</option>
              </select>
            </div>
          </>
        )}
        <p className="text-xs text-slate">
          Также можно изменять высоту перетаскиванием нижней границы блока
        </p>
      </div>

      {/* Быстрые пресеты */}
      <div>
        <h4 className="text-sm font-semibold text-slate mb-3">ПРЕСЕТЫ</h4>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              handleLayoutChange('contentWidth', 768)
              handleLayoutChange('contentWidthUnit', 'px')
            }}
            className="px-3 py-2 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
          >
            📝 Узкий (768px)
          </button>
          <button
            onClick={() => {
              handleLayoutChange('contentWidth', 1140)
              handleLayoutChange('contentWidthUnit', 'px')
            }}
            className="px-3 py-2 border border-pine/50 bg-pine/5 rounded-lg text-xs hover:bg-pine/10 transition"
          >
            📄 Стандарт (1140px)
          </button>
          <button
            onClick={() => {
              handleLayoutChange('contentWidth', 1440)
              handleLayoutChange('contentWidthUnit', 'px')
            }}
            className="px-3 py-2 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
          >
            🖼️ Широкий (1440px)
          </button>
          <button
            onClick={() => {
              handleLayoutChange('contentWidth', 100)
              handleLayoutChange('contentWidthUnit', 'vw')
            }}
            className="px-3 py-2 border border-light-gray rounded-lg text-xs hover:bg-light-gray transition"
          >
            🌐 Full Width
          </button>
        </div>
      </div>

      {/* Инфо */}
      <div className="bg-sky/10 border border-sky/20 rounded-lg p-4">
        <div className="flex gap-3">
          <NbIcon icon="info" className="text-sky mt-1" size={16} />
          <div className="text-xs text-night">
            <p className="font-medium mb-1">Норвежский стиль</p>
            <p className="text-slate">
              Используйте разную ширину для разных типов контента. Текст лучше смотрится на 768px, галереи — на full width.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// Компонент для настройки фона блока
function BlockBackgroundSettings({ layout, onLayoutChange }: { layout: any; onLayoutChange: any }) {
  const background = layout.background || { type: 'color', color: '#FFFFFF' }
  const resolveUrl = useAssetUrlResolver()

  const handleBackgroundChange = (field: string, value: any) => {
    // Проверяем что значение действительно изменилось
    if (background[field] === value) return
    
    const updatedBackground = { ...background, [field]: value }
    onLayoutChange('background', updatedBackground)
  }

  const handleGradientChange = (field: string, value: any) => {
    const gradient = background.gradient || {
      angle: 90,
      colorStart: '#293ACC',
      colorEnd: '#17E6E6',
      startOpacity: 50,
      endOpacity: 50
    }
    
    // Проверяем что значение действительно изменилось
    if (gradient[field] === value) return
    
    const updatedBackground = {
      ...background,
      gradient: { ...gradient, [field]: value }
    }
    onLayoutChange('background', updatedBackground)
  }

  return (
    <div>
      <h4 className="text-sm font-semibold text-slate mb-3">ФОН БЛОКА</h4>
      
      {/* Выбор типа фона - только иконки */}
      <div className="flex gap-1 mb-4 p-1 bg-light-gray rounded-lg">
        <button
          onClick={() => handleBackgroundChange('type', 'color')}
          className={`flex-1 h-10 rounded transition ${
            background.type === 'color' 
              ? 'bg-white shadow-sm text-pine' 
              : 'text-slate hover:text-night hover:bg-white/50'
          }`}
          title="Цвет фона"
        >
          <NbIcon icon="square" className="inline-block" size={18} />
        </button>
        <button
          onClick={() => handleBackgroundChange('type', 'image')}
          className={`flex-1 h-10 rounded transition ${
            background.type === 'image' 
              ? 'bg-white shadow-sm text-pine' 
              : 'text-slate hover:text-night hover:bg-white/50'
          }`}
          title="Изображение"
        >
          <NbIcon icon="image" className="inline-block" size={18} />
        </button>
        <button
          onClick={() => handleBackgroundChange('type', 'gradient')}
          className={`flex-1 h-10 rounded transition ${
            background.type === 'gradient' 
              ? 'bg-white shadow-sm text-pine' 
              : 'text-slate hover:text-night hover:bg-white/50'
          }`}
          title="Градиент"
        >
          <NbIcon icon="droplet" className="inline-block" size={18} />
        </button>
        <button
          onClick={() => handleBackgroundChange('type', 'video')}
          className={`flex-1 h-10 rounded transition ${
            background.type === 'video' 
              ? 'bg-white shadow-sm text-pine' 
              : 'text-slate hover:text-night hover:bg-white/50'
          }`}
          title="Видео фон"
        >
          <NbIcon icon="play" className="inline-block" size={18} />
        </button>
      </div>

      {/* Настройки для цвета */}
      {background.type === 'color' && (
        <div>
          <label className="block text-xs text-slate mb-2">Цвет фона</label>
          <ColorInput
            value={background.color || '#FFFFFF'}
            onChange={(color) => handleBackgroundChange('color', color)}
          />
        </div>
      )}

      {/* Настройки для изображения */}
      {background.type === 'image' && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate mb-2">Изображение фона</label>
            <div className="flex gap-2">
              {background.image && (
                <div className="w-12 h-10 rounded border border-light-gray overflow-hidden">
                  <img src={resolveUrl(background.image) || 'https://via.placeholder.com/120x100?text=Loading'} alt="Превью фонового изображения" className="w-full h-full object-cover" />
                </div>
              )}
              <input
                type="text"
                value={background.image || ''}
                onChange={(e) => handleBackgroundChange('image', e.target.value)}
                className="flex-1 px-3 py-2 border border-light-gray rounded-lg text-sm"
                placeholder="URL изображения"
              />
              <button className="px-3 py-2 border border-light-gray rounded-lg hover:bg-light-gray transition">
                <NbIcon icon="sliders-horizontal" size={16} />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate mb-2">Фильтр фонового изображения</label>
            <select
              value={background.imageFilter || 'none'}
              onChange={(e) => handleBackgroundChange('imageFilter', e.target.value)}
              className="w-full px-3 py-2 border border-light-gray rounded-lg text-sm bg-white"
            >
              <option value="none">Сплошная заливка</option>
              <option value="darken">Затемнение</option>
              <option value="lighten">Осветление</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate mb-2">Цвет фильтра</label>
            <div className="flex gap-2 items-center">
              <ColorInput
                value="#000000"
                onChange={() => {}}
                className="flex-1"
              />
              <NumberInput
                value={background.imageOpacity || 100}
                onChange={(value) => handleBackgroundChange('imageOpacity', value)}
                min={0}
                max={100}
                step={5}
                className="w-20"
              />
              <span className="px-3 py-2 border border-light-gray rounded-lg text-sm bg-gray-50 flex items-center">%</span>
            </div>
          </div>
        </div>
      )}

      {/* Настройки для градиента */}
      {background.type === 'gradient' && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate mb-2">Наклон градиента: {background.gradient?.angle || 90}°</label>
            <NumberInput
              value={background.gradient?.angle || 90}
              onChange={(value) => handleGradientChange('angle', value)}
              min={0}
              max={360}
              step={1}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs text-slate mb-2">Цвет начала градиента</label>
            <div className="flex gap-2 items-center">
              <ColorInput
                value={background.gradient?.colorStart || '#293ACC'}
                onChange={(value) => handleGradientChange('colorStart', value)}
                className="flex-1"
              />
              <NumberInput
                value={background.gradient?.startOpacity || 50}
                onChange={(value) => handleGradientChange('startOpacity', value)}
                min={0}
                max={100}
                step={5}
                className="w-20"
              />
              <span className="px-3 py-2 border border-light-gray rounded-lg text-sm bg-gray-50 flex items-center">%</span>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate mb-2">Цвет конца градиента</label>
            <div className="flex gap-2 items-center">
              <ColorInput
                value={background.gradient?.colorEnd || '#17E6E6'}
                onChange={(value) => handleGradientChange('colorEnd', value)}
                className="flex-1"
              />
              <NumberInput
                value={background.gradient?.endOpacity || 50}
                onChange={(value) => handleGradientChange('endOpacity', value)}
                min={0}
                max={100}
                step={5}
                className="w-20"
              />
              <span className="px-3 py-2 border border-light-gray rounded-lg text-sm bg-gray-50 flex items-center">%</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// NOTE: сейчас панель фона не подключена в UI, но оставляем код для будущей интеграции
void BlockBackgroundSettings
