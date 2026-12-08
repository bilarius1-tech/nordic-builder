import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { blockRegistry } from '@core/BlockRegistry'
import { SectionBackgroundMediaFrame } from '@/blocks/_shared/SectionBackgroundMediaFrame'
import type { BlockMeta } from '@/types'
import { SchemaBasedSettings } from '@components/SchemaBasedSettings'
import { useAdminStore } from '@store/adminStore'
import type { AdminStateV1 } from '@utils/adminApi'
import { adminApiUploadPreview } from '@utils/adminApi'
import html2canvas from 'html2canvas'
import { authApiMe, authLoginUrl, authApiLogout, authApiUsersList, authApiSeedDemoUsers } from '@utils/authApi'
import { getPageContentSchemaDef, isEmptyObject, listPageContentSchemaDefs, suggestPageContentTypeByPath } from '@/admin/pageContentSchemas'
import DevlogRichEditor from '@components/Admin/DevlogRichEditor'
import WpAdminLayout from '@components/Admin/WpAdminLayout'
import BlockCategoryPickerModal from '@components/Admin/BlockCategoryPickerModal'
import TelegramBotSettingsPanel from '@components/Admin/TelegramBotSettingsPanel'
import GigaChatSettingsPanel from '@components/Admin/GigaChatSettingsPanel'
import NbIcon from '@components/UI/NbIcon'
import { getUiCategoriesFromBlocks } from '@core/blockCategories'
import { ensureUniqueSlug, slugFromTitle } from '@utils/slug'
import { fetchAdminStatePublic } from '@utils/adminStatePublic'

type Tab = 'blocks' | 'project' | 'telegram' | 'ai' | 'site' | 'devlog' | 'users'

type BlockFilter = 'all' | 'visible' | 'hidden' | 'new' | 'popular'

function nowId(prefix: string) {
  return `${prefix}-${Math.random().toString(16).slice(2, 8)}-${Date.now()}`
}

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('blocks')
  const [knownBlocks, setKnownBlocks] = useState<BlockMeta[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<BlockFilter>('all')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState(false)
  const [selectedBlockIds, setSelectedBlockIds] = useState<Record<string, boolean>>({})
  const [bulkAction, setBulkAction] = useState<string>('')
  const [expandedBlockId, setExpandedBlockId] = useState<string | null>(null)
  const [previewModal, setPreviewModal] = useState<null | { id: string; title: string; src: string }>(null)
  const [autoPreviewBlockId, setAutoPreviewBlockId] = useState<string | null>(null)
  const [isCapturing, setIsCapturing] = useState(false)
  const [serverMode, setServerMode] = useState<'api' | 'static'>('api')
  const [meLoading, setMeLoading] = useState(true)
  const [isAdminUser, setIsAdminUser] = useState(false)
  const [autoQueue, setAutoQueue] = useState<string[]>([])

  const [devlogSearch, setDevlogSearch] = useState('')
  const [devlogFilter, setDevlogFilter] = useState<'all' | 'published' | 'draft' | 'trash'>('all')
  const [selectedPostIds, setSelectedPostIds] = useState<Record<string, boolean>>({})
  const [devlogBulkAction, setDevlogBulkAction] = useState<string>('')
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null)
  const [devlogPage, setDevlogPage] = useState(1)
  const [devlogPerPage, setDevlogPerPage] = useState(20)
  const [autoQueueTotal, setAutoQueueTotal] = useState(0)
  const [autoQueueDone, setAutoQueueDone] = useState(0)

  const [usersLoading, setUsersLoading] = useState(false)
  const [usersError, setUsersError] = useState<string | null>(null)
  const [usersPage, setUsersPage] = useState(1)
  const [usersLimit] = useState(25)
  const [usersTotal, setUsersTotal] = useState(0)
  const [usersRows, setUsersRows] = useState<Array<any>>([])

  const {
    state,
    lastError,
    bootstrapFromPublic,
    hydrateFromServer,
    saveToServer,
    isLoading,
    patchBlock,
    deleteBlock,
    setProjectDefaults,
    setSiteGlobalSeo,
    upsertSitePage,
    setSitePageContent,
    deleteSitePage,
    upsertPost,
    deletePost,
  } = useAdminStore()

  const stateKey = useMemo(() => JSON.stringify(state), [state])
  const lastSavedKeyRef = useRef<string>('')
  const [lastSaveOkAt, setLastSaveOkAt] = useState<string | null>(null)
  const [publicUpdatedAt, setPublicUpdatedAt] = useState<string | null>(null)
  const [publicCheckedAt, setPublicCheckedAt] = useState<string | null>(null)
  const [publicCheckError, setPublicCheckError] = useState<string | null>(null)

  const [newSitePath, setNewSitePath] = useState('')

  useEffect(() => {
    setDevlogPage(1)
  }, [devlogSearch, devlogFilter, devlogPerPage])

  const seedStandardSitePages = () => {
    // Public pages
    upsertSitePage('/', {
      contentType: 'landing',
      title: 'Nordic Builder — конструктор сайтов',
      description: 'Создавайте быстрые SEO‑friendly сайты без кода и экспортируйте в ZIP. Скандинавский стиль, чистый HTML/CSS, ваш хостинг.',
      keywords: 'конструктор сайтов, сайт без кода, статический сайт, seo, экспорт в zip',
      content: {
        heroTitle: 'Nordic Builder',
        heroSubtitle: 'Редактор статических сайтов. Экспортируйте чистый HTML/CSS и размещайте где угодно.',
        primaryCtaLabel: 'Начать бесплатно',
        primaryCtaHref: '/editor',
        secondaryCtaLabel: 'Узнать больше',
        secondaryCtaHref: '#features',
        featuresTitle: 'Преимущества',
        featuresSubtitle: 'Главная идея: вы получаете быстрый редактор и чистый статический сайт, который можно разместить где угодно.',
        featureCards: [
          { iconClass: 'fas fa-feather', title: 'Лёгкий код', text: 'Экспорт — статический HTML/CSS, без лишней “магии” и тяжёлых рантаймов.' },
          { iconClass: 'fas fa-server', title: 'Ваш хостинг', text: 'Сайт не привязан к платформе: выгрузили ZIP → загрузили на свой сервер.' },
          { iconClass: 'fas fa-bolt', title: 'Скорость', text: 'Быстро редактировать и быстро отдавать: меньше кода — больше пользы.' },
          { iconClass: 'fas fa-file-arrow-down', title: 'Локальное хранение', text: 'Проект — это файл. Его можно переносить, бэкапить и хранить у себя.' },
          { iconClass: 'fas fa-magnifying-glass', title: 'SEO + AI‑доступность', text: 'Семантика, мета‑теги и чистая структура страниц: проще индексировать и понимать контент.' },
          { iconClass: 'fas fa-layer-group', title: 'Оверлеи', text: 'Cookie bar и плавающие кнопки — настраиваются и работают в экспорте.' },
          { iconClass: 'fas fa-calculator', title: 'Калькуляторы', text: 'Готовые калькуляторы (лестницы, универсальный, смета) — в редакторе и в экспорте.' },
          { iconClass: 'fas fa-icons', title: 'Фавикон уже продуман', text: 'Не нужно искать размеры и форматы: фавиконы и webmanifest уже есть и настраиваются.' },
          { iconClass: 'fas fa-palette', title: 'Глобальная дизайн‑система', text: 'Единые стили кнопок и цветов: всё выглядит одинаково аккуратно, без “бардака”.' },
        ],
      },
    })
    upsertSitePage('/blog', {
      contentType: 'blogIndex',
      title: 'Блог — Nordic Builder',
      description: 'Заметки о разработке Nordic Builder: новые функции, изменения и планы.',
      keywords: 'блог, разработка, обновления, nordic builder',
      content: {
        h1: 'Блог разработки',
        subtitle: 'Короткие заметки о том, как развивается Nordic Builder.',
      },
    })
    upsertSitePage('/blog/:slug', {
      // For posts we usually take title/excerpt from devlog; keep SEO override optional.
      title: '',
      description: '',
      keywords: '',
    })

    // Static informational pages
    upsertSitePage('/docs', {
      title: 'Документация — Nordic Builder',
      description: 'Документация по редактору, блокам, экспорту и настройкам SEO.',
      keywords: 'документация, инструкция, экспорт, seo',
    })
    upsertSitePage('/poll', {
      title: 'Политика — Nordic Builder',
      description: 'Политика обработки персональных данных и юридическая информация.',
      keywords: 'политика, персональные данные, юридическая информация',
      noindex: true,
      nofollow: true,
    })

    // Private/service pages (default noindex)
    ;['/editor', '/account', '/admin', '/users', '/__block-previews', '/pro'].forEach((p) => {
      upsertSitePage(p, { noindex: true, nofollow: true })
    })

    toast.success('Страницы добавлены (SEO можно править ниже)')
  }

  useEffect(() => {
    void blockRegistry.loadAllBlockMetas().then(setKnownBlocks)
  }, [])

  useEffect(() => {
    // Подгружаем публичное состояние (оно же используется посетителями)
    void bootstrapFromPublic()
  }, [])

  useEffect(() => {
    let mounted = true
    setMeLoading(true)
    void authApiMe()
      .then((r) => {
        if (!mounted) return
        const ok = !!r.user && String(r.user.role) === 'admin'
        setIsAdminUser(ok)
        if (ok) {
          // Если пользователь admin — тянем актуальное состояние с сервера
          void hydrateFromServer().catch(() => {
            // если API недоступен — оставим публичное состояние
            setServerMode('static')
          })
        }
      })
      .catch(() => {
        if (!mounted) return
        setIsAdminUser(false)
      })
      .finally(() => {
        if (!mounted) return
        setMeLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [hydrateFromServer])

  useEffect(() => {
    if (tab !== 'users') return
    if (!isAdminUser) return

    let mounted = true
    setUsersLoading(true)
    setUsersError(null)

    const offset = Math.max(0, (usersPage - 1) * usersLimit)

    void authApiUsersList(usersLimit, offset)
      .then((r) => {
        if (!mounted) return
        setUsersRows(Array.isArray(r.users) ? r.users : [])
        setUsersTotal(typeof r.total === 'number' ? r.total : 0)
      })
      .catch((e: unknown) => {
        if (!mounted) return
        setUsersError(e instanceof Error ? e.message : 'unknown error')
      })
      .finally(() => {
        if (!mounted) return
        setUsersLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [tab, isAdminUser, usersPage, usersLimit])

  const blocksMerged = useMemo(() => {
    const admin = state?.blocks || {}
    return knownBlocks
      .map((b) => {
        const o = admin[b.id] || {}
        const merged: any = {
          ...b,
          name: String(o.name || b.name),
          description: o.description !== undefined ? String(o.description || '') : b.description,
          category: (o.category as any) || b.category,
          preview: String(o.previewUrl || b.preview || ''),
          hidden: !!(o.hidden || o.deleted),
          isNew: !!o.isNew,
          isPopular: !!o.isPopular,
        }
        return merged
      })
      .filter((b: any) => {
        if (!search.trim()) return true
        const q = search.trim().toLowerCase()
        return (
          String(b.id).toLowerCase().includes(q) ||
          String(b.name).toLowerCase().includes(q) ||
          String(b.description || '').toLowerCase().includes(q) ||
          String(b.category || '').toLowerCase().includes(q)
        )
      })
      .filter((b: any) => {
        switch (filter) {
          case 'visible':
            return !b.hidden
          case 'hidden':
            return !!b.hidden
          case 'new':
            return !!b.isNew && !b.hidden
          case 'popular':
            return !!b.isPopular && !b.hidden
          case 'all':
          default:
            return true
        }
      })
  }, [knownBlocks, state, search, filter])

  const uiCategories = useMemo(() => {
    return getUiCategoriesFromBlocks(blocksMerged as any, { faIcon: 'fa-layer-group' })
  }, [blocksMerged])

  const countsByCategory = useMemo(() => {
    const m: Record<string, number> = {}
    for (const b of blocksMerged as any[]) {
      const key = String(b.category || 'custom')
      m[key] = (m[key] || 0) + 1
    }
    return m
  }, [blocksMerged])

  const blocksFiltered = useMemo(() => {
    if (!selectedCategory) return blocksMerged as any[]
    return (blocksMerged as any[]).filter((b) => String(b.category || 'custom') === selectedCategory)
  }, [blocksMerged, selectedCategory])

  const selectedIdsList = useMemo(() => {
    return Object.entries(selectedBlockIds)
      .filter(([, v]) => !!v)
      .map(([k]) => k)
  }, [selectedBlockIds])

  const canSave = isAdminUser

  const devlogAutoSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const devlogAutoSaveSoon = () => {
    if (!canSave) return
    if (devlogAutoSaveRef.current) clearTimeout(devlogAutoSaveRef.current)
    devlogAutoSaveRef.current = setTimeout(() => {
      devlogAutoSaveRef.current = null
      void saveToServer()
        .then(() => {
          setServerMode('api')
          toast.success('Devlog: сохранено', { id: 'devlog-autosave', duration: 1200 })
        })
        .catch(() => {
          setServerMode('static')
          toast.error('Devlog: не удалось авто‑сохранить (нажмите «Сохранить»)', { id: 'devlog-autosave', duration: 4000 })
        })
    }, 600)
  }

  const patchMany = (blockIds: string[], patch: Partial<AdminStateV1['blocks'][string]>) => {
    for (const id of blockIds) patchBlock(id, patch)
  }

  const clearStatusesMany = (blockIds: string[]) => {
    for (const id of blockIds) patchBlock(id, { isNew: false, isPopular: false })
  }

  const startAutoPreviewQueue = (blockIds: string[], title?: string) => {
    if (serverMode !== 'api') {
      toast.error('Авто-скрин недоступен без серверного API')
      return
    }
    const ids = Array.from(new Set(blockIds)).filter(Boolean)
    if (!ids.length) return
    setAutoQueue(ids)
    setAutoQueueTotal(ids.length)
    setAutoQueueDone(0)
    setAutoPreviewBlockId(ids[0])
    if (title) toast.success(title)
  }

  const downloadJson = (obj: any, filename: string) => {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const doExportState = () => {
    downloadJson(state, 'admin-state.json')
    toast.success('Файл admin-state.json скачан')
  }

  const doImportState = async (file: File) => {
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as AdminStateV1
      if (!parsed || parsed.version !== 1) {
        toast.error('Неверный формат (ожидается version=1)')
        return
      }
      useAdminStore.setState({ state: parsed })
      toast.success('Импортировано')
    } catch {
      toast.error('Не удалось импортировать')
    }
  }

  const doSave = async () => {
    try {
      await saveToServer()
      setServerMode('api')
      setLastSaveOkAt(new Date().toISOString())
      lastSavedKeyRef.current = JSON.stringify(useAdminStore.getState().state)
      toast.success('Сохранено')

      // After save, verify that public /assets/nb-admin-state.json is updated.
      try {
        const pub = await fetchAdminStatePublic()
        setPublicUpdatedAt(pub?.updatedAt ? String((pub as any).updatedAt) : null)
        setPublicCheckedAt(new Date().toISOString())
        setPublicCheckError(null)
      } catch (e: any) {
        setPublicCheckError(String(e?.message || e || 'public_check_failed'))
        setPublicCheckedAt(new Date().toISOString())
      }
    } catch (e) {
      console.error(e)
      setServerMode('static')
      toast.error('Не удалось сохранить на сервер (офлайн-режим)')
      // Фоллбек: даём пользователю файл для ручной публикации.
      doExportState()
    }
  }

  const checkPublicState = async () => {
    try {
      const pub = await fetchAdminStatePublic()
      setPublicUpdatedAt(pub?.updatedAt ? String((pub as any).updatedAt) : null)
      setPublicCheckedAt(new Date().toISOString())
      setPublicCheckError(null)
    } catch (e: any) {
      setPublicCheckError(String(e?.message || e || 'public_check_failed'))
      setPublicCheckedAt(new Date().toISOString())
    }
  }

  useEffect(() => {
    // initialize dirty tracking after first load
    if (!lastSavedKeyRef.current) lastSavedKeyRef.current = stateKey
  }, [stateKey])

  useEffect(() => {
    if (!isAdminUser) return
    void checkPublicState()
    const t = setInterval(() => void checkPublicState(), 15000)
    return () => clearInterval(t)
  }, [isAdminUser])

  const readFileAsDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result || ''))
      r.onerror = () => reject(new Error('read_failed'))
      r.readAsDataURL(file)
    })

  const uploadPreview = async (blockId: string, dataUrl: string) => {
    if (serverMode !== 'api') {
      throw new Error('server_api_unavailable')
    }
    const url = await adminApiUploadPreview(blockId, dataUrl)
    patchBlock(blockId, { previewUrl: url })
    await saveToServer()
    return url
  }

  const addDemoDevlogPosts = () => {
    const today = new Date()
    const d = (daysAgo: number) => {
      const x = new Date(today)
      x.setDate(x.getDate() - daysAgo)
      return x.toISOString().slice(0, 10)
    }

    const posts: AdminStateV1['devlog'] = [
      {
        id: nowId('post'),
        slug: 'export-zip-fixed',
        title: 'Экспорт ZIP стал «как у взрослых»',
        date: d(0),
        published: true,
        excerpt: 'Починили экспорт: сайт скачивается со стилями, картинками и страницами — и открывается даже локально.',
        content:
          'Сегодня довели экспорт до состояния «скачал и загрузил на хостинг»:\n\n— В ZIP попадают CSS, публичные картинки и иконки.\n— Пути переписываются так, чтобы работало из подпапок и при открытии локально.\n— Убрали crossorigin в локальном режиме, из-за него у некоторых браузеров не применялись стили.',
      },
      {
        id: nowId('post'),
        slug: 'steps-blocks',
        title: 'Добавили 6 блоков «Этапы»',
        date: d(2),
        published: true,
        excerpt: 'Новая вкладка «Этапы» + 6 журнальных блоков: иконки, фото, аккуратные сетки и анимации.',
        content:
          'Собрали новую категорию «Этапы» и 6 блоков в одном стиле.\n\nФишки: адаптив, красивые карточки, hover‑zoom для иллюстраций и приятный reveal при прокрутке в редакторе.',
      },
      {
        id: nowId('post'),
        slug: 'real-previews',
        title: 'Настоящие превью блоков (как в проде)',
        date: d(5),
        published: true,
        excerpt: 'Теперь превью — это реальные скриншоты из прод-рендера, а не заглушки.',
        content:
          'Сделали сервисный маршрут превью и автоматическую генерацию скриншотов, чтобы карточки блоков выглядели одинаково у всех пользователей.',
      },
      {
        id: nowId('post'),
        slug: 'admin-roadmap',
        title: 'Делаем крутую админку /admin',
        date: d(7),
        published: true,
        excerpt: 'Полный контроль над библиотекой блоков, статусы (new/popular), SEO по умолчанию и дневник разработчика.',
        content:
          'Следующий большой этап — админка проекта.\n\nТам будет управление библиотекой блоков, загрузка/генерация превью и настройки проекта (SEO, аналитика, вебмастеры).',
      },
    ]

    for (const p of posts) upsertPost(p)
  }

  if (!canSave) {
    return (
      <div className="nb-admin min-h-screen flex items-center justify-center p-6">
        <div className="card w-full max-w-md">
          <div className="text-2xl font-semibold">Админка проекта</div>
          <div className="mt-1 text-sm" style={{ color: '#646970' }}>Доступ только для администратора</div>

          <div className="mt-6">
            {meLoading ? (
              <div style={{ color: '#646970' }}>Проверяю авторизацию…</div>
            ) : (
              <>
                <div style={{ color: '#646970' }}>
                  Войдите через Яндекс и убедитесь, что у аккаунта роль <span className="font-semibold" style={{ color: '#1d2327' }}>admin</span>.
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <a className="btn btn-primary" href={authLoginUrl()}>
                    Войти через Яндекс
                  </a>
                  <a className="btn btn-secondary" href="/account">
                    Открыть кабинет
                  </a>
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      void authApiLogout().finally(() => window.location.reload())
                    }}
                  >
                    Выйти
                  </button>
                </div>

                <div className="mt-4 text-[12px]" style={{ color: '#646970' }}>
                  Если вы точно админ, а тут всё равно нет доступа — обновите страницу (Ctrl+F5).
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="nb-admin">
      <WpAdminLayout
        brand={{ title: 'Nordic Builder', subtitle: serverMode === 'api' ? 'Admin API: online' : 'Static mode' }}
        tab={tab}
        nav={[
          { key: 'blocks', label: 'Блоки', iconClass: 'fas fa-cubes' },
          { key: 'project', label: 'Проект', iconClass: 'fas fa-sliders-h' },
          { key: 'telegram', label: 'Telegram', iconClass: 'fab fa-telegram-plane' },
          { key: 'ai', label: 'AI (GigaChat)', iconClass: 'fas fa-robot' },
          { key: 'site', label: 'Сайт (SEO)', iconClass: 'fas fa-globe' },
          { key: 'devlog', label: 'Devlog', iconClass: 'fas fa-pen-nib' },
          { key: 'users', label: 'Пользователи', iconClass: 'fas fa-users' },
        ]}
        onTabChange={setTab}
        rightActions={
          <>
            <div className="flex flex-col items-end gap-1">
              <button className="btn btn-primary" onClick={() => void doSave()} disabled={isLoading} title="Сохранить изменения на сервер">
                {isLoading ? 'Сохраняю…' : 'Сохранить'}
              </button>

              {isAdminUser ? (
                <div className="text-[11px] leading-tight" style={{ color: '#646970' }}>
                  {(() => {
                    const dirty = stateKey !== lastSavedKeyRef.current
                    const localUpdatedAt = String((state as any)?.updatedAt || '')
                    const pubUpdatedAt = String(publicUpdatedAt || '')
                    const isPublishedOk = !!localUpdatedAt && !!pubUpdatedAt && pubUpdatedAt >= localUpdatedAt

                    return (
                      <div className="flex items-center gap-2">
                        <span title={dirty ? 'Есть несохранённые изменения' : 'Изменения сохранены (локально совпадает с последним сохранением)'}>
                          <span className={dirty ? 'text-amber-600' : 'text-pine'}>{dirty ? '●' : '●'}</span> {dirty ? 'Есть изменения' : 'Без изменений'}
                        </span>

                        <span title={lastSaveOkAt ? `Последнее сохранение: ${lastSaveOkAt}` : 'Ещё не сохраняли в этой сессии'}>
                          <span className={lastSaveOkAt ? 'text-pine' : 'text-slate'}>●</span> {lastSaveOkAt ? 'Сохранено' : 'Не сохраняли'}
                        </span>

                        <span
                          title={
                            publicCheckError
                              ? `Проверка публичного состояния не удалась: ${publicCheckError}`
                              : publicUpdatedAt
                                ? `Публичный updatedAt: ${publicUpdatedAt}${publicCheckedAt ? ` (проверено: ${publicCheckedAt})` : ''}`
                                : 'Публичный updatedAt неизвестен'
                          }
                        >
                          <span className={publicCheckError ? 'text-red-600' : isPublishedOk ? 'text-pine' : 'text-red-600'}>●</span>{' '}
                          {publicCheckError ? 'Публично: ошибка' : isPublishedOk ? 'Публично: ок' : 'Публично: не обновлено'}
                        </span>

                        <button
                          type="button"
                          className="underline"
                          style={{ color: '#2271b1' }}
                          onClick={() => void checkPublicState()}
                          title="Проверить, что /assets/nb-admin-state.json обновлён"
                        >
                          Проверить
                        </button>
                      </div>
                    )
                  })()}
                </div>
              ) : null}
            </div>
            <a className="btn btn-secondary" href="/__proto" target="_blank" rel="noopener noreferrer" title="Открыть витрину прототипов (/__proto)">
              PROTO
            </a>
            <button className="btn btn-secondary" onClick={doExportState} title="Скачать состояние">
              Экспорт
            </button>
            <label className="btn btn-secondary cursor-pointer" title="Импортировать состояние из JSON">
              Импорт
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void doImportState(f)
                }}
              />
            </label>
            <button
              className="btn btn-secondary"
              onClick={() => {
                void authApiLogout().finally(() => {
                  window.location.href = '/'
                })
              }}
            >
              Выйти
            </button>
          </>
        }
        notices={
          lastError ? (
            <div className="nb-admin-notice is-error">
              <div className="font-semibold">Ошибка</div>
              <div className="mt-1">{lastError}</div>
            </div>
          ) : null
        }
      >
        {tab === 'blocks' ? (
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="text-lg font-heading font-bold text-night">Библиотека блоков</div>
              <div className="flex items-center gap-2">
                <button type="button" className="btn btn-secondary" onClick={() => setIsCategoryPickerOpen(true)}>
                  <NbIcon icon="fa-filter" className="w-4 h-4 mr-2 inline-block" />Категории
                </button>
                <div className="hidden md:block text-sm" style={{ color: '#646970' }}>
                  {selectedCategory ? `Фильтр: ${selectedCategory}` : 'Все категории'}
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  ['all', 'Все'],
                  ['visible', 'Видимые'],
                  ['hidden', 'Скрытые'],
                  ['new', 'NEW'],
                  ['popular', 'POPULAR'],
                ] as Array<[BlockFilter, string]>
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  className={
                    `px-3 py-1.5 rounded-full text-xs border transition ` +
                    (filter === k ? 'border-night bg-night text-white' : 'border-light-gray bg-white text-night hover:bg-light-gray/30')
                  }
                  onClick={() => setFilter(k)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-5 card p-0 overflow-hidden">
              {/* Sticky toolbar */}
              <div className="sticky top-0 z-10 bg-white border-b" style={{ borderColor: '#c3c4c7' }}>
                <div className="px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
                  <div className="flex items-center gap-2 min-w-[280px]">
                    <div className="relative w-full max-w-md">
                      <NbIcon
                        icon="fa-search"
                        className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                        style={{ color: '#646970' }}
                      />
                      <input
                        className="w-full pl-9 pr-8 py-2 border rounded text-sm"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Поиск по id/названию/описанию…"
                      />
                      {search ? (
                        <button
                          type="button"
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate hover:text-night"
                          onClick={() => setSearch('')}
                          title="Очистить"
                        >
                          <NbIcon icon="fa-times-circle" className="w-4 h-4" />
                        </button>
                      ) : null}
                    </div>

                    <button type="button" className="btn btn-secondary" onClick={() => setIsCategoryPickerOpen(true)}>
                      <NbIcon icon="fa-layer-group" className="w-4 h-4 mr-2 inline-block" />
                      {selectedCategory ? selectedCategory : 'Категории'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 justify-end">
                    <div className="text-xs" style={{ color: '#646970' }}>
                      Показано: {blocksFiltered.length} / {blocksMerged.length}
                    </div>
                    <select className="px-2 py-2 border rounded text-sm" value={bulkAction} onChange={(e) => setBulkAction(e.target.value)}>
                      <option value="">Bulk действия…</option>
                      <option value="hide">Скрыть</option>
                      <option value="show">Показать</option>
                      <option value="delete">Удалить</option>
                      <option value="restore">Восстановить</option>
                      <option value="clear-status">Сброс NEW/POPULAR</option>
                      <option value="mark-new">Пометить NEW</option>
                      <option value="mark-popular">Пометить POPULAR</option>
                      <option value="auto-preview">Авто-скрин</option>
                    </select>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={!bulkAction || !selectedIdsList.length}
                      onClick={() => {
                        const ids = selectedIdsList
                        if (!ids.length) return
                        switch (bulkAction) {
                          case 'hide':
                            patchMany(ids, { hidden: true })
                            toast.success(`Скрыто: ${ids.length}`)
                            break
                          case 'show':
                            patchMany(ids, { hidden: false, deleted: false })
                            toast.success(`Показано: ${ids.length}`)
                            break
                          case 'delete':
                            if (!window.confirm(`Удалить выбранные блоки (${ids.length})?`)) return
                            for (const id of ids) deleteBlock(id)
                            toast.success(`Удалено: ${ids.length}`)
                            break
                          case 'restore':
                            patchMany(ids, { deleted: false, hidden: false })
                            toast.success(`Восстановлено: ${ids.length}`)
                            break
                          case 'clear-status':
                            clearStatusesMany(ids)
                            toast.success(`Сброшено: ${ids.length}`)
                            break
                          case 'mark-new':
                            patchMany(ids, { isNew: true })
                            toast.success(`NEW: ${ids.length}`)
                            break
                          case 'mark-popular':
                            patchMany(ids, { isPopular: true })
                            toast.success(`POPULAR: ${ids.length}`)
                            break
                          case 'auto-preview':
                            startAutoPreviewQueue(ids, `Авто-скрин: ${ids.length}`)
                            break
                          default:
                            break
                        }
                      }}
                    >
                      Применить
                    </button>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs" style={{ color: '#646970', background: '#f6f7f7' }}>
                      <th className="py-2 px-3 w-[44px]">
                        <input
                          type="checkbox"
                          aria-label="Выбрать все"
                          checked={
                            !!blocksFiltered.length &&
                            blocksFiltered.every((b: any) => !!selectedBlockIds[String(b.id)])
                          }
                          onChange={(e) => {
                            const checked = e.target.checked
                            setSelectedBlockIds((prev) => {
                              const next = { ...prev }
                              if (!checked) {
                                for (const b of blocksFiltered as any[]) delete next[String(b.id)]
                                return next
                              }
                              for (const b of blocksFiltered as any[]) next[String(b.id)] = true
                              return next
                            })
                          }}
                        />
                      </th>
                      <th className="py-2 px-3 w-[92px]">Превью</th>
                      <th className="py-2 px-3">Блок</th>
                      <th className="py-2 px-3 w-[180px]">Категория</th>
                      <th className="py-2 px-3 w-[180px]">Статусы</th>
                      <th className="py-2 px-3 w-[150px]">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {blocksFiltered.map((b: any) => {
                      const id = String(b.id)
                      const isDeleted = !!state.blocks?.[id]?.deleted
                      const isExpanded = expandedBlockId === id
                      const effectiveCategory = String(b.category || 'custom')
                      return (
                        <Fragment key={id}>
                          <tr key={id} className="border-b" style={{ borderColor: '#c3c4c7' }}>
                            <td className="py-2 px-3 align-top">
                              <input
                                type="checkbox"
                                checked={!!selectedBlockIds[id]}
                                onChange={(e) => {
                                  const checked = e.target.checked
                                  setSelectedBlockIds((prev) => ({ ...prev, [id]: checked }))
                                }}
                                aria-label={`Выбрать ${id}`}
                              />
                            </td>
                            <td className="py-2 px-3">
                              {b.preview ? (
                                <button
                                  type="button"
                                  className="nb-previewThumb"
                                  onClick={() =>
                                    setPreviewModal({
                                      id,
                                      title: String(b.name || id),
                                      src: String(b.preview),
                                    })
                                  }
                                  aria-label={`Открыть превью ${id}`}
                                >
                                  <img src={String(b.preview)} alt={String(b.name || id)} loading="lazy" />
                                </button>
                              ) : (
                                <div className="w-[72px] h-[48px] rounded overflow-hidden border" style={{ borderColor: '#c3c4c7', background: '#f6f7f7' }}>
                                  <div className="w-full h-full flex items-center justify-center text-xs" style={{ color: '#646970' }}>
                                    —
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-3">
                              <div className="flex items-start gap-2">
                                <button
                                  type="button"
                                  className="btn btn-secondary px-2"
                                  onClick={() => setExpandedBlockId((cur) => (cur === id ? null : id))}
                                  title={isExpanded ? 'Свернуть' : 'Редактировать'}
                                >
                                  <NbIcon icon={isExpanded ? 'fa-chevron-up' : 'fa-chevron-down'} className="w-4 h-4" />
                                </button>

                                <div className="min-w-0 flex-1">
                                  <input
                                    className="w-full px-2 py-1 border rounded text-sm"
                                    value={String(state.blocks?.[id]?.name ?? '')}
                                    onChange={(e) => patchBlock(id, { name: e.target.value })}
                                    placeholder={String(b.name || id)}
                                  />
                                  <div className="mt-1 text-xs font-mono" style={{ color: '#646970' }}>
                                    {id}
                                  </div>

                                  <div className="nb-rowActions mt-1 text-xs">
                                    <button
                                      type="button"
                                      className="nb-rowAction"
                                      onClick={() => setExpandedBlockId((cur) => (cur === id ? null : id))}
                                    >
                                      {isExpanded ? 'Свернуть' : 'Edit'}
                                    </button>
                                    <span className="nb-rowActionSep">|</span>
                                    {b.preview ? (
                                      <button
                                        type="button"
                                        className="nb-rowAction"
                                        onClick={() =>
                                          setPreviewModal({
                                            id,
                                            title: String(b.name || id),
                                            src: String(b.preview),
                                          })
                                        }
                                      >
                                        Preview
                                      </button>
                                    ) : (
                                      <span className="nb-rowActionMuted">Preview</span>
                                    )}
                                    <span className="nb-rowActionSep">|</span>
                                    <button
                                      type="button"
                                      className={"nb-rowAction " + (isDeleted ? '' : 'is-danger')}
                                      onClick={() => {
                                        if (isDeleted) patchBlock(id, { deleted: false, hidden: false })
                                        else deleteBlock(id)
                                      }}
                                    >
                                      {isDeleted ? 'Restore' : 'Trash'}
                                    </button>
                                  </div>

                                  {b.description ? (
                                    <div className="mt-1 text-xs line-clamp-2" style={{ color: '#646970' }}>
                                      {String(b.description)}
                                    </div>
                                  ) : null}
                                </div>
                              </div>
                            </td>
                            <td className="py-2 px-3 align-top">
                              <select
                                className="w-full px-2 py-2 border rounded text-sm bg-white"
                                value={String(state.blocks?.[id]?.category ?? effectiveCategory)}
                                onChange={(e) => patchBlock(id, { category: e.target.value })}
                              >
                                {uiCategories.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2 px-3 align-top">
                              <div className="flex flex-col gap-2">
                                <label className="text-xs flex items-center gap-2">
                                  <input type="checkbox" checked={!!b.hidden} onChange={(e) => patchBlock(id, { hidden: e.target.checked })} />
                                  <span>Скрыт</span>
                                </label>
                                <label className="text-xs flex items-center gap-2">
                                  <input type="checkbox" checked={!!b.isNew} onChange={(e) => patchBlock(id, { isNew: e.target.checked })} />
                                  <span>NEW</span>
                                </label>
                                <label className="text-xs flex items-center gap-2">
                                  <input type="checkbox" checked={!!b.isPopular} onChange={(e) => patchBlock(id, { isPopular: e.target.checked })} />
                                  <span>POPULAR</span>
                                </label>
                              </div>
                            </td>
                            <td className="py-2 px-3 align-top">
                              <div className="flex flex-wrap gap-2">
                                {isDeleted ? (
                                  <button type="button" className="btn btn-secondary" onClick={() => patchBlock(id, { deleted: false, hidden: false })}>
                                    Восстановить
                                  </button>
                                ) : (
                                  <button type="button" className="btn btn-secondary" onClick={() => deleteBlock(id)}>
                                    Удалить
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className={"btn btn-secondary " + (serverMode !== 'api' ? 'opacity-60 cursor-not-allowed' : '')}
                                  onClick={() => startAutoPreviewQueue([id])}
                                  disabled={serverMode !== 'api'}
                                  title={serverMode !== 'api' ? 'Недоступно без серверного API' : 'Сделать превью'}
                                >
                                  Авто-скрин
                                </button>
                              </div>
                            </td>
                          </tr>

                          {isExpanded ? (
                            <tr key={`${id}:edit`} className="border-b" style={{ borderColor: '#c3c4c7', background: '#fff' }}>
                              <td colSpan={6} className="px-3 py-4">
                                <div className="grid md:grid-cols-2 gap-4">
                                  <div className="md:col-span-2">
                                    <label className="text-xs font-semibold" style={{ color: '#646970' }}>Описание</label>
                                    <textarea
                                      className="mt-1 w-full px-3 py-2 border rounded text-sm min-h-[84px]"
                                      value={String(state.blocks?.[id]?.description ?? '')}
                                      onChange={(e) => patchBlock(id, { description: e.target.value })}
                                      placeholder={String(b.description || '')}
                                    />
                                  </div>

                                  <div>
                                    <label className="text-xs font-semibold" style={{ color: '#646970' }}>Превью override URL</label>
                                    <input
                                      className="mt-1 w-full px-3 py-2 border rounded text-sm"
                                      value={String(state.blocks?.[id]?.previewUrl ?? '')}
                                      onChange={(e) => patchBlock(id, { previewUrl: e.target.value })}
                                      placeholder={`/screenshots/${id}.jpg`}
                                    />
                                    <div className="mt-2 text-xs" style={{ color: '#646970' }}>
                                      {state.blocks?.[id]?.previewUrl
                                        ? 'Используется override (будет применён после “Сохранить”).'
                                        : `По умолчанию: /screenshots/${id}.jpg`}
                                    </div>

                                    {state.blocks?.[id]?.previewUrl ? (
                                      <button type="button" className="mt-2 btn btn-secondary" onClick={() => patchBlock(id, { previewUrl: '' })}>
                                        Сбросить override
                                      </button>
                                    ) : null}
                                  </div>

                                  <div>
                                    <label className="text-xs font-semibold" style={{ color: '#646970' }}>Загрузка превью</label>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      <button
                                        type="button"
                                        className={"btn btn-secondary " + (serverMode !== 'api' ? 'opacity-60 cursor-not-allowed' : '')}
                                        onClick={() => startAutoPreviewQueue([id])}
                                        disabled={serverMode !== 'api'}
                                      >
                                        Авто-скрин
                                      </button>
                                      <label
                                        className={
                                          'btn btn-secondary cursor-pointer ' +
                                          (serverMode !== 'api' ? 'opacity-60 cursor-not-allowed pointer-events-none' : '')
                                        }
                                        title={serverMode !== 'api' ? 'Недоступно без серверного API' : 'Загрузить картинку превью'}
                                      >
                                        Загрузить
                                        <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          onChange={(e) => {
                                            const f = e.target.files?.[0]
                                            if (!f) return
                                            void (async () => {
                                              try {
                                                const dataUrl = await readFileAsDataUrl(f)
                                                await uploadPreview(id, dataUrl)
                                                toast.success('Превью обновлено')
                                              } catch (err) {
                                                console.error(err)
                                                toast.error('Не удалось загрузить превью')
                                              } finally {
                                                e.currentTarget.value = ''
                                              }
                                            })()
                                          }}
                                        />
                                      </label>
                                    </div>
                                    <div className="mt-2 text-[12px]" style={{ color: '#646970' }}>
                                      {serverMode === 'api'
                                        ? 'Авто-скрин рендерит блок и делает скриншот через html2canvas.'
                                        : 'Серверный API недоступен — включите PHP API для загрузки превью.'}
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          ) : null}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 text-sm text-slate">
              {serverMode === 'api'
                ? 'Публикация для всех пользователей: нажмите «Сохранить» — редактор/галерея/лендинг/блог подтянут изменения автоматически.'
                : 'Офлайн-режим: при нажатии «Сохранить» будет скачан JSON. Для публикации замените admin-state и задеплойте сборку (или включите PHP API).'}
            </div>

            <BlockCategoryPickerModal
              isOpen={isCategoryPickerOpen}
              categories={uiCategories.map((c: any) => ({ id: c.id, name: c.name, faIcon: (c as any).faIcon }))}
              countsById={countsByCategory}
              selectedCategory={selectedCategory}
              onClose={() => setIsCategoryPickerOpen(false)}
              onSelect={(id) => {
                setSelectedCategory(id)
                setIsCategoryPickerOpen(false)
              }}
              footer={
                <div className="text-xs" style={{ color: '#646970' }}>
                  Фильтр по категориям работает поверх поиска и быстрых фильтров.
                </div>
              }
            />

            {previewModal ? (
              <div className="nb-adminModalOverlay" role="dialog" aria-modal="true" aria-label="Просмотр превью блока">
                <div className="nb-adminModalBackdrop" onClick={() => setPreviewModal(null)} />
                <div
                  className="nb-adminModalPanel card"
                  onClick={(e) => {
                    e.stopPropagation()
                  }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{previewModal.title}</div>
                      <div className="text-xs font-mono" style={{ color: '#646970' }}>
                        {previewModal.id}
                      </div>
                    </div>
                    <button type="button" className="btn btn-secondary" onClick={() => setPreviewModal(null)} aria-label="Закрыть">
                      <NbIcon icon="fa-times" className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-4 nb-adminModalMedia">
                    <img src={previewModal.src} alt={previewModal.title} />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <a className="btn btn-secondary" href={previewModal.src} target="_blank" rel="noreferrer">
                      Открыть в новой вкладке
                    </a>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {tab === 'project' ? (
          <div className="mt-6 max-w-3xl">
            <div className="text-lg font-heading font-bold text-night">Настройки по умолчанию для новых проектов</div>
            <div className="mt-2 text-sm text-slate">
              Эти значения будут подставляться при создании нового проекта (SEO/аналитика/вебмастеры).
            </div>

            <div className="mt-6 grid md:grid-cols-2 gap-4">
              {[
                ['siteTitle', 'Site Title'],
                ['siteDescription', 'Description'],
                ['siteKeywords', 'Keywords'],
                ['siteUrl', 'Site URL'],
                ['yandexWebmasterVerification', 'Yandex Webmaster'],
                ['googleSiteVerification', 'Google Site Verification'],
                ['yandexMetrikaId', 'Yandex Metrika ID'],
                ['googleAnalyticsId', 'Google Analytics ID'],
              ].map(([k, label]) => (
                <div key={k} className={k === 'siteDescription' ? 'md:col-span-2' : ''}>
                  <label className="text-xs font-semibold text-slate">{label}</label>
                  {k === 'siteDescription' ? (
                    <textarea
                      className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm min-h-[80px]"
                      value={String((state.projectDefaults as any)?.[k] ?? '')}
                      onChange={(e) => setProjectDefaults({ [k]: e.target.value })}
                    />
                  ) : (
                    <input
                      className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm"
                      value={String((state.projectDefaults as any)?.[k] ?? '')}
                      onChange={(e) => setProjectDefaults({ [k]: e.target.value })}
                    />
                  )}
                </div>
              ))}

              <div className="md:col-span-2 flex gap-4">
                <label className="text-sm flex items-center gap-2">
                  <input type="checkbox" checked={!!(state.projectDefaults as any)?.noindex} onChange={(e) => setProjectDefaults({ noindex: e.target.checked })} />
                  <span>Noindex</span>
                </label>
                <label className="text-sm flex items-center gap-2">
                  <input type="checkbox" checked={!!(state.projectDefaults as any)?.nofollow} onChange={(e) => setProjectDefaults({ nofollow: e.target.checked })} />
                  <span>Nofollow</span>
                </label>
              </div>
            </div>
          </div>
        ) : null}

        {tab === 'telegram' ? (
          <div className="mt-6">
            <TelegramBotSettingsPanel />
          </div>
        ) : null}

        {tab === 'ai' ? (
          <div className="mt-6">
            <GigaChatSettingsPanel />
          </div>
        ) : null}

        {tab === 'site' ? (
          <div className="mt-6 max-w-4xl">
            <div className="text-lg font-heading font-bold text-night">SEO публичного сайта (nordic-builder.ru)</div>
            <div className="mt-2 text-sm text-slate">
              Эти настройки применяются к публичным страницам сразу после «Сохранить» (без деплоя): title/description/robots/canonical/verification.
              Для /blog/:slug заголовок и описание можно брать из Devlog (если не задано явно).
            </div>

            <div className="mt-6 grid md:grid-cols-2 gap-4">
              {(
                [
                  ['siteTitle', 'Site Title'],
                  ['siteDescription', 'Description'],
                  ['siteKeywords', 'Keywords'],
                  ['siteUrl', 'Site URL'],
                  ['ogImage', 'OG Image URL'],
                  ['yandexMetrikaId', 'Yandex Metrika ID'],
                  ['yandexWebmasterVerification', 'Yandex Webmaster'],
                  ['googleSiteVerification', 'Google Site Verification'],
                ] as Array<[string, string]>
              ).map(([k, label]) => (
                <div key={k} className={k === 'siteDescription' ? 'md:col-span-2' : ''}>
                  <label className="text-xs font-semibold text-slate">{label}</label>
                  {k === 'siteDescription' ? (
                    <textarea
                      className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm min-h-[80px] text-night placeholder:text-slate"
                      value={String((state.site?.globalSeo as any)?.[k] ?? '')}
                      onChange={(e) => setSiteGlobalSeo({ [k]: e.target.value } as any)}
                    />
                  ) : (
                    <input
                      className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm text-night placeholder:text-slate"
                      value={String((state.site?.globalSeo as any)?.[k] ?? '')}
                      onChange={(e) => setSiteGlobalSeo({ [k]: e.target.value } as any)}
                    />
                  )}
                </div>
              ))}

              <div className="md:col-span-2 flex gap-4">
                <label className="text-sm flex items-center gap-2">
                  <input type="checkbox" checked={!!(state.site?.globalSeo as any)?.noindex} onChange={(e) => setSiteGlobalSeo({ noindex: e.target.checked } as any)} />
                  <span>Noindex</span>
                </label>
                <label className="text-sm flex items-center gap-2">
                  <input type="checkbox" checked={!!(state.site?.globalSeo as any)?.nofollow} onChange={(e) => setSiteGlobalSeo({ nofollow: e.target.checked } as any)} />
                  <span>Nofollow</span>
                </label>
                <button className="btn btn-secondary" onClick={seedStandardSitePages}>
                  Добавить стандартные страницы
                </button>
              </div>

              <div className="md:col-span-2">
                <label className="text-xs font-semibold text-slate">Custom Head HTML (выполняется на публичном сайте)</label>
                <textarea
                  className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm min-h-[120px] text-night placeholder:text-slate"
                  value={String((state.site?.globalSeo as any)?.customHtml?.head ?? '')}
                  onChange={(e) => setSiteGlobalSeo({ customHtml: { ...(state.site?.globalSeo as any)?.customHtml, head: e.target.value } } as any)}
                  placeholder="<!-- например, пиксели/скрипты/доп. meta -->"
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-semibold text-slate">Custom Body HTML</label>
                <textarea
                  className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm min-h-[120px] text-night placeholder:text-slate"
                  value={String((state.site?.globalSeo as any)?.customHtml?.body ?? '')}
                  onChange={(e) => setSiteGlobalSeo({ customHtml: { ...(state.site?.globalSeo as any)?.customHtml, body: e.target.value } } as any)}
                  placeholder="<!-- например, noscript блоки -->"
                />
              </div>
            </div>

            <div className="mt-10">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <div className="text-lg font-heading font-bold text-night">Переопределения SEO по страницам</div>
                  <div className="text-sm text-slate">Ключ — путь, например: /, /blog, /docs, /pro, /poll, /blog/:slug</div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    className="px-3 py-2 border border-light-gray rounded-lg text-sm w-[240px] text-night placeholder:text-slate"
                    value={newSitePath}
                    onChange={(e) => setNewSitePath(e.target.value)}
                    placeholder="/docs"
                  />
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      const key = String(newSitePath || '').trim()
                      if (!key) return
                      upsertSitePage(key, {})
                      setNewSitePath('')
                    }}
                  >
                    + Страница
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {Object.entries((state.site?.pages as any) || {})
                  .sort((a, b) => String(a[0]).localeCompare(String(b[0])))
                  .map(([path, cfg]) => {
                    const explicitType = String((cfg as any)?.contentType || '').trim()
                    const suggestedType = suggestPageContentTypeByPath(path)
                    const effectiveType = explicitType || suggestedType || ''
                    const schemaDef = getPageContentSchemaDef(effectiveType)
                    const contentValue: any = (cfg as any)?.content && typeof (cfg as any)?.content === 'object' ? (cfg as any).content : {}

                    return (
                      <div key={path} className="card">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs text-slate">Путь</div>
                            <div className="mt-1 font-mono text-sm text-night break-all">{path}</div>
                          </div>
                          <button className="btn btn-secondary" onClick={() => deleteSitePage(path)}>
                            Удалить
                          </button>
                        </div>

                        <div className="mt-4 grid md:grid-cols-2 gap-3">
                          <div className="md:col-span-2 rounded-xl border border-light-gray bg-white/60 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="text-xs font-semibold text-slate">Контент страницы</div>
                                <div className="mt-0.5 text-[12px] text-slate">
                                  {schemaDef ? schemaDef.title : 'Схема не выбрана (можно оставить пустым, если страница не использует content)'}
                                  {!explicitType && suggestedType ? ' — авто по пути' : ''}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <select
                                  className="px-3 py-2 border border-light-gray rounded-lg text-sm bg-white text-night"
                                  value={explicitType || ''}
                                  onChange={(e) => {
                                    const nextType = String(e.target.value || '')
                                    upsertSitePage(path, { contentType: nextType || undefined } as any)
                                    const def = getPageContentSchemaDef(nextType)
                                    if (def) {
                                      const prev = contentValue
                                      if (!prev || isEmptyObject(prev)) setSitePageContent(path, def.defaultContent)
                                    }
                                  }}
                                  title="Тип контента хранится в site.pages[path].contentType"
                                >
                                  <option value="">— тип не задан —</option>
                                  {listPageContentSchemaDefs().map((d) => (
                                    <option key={d.type} value={d.type}>
                                      {d.title}
                                    </option>
                                  ))}
                                </select>

                                {schemaDef ? (
                                  <button
                                    type="button"
                                    className="px-3 py-2 rounded-lg border border-light-gray text-sm bg-white hover:bg-light-gray/40"
                                    onClick={() => {
                                      if (!window.confirm('Перезаписать контент дефолтами? Текущие значения будут потеряны.')) return
                                      setSitePageContent(path, schemaDef.defaultContent)
                                    }}
                                    title="Полностью перезапишет site.pages[path].content"
                                  >
                                    Заполнить дефолтами
                                  </button>
                                ) : null}
                              </div>
                            </div>

                            {schemaDef ? (
                              <div className="mt-3">
                                <SchemaBasedSettings
                                  schema={schemaDef.schema}
                                  data={contentValue}
                                  onChange={(next) => setSitePageContent(path, next)}
                                  title=""
                                  persistKey={`admin.site.pageContent:${path}`}
                                />
                              </div>
                            ) : (
                              <div className="mt-3 text-sm text-slate">
                                Для этого пути пока нет схемы. Добавим позже (Roadmap: “Схемы контента страниц”).
                              </div>
                            )}
                          </div>

                        <div className="md:col-span-2">
                          <label className="text-xs font-semibold text-slate">Title</label>
                          <input
                            className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm text-night placeholder:text-slate"
                            value={String((cfg as any)?.title ?? '')}
                            onChange={(e) => upsertSitePage(path, { title: e.target.value })}
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="text-xs font-semibold text-slate">Description</label>
                          <textarea
                            className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm min-h-[70px] text-night placeholder:text-slate"
                            value={String((cfg as any)?.description ?? '')}
                            onChange={(e) => upsertSitePage(path, { description: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate">Keywords</label>
                          <input
                            className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm text-night placeholder:text-slate"
                            value={String((cfg as any)?.keywords ?? '')}
                            onChange={(e) => upsertSitePage(path, { keywords: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate">Canonical (опционально)</label>
                          <input
                            className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm text-night placeholder:text-slate"
                            value={String((cfg as any)?.canonical ?? '')}
                            onChange={(e) => upsertSitePage(path, { canonical: e.target.value })}
                            placeholder="https://example.com/docs/"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate">OG Image (опционально)</label>
                          <input
                            className="mt-1 w-full px-3 py-2 border border-light-gray rounded-lg text-sm text-night placeholder:text-slate"
                            value={String((cfg as any)?.ogImage ?? '')}
                            onChange={(e) => upsertSitePage(path, { ogImage: e.target.value })}
                          />
                        </div>
                        <div className="flex items-center gap-4">
                          <label className="text-sm flex items-center gap-2">
                            <input type="checkbox" checked={!!(cfg as any)?.noindex} onChange={(e) => upsertSitePage(path, { noindex: e.target.checked })} />
                            <span>Noindex</span>
                          </label>
                          <label className="text-sm flex items-center gap-2">
                            <input type="checkbox" checked={!!(cfg as any)?.nofollow} onChange={(e) => upsertSitePage(path, { nofollow: e.target.checked })} />
                            <span>Nofollow</span>
                          </label>
                        </div>
                      </div>
                    </div>
                    )
                  })}

                {!Object.keys((state.site?.pages as any) || {}).length ? (
                  <div className="text-sm text-slate">Пока нет переопределений. Добавьте путь, если нужно задать SEO точечно.</div>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {tab === 'devlog' ? (
          <div className="mt-6 max-w-4xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-lg font-heading font-bold text-night">Devlog</div>
                <div className="text-sm text-slate">Посты хранятся в admin-data/admin-state.json и видны на главной/в /blog (только если включено «Опубликовано»).</div>
              </div>
              <button
                className="btn btn-primary"
                onClick={() => {
                  const id = nowId('post')
                  const existingSlugs = (Array.isArray(state.devlog) ? state.devlog : []).map((p: any) => String(p?.slug || ''))
                  const desired = slugFromTitle('Новая запись', { allowSlashes: false })
                  const slug = ensureUniqueSlug(desired, existingSlugs)
                  upsertPost({
                    id,
                    slug,
                    title: 'Новая запись',
                    date: new Date().toISOString().slice(0, 10),
                    published: true,
                    excerpt: '',
                    content: '',
                  })
                  devlogAutoSaveSoon()
                }}
              >
                + Добавить
              </button>
            </div>

            {!(Array.isArray(state.devlog) ? state.devlog : []).length ? (
              <div className="mt-4 card">
                <div className="text-sm text-night font-semibold">Пока нет записей</div>
                <div className="mt-1 text-sm text-slate">Можно быстро создать 4 демо-статьи для главной и /blog.</div>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      addDemoDevlogPosts()
                      toast.success('Демо-статьи добавлены')
                      devlogAutoSaveSoon()
                    }}
                  >
                    Создать демо (4)
                  </button>
                </div>
              </div>
            ) : null}

            {(() => {
              const allPosts = Array.isArray(state.devlog) ? state.devlog : []

              const isTrashed = (p: any) => !!p?.deletedAt
              const trashPost = (p: any) => {
                upsertPost({ ...p, deletedAt: new Date().toISOString() })
                devlogAutoSaveSoon()
              }
              const restorePost = (p: any) => {
                const next = { ...p }
                delete (next as any).deletedAt
                upsertPost(next)
                devlogAutoSaveSoon()
              }

              const deletePostPermanently = (postId: string) => {
                deletePost(postId)
                devlogAutoSaveSoon()
              }

              const activePosts = allPosts.filter((p) => p && !isTrashed(p))
              const counts = {
                all: activePosts.length,
                published: activePosts.filter((p) => !!p.published).length,
                draft: activePosts.filter((p) => !p.published).length,
                trash: allPosts.filter((p) => p && isTrashed(p)).length,
              }

              const genSlugFromTitle = (post: any) => {
                const existing = allPosts
                  .filter((p) => p && p.id !== post?.id)
                  .map((p) => String(p?.slug || ''))
                const desired = slugFromTitle(String(post?.title || ''), { allowSlashes: false })
                return ensureUniqueSlug(desired, existing, String(post?.slug || ''))
              }

              const filtered = allPosts
                .slice()
                .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
                .filter((p) => {
                  const q = devlogSearch.trim().toLowerCase()
                  if (!q) return true
                  return (
                    String(p.title || '').toLowerCase().includes(q) ||
                    String(p.slug || '').toLowerCase().includes(q) ||
                    String(p.excerpt || '').toLowerCase().includes(q)
                  )
                })
                .filter((p) => {
                  if (devlogFilter === 'trash') return isTrashed(p)
                  if (isTrashed(p)) return false
                  if (devlogFilter === 'published') return !!p.published
                  if (devlogFilter === 'draft') return !p.published
                  return true
                })

              const selectedIds = Object.entries(selectedPostIds)
                .filter(([, v]) => !!v)
                .map(([k]) => k)

              const total = filtered.length
              const perPage = Math.max(1, devlogPerPage)
              const totalPages = Math.max(1, Math.ceil(total / perPage))
              const safePage = Math.min(Math.max(1, devlogPage), totalPages)
              const startIdx = (safePage - 1) * perPage
              const endIdx = Math.min(total, startIdx + perPage)
              const pageItems = filtered.slice(startIdx, endIdx)

              const applyDevlogBulk = () => {
                if (!selectedIds.length) return
                let didChange = false
                if (devlogBulkAction === 'publish') {
                  for (const id of selectedIds) {
                    const p = allPosts.find((x) => x.id === id)
                    if (p && !isTrashed(p)) upsertPost({ ...p, published: true })
                  }
                  toast.success('Опубликовано')
                  didChange = true
                }
                if (devlogBulkAction === 'unpublish') {
                  for (const id of selectedIds) {
                    const p = allPosts.find((x) => x.id === id)
                    if (p && !isTrashed(p)) upsertPost({ ...p, published: false })
                  }
                  toast.success('Снято с публикации')
                  didChange = true
                }
                if (devlogBulkAction === 'trash') {
                  for (const id of selectedIds) {
                    const p = allPosts.find((x) => x.id === id)
                    if (p && !isTrashed(p)) trashPost(p)
                  }
                  toast.success('Перемещено в корзину')
                  didChange = true
                }
                if (devlogBulkAction === 'restore') {
                  for (const id of selectedIds) {
                    const p = allPosts.find((x) => x.id === id)
                    if (p && isTrashed(p)) restorePost(p)
                  }
                  toast.success('Восстановлено')
                  didChange = true
                }
                if (devlogBulkAction === 'deletePermanent') {
                  for (const id of selectedIds) deletePost(id)
                  toast.success('Удалено навсегда')
                  didChange = true
                }

                if (didChange) devlogAutoSaveSoon()
                setDevlogBulkAction('')
                setSelectedPostIds({})
              }

              return (
                <div className="mt-6">
                  <div className="nb-wpFilters">
                    <div className="nb-wpFiltersLeft">
                      <button
                        type="button"
                        onClick={() => setDevlogFilter('all')}
                        className={`nb-wpFilterLink ${devlogFilter === 'all' ? 'is-active' : ''}`}
                        disabled={devlogFilter === 'all'}
                      >
                        Все ({counts.all})
                      </button>
                      <span className="nb-wpFilterSep">|</span>
                      <button
                        type="button"
                        onClick={() => setDevlogFilter('published')}
                        className={`nb-wpFilterLink ${devlogFilter === 'published' ? 'is-active' : ''}`}
                        disabled={devlogFilter === 'published'}
                      >
                        Опубликованные ({counts.published})
                      </button>
                      <span className="nb-wpFilterSep">|</span>
                      <button
                        type="button"
                        onClick={() => setDevlogFilter('draft')}
                        className={`nb-wpFilterLink ${devlogFilter === 'draft' ? 'is-active' : ''}`}
                        disabled={devlogFilter === 'draft'}
                      >
                        Черновики ({counts.draft})
                      </button>
                      <span className="nb-wpFilterSep">|</span>
                      <button
                        type="button"
                        onClick={() => setDevlogFilter('trash')}
                        className={`nb-wpFilterLink ${devlogFilter === 'trash' ? 'is-active' : ''}`}
                        disabled={devlogFilter === 'trash'}
                      >
                        Корзина ({counts.trash})
                      </button>
                    </div>

                    <div className="nb-wpFiltersRight">
                      {devlogSearch.trim() ? (
                        <>
                          Поиск: “{devlogSearch.trim()}”
                          <span className="nb-wpFilterSep">|</span>
                          <button type="button" className="nb-wpFilterLink" onClick={() => setDevlogSearch('')}>
                            Очистить
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <div className="sticky top-0 z-10 -mx-6 px-6 py-3 border-y" style={{ background: '#f0f0f1', borderColor: '#c3c4c7' }}>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        className="px-3 py-2 border rounded text-sm bg-white"
                        placeholder="Поиск по постам…"
                        value={devlogSearch}
                        onChange={(e) => setDevlogSearch(e.target.value)}
                      />

                      <select className="px-3 py-2 border rounded text-sm bg-white" value={devlogFilter} onChange={(e) => setDevlogFilter(e.target.value as any)}>
                        <option value="all">Все</option>
                        <option value="published">Опубликованные</option>
                        <option value="draft">Черновики</option>
                        <option value="trash">Корзина</option>
                      </select>

                      <div className="flex items-center gap-2">
                        <select className="px-3 py-2 border rounded text-sm bg-white" value={devlogBulkAction} onChange={(e) => setDevlogBulkAction(e.target.value)}>
                          <option value="">Bulk actions</option>
                          {devlogFilter !== 'trash' ? <option value="publish">Опубликовать</option> : null}
                          {devlogFilter !== 'trash' ? <option value="unpublish">Снять с публикации</option> : null}
                          {devlogFilter !== 'trash' ? <option value="trash">В корзину</option> : null}
                          {devlogFilter === 'trash' ? <option value="restore">Восстановить</option> : null}
                          <option value="deletePermanent">Удалить навсегда</option>
                        </select>
                        <button type="button" className="btn btn-secondary" disabled={!selectedIds.length || !devlogBulkAction} onClick={applyDevlogBulk}>
                          Применить
                        </button>
                      </div>

                      <select className="px-3 py-2 border rounded text-sm bg-white" value={devlogPerPage} onChange={(e) => setDevlogPerPage(Number(e.target.value) || 20)}>
                        <option value={10}>10 / стр</option>
                        <option value={20}>20 / стр</option>
                        <option value={50}>50 / стр</option>
                        <option value={100}>100 / стр</option>
                      </select>

                      <div className="ml-auto text-xs" style={{ color: '#646970' }}>
                        Показано: {total ? `${startIdx + 1}–${endIdx}` : '0'} из {total}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 card p-0 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-xs" style={{ color: '#646970', background: '#f6f7f7' }}>
                            <th className="py-2 px-3 w-[44px]">
                              <input
                                type="checkbox"
                                aria-label="Выбрать все"
                                checked={!!pageItems.length && pageItems.every((p) => !!selectedPostIds[p.id])}
                                onChange={(e) => {
                                  const checked = e.target.checked
                                  setSelectedPostIds((prev) => {
                                    const next = { ...prev }
                                    if (!checked) {
                                      for (const p of pageItems) delete next[p.id]
                                      return next
                                    }
                                    for (const p of pageItems) next[p.id] = true
                                    return next
                                  })
                                }}
                              />
                            </th>
                            <th className="py-2 px-3">Заголовок</th>
                            <th className="py-2 px-3 w-[160px]">Статус</th>
                            <th className="py-2 px-3 w-[140px]">Дата</th>
                            <th className="py-2 px-3">Excerpt</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pageItems.map((p) => {
                            const isExpanded = expandedPostId === p.id
                            const trashed = isTrashed(p)
                            const statusLabel = trashed ? 'В корзине' : p.published ? 'Опубликовано' : 'Черновик'
                            return (
                              <Fragment key={p.id}>
                                <tr className="border-b" style={{ borderColor: '#c3c4c7' }}>
                                  <td className="py-2 px-3 align-top">
                                    <input
                                      type="checkbox"
                                      checked={!!selectedPostIds[p.id]}
                                      onChange={(e) => setSelectedPostIds((prev) => ({ ...prev, [p.id]: e.target.checked }))}
                                      aria-label={`Выбрать ${p.id}`}
                                    />
                                  </td>
                                  <td className="py-2 px-3">
                                    <div className="font-medium text-night">{p.title || '—'}</div>
                                    <div className="text-xs" style={{ color: '#646970' }}>
                                      /blog/{p.slug}
                                    </div>
                                    <div className="nb-rowActions mt-1 text-xs">
                                      {!trashed ? (
                                        <>
                                          <button type="button" className="nb-rowAction" onClick={() => setExpandedPostId((cur) => (cur === p.id ? null : p.id))}>
                                            {isExpanded ? 'Свернуть' : 'Edit'}
                                          </button>
                                          <span className="nb-rowActionSep">|</span>
                                          {p.published ? (
                                            <a className="nb-rowAction" href={`/blog/${encodeURIComponent(String(p.slug || ''))}`} target="_blank" rel="noreferrer">
                                              View
                                            </a>
                                          ) : (
                                            <span className="nb-rowAction" style={{ color: '#8c8f94' }}>
                                              View
                                            </span>
                                          )}
                                          <span className="nb-rowActionSep">|</span>
                                          <button type="button" className="nb-rowAction is-danger" onClick={() => trashPost(p)}>
                                            Trash
                                          </button>
                                        </>
                                      ) : (
                                        <>
                                          <button type="button" className="nb-rowAction" onClick={() => restorePost(p)}>
                                            Restore
                                          </button>
                                          <span className="nb-rowActionSep">|</span>
                                          <button type="button" className="nb-rowAction is-danger" onClick={() => deletePostPermanently(p.id)}>
                                            Delete permanently
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-2 px-3 align-top">
                                    <span
                                      className={
                                        'px-2 py-1 rounded text-xs font-semibold ' +
                                        (trashed ? 'bg-light-gray text-slate' : p.published ? 'bg-pine/10 text-pine' : 'bg-light-gray text-slate')
                                      }
                                    >
                                      {statusLabel}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 align-top tabular-nums">{p.date}</td>
                                  <td className="py-2 px-3 align-top">
                                    <div className="text-xs line-clamp-2" style={{ color: '#646970' }}>
                                      {p.excerpt || '—'}
                                    </div>
                                  </td>
                                </tr>

                                {isExpanded ? (
                                  <tr className="border-b" style={{ borderColor: '#c3c4c7', background: '#fff' }}>
                                    <td colSpan={5} className="px-3 py-4">
                                      <div className="grid md:grid-cols-2 gap-4">
                                        <div>
                                          <label className="text-xs font-semibold" style={{ color: '#646970' }}>
                                            Slug
                                          </label>
                                          <div className="mt-1 flex items-center gap-2">
                                          <input
                                            className="w-full px-3 py-2 border rounded text-sm"
                                            disabled={trashed}
                                            value={p.slug}
                                            onChange={(e) => {
                                              upsertPost({ ...p, slug: e.target.value })
                                              devlogAutoSaveSoon()
                                            }}
                                          />
                                          <button
                                            type="button"
                                            className="btn btn-secondary"
                                            disabled={trashed}
                                            onClick={() => {
                                              upsertPost({ ...p, slug: genSlugFromTitle(p) })
                                              devlogAutoSaveSoon()
                                            }}
                                            title="Сгенерировать slug латиницей из заголовка"
                                          >
                                            Из заголовка
                                          </button>
                                          </div>
                                        </div>
                                        <div>
                                          <label className="text-xs font-semibold" style={{ color: '#646970' }}>
                                            Заголовок
                                          </label>
                                          <input
                                            className="mt-1 w-full px-3 py-2 border rounded text-sm"
                                            disabled={trashed}
                                            value={p.title}
                                            onChange={(e) => {
                                              upsertPost({ ...p, title: e.target.value })
                                              devlogAutoSaveSoon()
                                            }}
                                          />
                                        </div>
                                        <div>
                                          <label className="text-xs font-semibold" style={{ color: '#646970' }}>
                                            Дата
                                          </label>
                                          <input
                                            className="mt-1 w-full px-3 py-2 border rounded text-sm"
                                            disabled={trashed}
                                            value={p.date}
                                            onChange={(e) => {
                                              upsertPost({ ...p, date: e.target.value })
                                              devlogAutoSaveSoon()
                                            }}
                                          />
                                        </div>
                                        <label className="text-sm flex items-center gap-2 mt-6">
                                          <input
                                            type="checkbox"
                                            disabled={trashed}
                                            checked={p.published}
                                            onChange={(e) => {
                                              upsertPost({ ...p, published: e.target.checked })
                                              devlogAutoSaveSoon()
                                            }}
                                          />
                                          <span>Опубликовано</span>
                                        </label>

                                        <div className="md:col-span-2">
                                          <label className="text-xs font-semibold" style={{ color: '#646970' }}>
                                            Коротко (excerpt)
                                          </label>
                                          <textarea
                                            className="mt-1 w-full px-3 py-2 border rounded text-sm min-h-[70px]"
                                            disabled={trashed}
                                            value={p.excerpt}
                                            onChange={(e) => {
                                              upsertPost({ ...p, excerpt: e.target.value })
                                              devlogAutoSaveSoon()
                                            }}
                                          />
                                        </div>

                                        <div className="md:col-span-2">
                                          <label className="text-xs font-semibold" style={{ color: '#646970' }}>
                                            Текст
                                          </label>
                                          <div className="mt-1">
                                            <DevlogRichEditor
                                              valueDoc={(p as any).contentDoc || null}
                                              valueLegacyText={p.content}
                                              disabled={trashed}
                                              onChange={({ doc, plainText }) => {
                                                upsertPost({ ...(p as any), contentDoc: doc, content: String(plainText || '') })
                                                devlogAutoSaveSoon()
                                              }}
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                ) : null}
                              </Fragment>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex items-center justify-between gap-3 px-3 py-3 border-t" style={{ borderColor: '#c3c4c7', background: '#f6f7f7' }}>
                      <div className="text-xs" style={{ color: '#646970' }}>
                        Страница {safePage} из {totalPages}
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" className="btn btn-secondary" disabled={safePage <= 1} onClick={() => setDevlogPage((p) => Math.max(1, p - 1))}>
                          ← Назад
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={safePage >= totalPages}
                          onClick={() => setDevlogPage((p) => Math.min(totalPages, p + 1))}
                        >
                          Вперёд →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })()}
          </div>
        ) : null}

        {tab === 'users' ? (
          <div className="mt-6 max-w-6xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-lg font-heading font-bold text-night">Пользователи</div>
                <div className="text-sm text-slate">Список доступен только admin. Для проверки UI можно сидировать демо-пользователей.</div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    if (usersLoading) return
                    setUsersLoading(true)
                    setUsersError(null)
                    void authApiSeedDemoUsers(3)
                      .then((r) => {
                        if (r && (r as any).ok) toast.success(`Создано демо-пользователей: ${(r as any).created ?? 0}`)
                        // перезагрузим текущую страницу списка
                        const offset = Math.max(0, (usersPage - 1) * usersLimit)
                        return authApiUsersList(usersLimit, offset)
                      })
                      .then((list) => {
                        setUsersRows(Array.isArray((list as any).users) ? (list as any).users : [])
                        setUsersTotal(typeof (list as any).total === 'number' ? (list as any).total : 0)
                      })
                      .catch((e: unknown) => {
                        setUsersError(e instanceof Error ? e.message : 'unknown error')
                      })
                      .finally(() => setUsersLoading(false))
                  }}
                >
                  + Демо пользователи
                </button>
              </div>
            </div>

            {!isAdminUser ? (
              <div className="mt-4 card">
                <div className="text-slate">Недостаточно прав. Войдите админом.</div>
              </div>
            ) : usersError ? (
              <div className="mt-4 card">
                <div className="text-red-600 font-semibold">Ошибка</div>
                <div className="mt-2 text-slate">{usersError}</div>
              </div>
            ) : (
              <div className="mt-4 card overflow-x-auto">
                {usersLoading ? (
                  <div className="text-slate">Загрузка…</div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm text-slate">Всего: {usersTotal}</div>
                      <div className="text-sm text-slate">Страница: {usersPage}</div>
                    </div>

                    <table className="mt-4 w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-slate border-b border-light-gray">
                          <th className="py-2 pr-3">ID</th>
                          <th className="py-2 pr-3">Email</th>
                          <th className="py-2 pr-3">Имя</th>
                          <th className="py-2 pr-3">Роль</th>
                          <th className="py-2 pr-3">Провайдеры</th>
                          <th className="py-2 pr-3">Создан</th>
                        </tr>
                      </thead>
                      <tbody>
                        {usersRows.map((u: any) => (
                          <tr key={u.id} className="border-b border-light-gray/60 last:border-b-0">
                            <td className="py-2 pr-3 tabular-nums">{u.id}</td>
                            <td className="py-2 pr-3 font-medium text-night">{u.email || '—'}</td>
                            <td className="py-2 pr-3">{u.name || '—'}</td>
                            <td className="py-2 pr-3">
                              <span className={
                                'px-2 py-1 rounded text-xs font-semibold ' +
                                (String(u.role) === 'admin' ? 'bg-night/10 text-night' : 'bg-light-gray text-slate')
                              }>
                                {u.role}
                              </span>
                            </td>
                            <td className="py-2 pr-3">
                              <div className="flex flex-wrap gap-2">
                                {u.providers?.yandex ? (
                                  <span className="px-2 py-1 rounded bg-pine/10 text-pine text-xs font-semibold">Yandex</span>
                                ) : null}
                                {u.providers?.password ? (
                                  <span className="px-2 py-1 rounded bg-amber-100 text-amber-900 text-xs font-semibold">Password</span>
                                ) : null}
                                {!u.providers?.yandex && !u.providers?.password ? (
                                  <span className="text-xs text-slate">—</span>
                                ) : null}
                              </div>
                            </td>
                            <td className="py-2 pr-3 text-xs text-slate tabular-nums">{u.createdAt}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={usersPage <= 1 || usersLoading}
                        onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                      >
                        ← Назад
                      </button>
                      <div className="text-xs text-slate">Показано: {usersRows.length} (limit: {usersLimit})</div>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={usersLoading || usersPage * usersLimit >= usersTotal}
                        onClick={() => setUsersPage((p) => p + 1)}
                      >
                        Вперёд →
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        ) : null}

        {serverMode === 'api' && autoPreviewBlockId ? (
          <AutoPreviewModal
            blockId={autoPreviewBlockId}
            isCapturing={isCapturing}
            progressText={
              autoQueueTotal > 0
                ? `Прогресс: ${autoQueueDone}/${autoQueueTotal} (осталось ${autoQueue.length})`
                : undefined
            }
            onClose={() => {
              if (!isCapturing) setAutoPreviewBlockId(null)
            }}
            onCapture={async (el) => {
              try {
                setIsCapturing(true)
                const canvas = await html2canvas(el, {
                  backgroundColor: '#ffffff',
                  scale: 2,
                  useCORS: true,
                })
                const dataUrl = canvas.toDataURL('image/jpeg', 0.92)
                await uploadPreview(autoPreviewBlockId, dataUrl)

                // Очередь: двигаемся дальше
                setAutoQueueDone((x) => x + 1)
                setAutoQueue((prev) => {
                  const next = prev.length ? prev.slice(1) : []
                  const nextId = next[0] || null
                  setAutoPreviewBlockId(nextId)
                  if (!nextId) {
                    setAutoQueueTotal(0)
                    setAutoQueueDone(0)
                    toast.success('Авто-скрин завершён')
                  }
                  return next
                })
              } catch (e) {
                console.error(e)
                toast.error('Не удалось сделать авто-скрин')
              } finally {
                setIsCapturing(false)
              }
            }}
          />
        ) : null}
      </WpAdminLayout>
    </div>
  )
}

function AutoPreviewModal({
  blockId,
  onClose,
  onCapture,
  isCapturing,
  progressText,
}: {
  blockId: string
  onClose: () => void
  onCapture: (el: HTMLElement) => Promise<void>
  isCapturing: boolean
  progressText?: string
}) {
  const [isReady, setIsReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [node, setNode] = useState<HTMLElement | null>(null)

  useEffect(() => {
    let cancelled = false
    setIsReady(false)
    setError(null)
    void (async () => {
      try {
        await blockRegistry.loadBlock(blockId)
        if (!cancelled) setIsReady(true)
      } catch (e: any) {
        if (!cancelled) setError(String(e?.message || e))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [blockId])

  const def: any = isReady ? blockRegistry.getBlock(blockId) : null
  const EditorComponent = def?.Editor || def?.EditorComponent

  const data = useMemo(() => {
    try {
      return blockRegistry.getDefaultData(blockId)
    } catch {
      return {}
    }
  }, [blockId])

  const layout = useMemo(
    () => ({
      paddingTop: 80,
      paddingRight: 20,
      paddingBottom: 80,
      paddingLeft: 20,
      maxWidth: 1200,
    }),
    []
  )

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center">
      <div className="absolute inset-0 bg-night/60" onClick={() => (isCapturing ? null : onClose())} />
      <div className="relative bg-white rounded-2xl shadow-nordic-lg w-[980px] max-w-[96vw] max-h-[92vh] overflow-auto p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-night">Авто-скрин превью</div>
            <div className="text-xs text-slate">Блок: {blockId}</div>
            {progressText ? <div className="mt-1 text-xs text-slate">{progressText}</div> : null}
          </div>
          <button className="text-slate hover:text-night" onClick={() => (isCapturing ? null : onClose())} title="Закрыть">
            <NbIcon icon="fa-times" className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-light-gray bg-snow p-3">
          <div
            ref={(el) => setNode(el)}
            className="bg-white rounded-xl overflow-hidden"
            style={{ width: 1200, margin: '0 auto' }}
          >
            {error ? (
              <div className="p-6 text-red-700 text-sm">Ошибка: {error}</div>
            ) : !EditorComponent ? (
              <div className="p-6 text-slate text-sm">Загружаю блок…</div>
            ) : (
              <SectionBackgroundMediaFrame data={data}>
                <EditorComponent data={data} blockId={`preview-${blockId}`} layout={layout} viewMode="desktop" isSelected={false} />
              </SectionBackgroundMediaFrame>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            className={`btn ${isCapturing || !node || !EditorComponent ? 'btn-secondary opacity-60 cursor-not-allowed' : 'btn-primary'}`}
            disabled={isCapturing || !node || !EditorComponent}
            onClick={() => {
              if (!node) return
              void onCapture(node)
            }}
          >
            {isCapturing ? 'Снимаю…' : 'Снять и загрузить'}
          </button>
        </div>
      </div>
    </div>
  )
}
