import type { BlockSchema } from '@/types'

export type PageContentType = 'landing' | 'blogIndex'

export type PageContentSchemaDef = {
  type: PageContentType
  title: string
  schema: BlockSchema
  defaultContent: Record<string, any>
}

export const PAGE_CONTENT_SCHEMAS: Record<PageContentType, PageContentSchemaDef> = {
  landing: {
    type: 'landing',
    title: 'Главная (landing)',
    schema: {
      heroTitle: {
        type: 'textarea',
        label: 'Hero title',
        section: 'content',
        rows: 4,
        placeholder: 'Сайт за вечер.\nКод — лёгкий.\nХостинг — ваш.',
        default: 'Сайт за вечер.\nКод — лёгкий.\nХостинг — ваш.',
      },
      heroSubtitle: {
        type: 'textarea',
        label: 'Hero subtitle',
        section: 'content',
        rows: 3,
        default:
          'Nordic Builder — локальный конструктор: собираете страницы из блоков, настраиваете дизайн и экспортируете статический сайт в ZIP. Никакой привязки к платформе — просто загружаете на свой хостинг.',
      },
      primaryCtaLabel: {
        type: 'text',
        label: 'Primary CTA label',
        section: 'links',
        default: 'Начать бесплатно',
      },
      primaryCtaHref: {
        type: 'text',
        label: 'Primary CTA href',
        section: 'links',
        default: '/editor',
        placeholder: '/editor',
      },
      secondaryCtaLabel: {
        type: 'text',
        label: 'Secondary CTA label',
        section: 'links',
        default: 'Узнать больше',
      },
      secondaryCtaHref: {
        type: 'text',
        label: 'Secondary CTA href',
        section: 'links',
        default: '#features',
        placeholder: '#features',
      },

      featuresTitle: {
        type: 'text',
        label: 'Features title',
        section: 'content',
        default: 'Преимущества',
      },
      featuresSubtitle: {
        type: 'textarea',
        label: 'Features subtitle',
        section: 'content',
        rows: 3,
        default:
          'Главная идея: вы получаете быстрый редактор и чистый статический сайт, который можно разместить где угодно.',
      },

      featureCards: {
        type: 'repeater',
        label: 'Карточки преимуществ',
        section: 'content',
        description: 'Рекомендуется 6 карточек. Можно меньше/больше, но на главной показываем первые 6.',
        fields: {
          iconClass: {
            type: 'text',
            label: 'Icon class',
            section: 'content',
            placeholder: 'fas fa-feather',
            default: 'fas fa-feather',
          },
          title: {
            type: 'text',
            label: 'Title',
            section: 'content',
            default: 'Лёгкий код',
          },
          text: {
            type: 'textarea',
            label: 'Text',
            section: 'content',
            rows: 2,
            default: 'Экспорт — статический HTML/CSS, без лишней “магии” и тяжёлых рантаймов.',
          },
        },
        default: [
          {
            id: 'seed_1',
            iconClass: 'fas fa-feather',
            title: 'Лёгкий код',
            text: 'Экспорт — статический HTML/CSS, без лишней “магии” и тяжёлых рантаймов.',
          },
          {
            id: 'seed_2',
            iconClass: 'fas fa-server',
            title: 'Ваш хостинг',
            text: 'Сайт не привязан к платформе: выгрузили ZIP → загрузили на свой сервер.',
          },
          {
            id: 'seed_3',
            iconClass: 'fas fa-bolt',
            title: 'Скорость',
            text: 'Быстро редактировать и быстро отдавать: меньше кода — больше пользы.',
          },
          {
            id: 'seed_4',
            iconClass: 'fas fa-file-arrow-down',
            title: 'Локальное хранение',
            text: 'Проект — это файл. Его можно переносить, бэкапить и хранить у себя.',
          },
          {
            id: 'seed_5',
            iconClass: 'fas fa-magnifying-glass',
            title: 'SEO + AI‑доступность',
            text: 'Семантика, мета‑теги и чистая структура страниц: проще индексировать и понимать контент.',
          },
          {
            id: 'seed_6',
            iconClass: 'fas fa-layer-group',
            title: 'Оверлеи',
            text: 'Cookie bar и плавающие кнопки — настраиваются и работают в экспорте.',
          },
        ],
      },
    },
    defaultContent: {
      heroTitle: 'Сайт за вечер.\nКод — лёгкий.\nХостинг — ваш.',
      heroSubtitle:
        'Nordic Builder — локальный конструктор: собираете страницы из блоков, настраиваете дизайн и экспортируете статический сайт в ZIP. Никакой привязки к платформе — просто загружаете на свой хостинг.',
      primaryCtaLabel: 'Начать бесплатно',
      primaryCtaHref: '/editor',
      secondaryCtaLabel: 'Узнать больше',
      secondaryCtaHref: '#features',
      featuresTitle: 'Преимущества',
      featuresSubtitle:
        'Главная идея: вы получаете быстрый редактор и чистый статический сайт, который можно разместить где угодно.',
      featureCards: [
        { iconClass: 'fas fa-feather', title: 'Лёгкий код', text: 'Экспорт — статический HTML/CSS, без лишней “магии” и тяжёлых рантаймов.' },
        { iconClass: 'fas fa-server', title: 'Ваш хостинг', text: 'Сайт не привязан к платформе: выгрузили ZIP → загрузили на свой сервер.' },
        { iconClass: 'fas fa-bolt', title: 'Скорость', text: 'Быстро редактировать и быстро отдавать: меньше кода — больше пользы.' },
        { iconClass: 'fas fa-file-arrow-down', title: 'Локальное хранение', text: 'Проект — это файл. Его можно переносить, бэкапить и хранить у себя.' },
        { iconClass: 'fas fa-magnifying-glass', title: 'SEO + AI‑доступность', text: 'Семантика, мета‑теги и чистая структура страниц: проще индексировать и понимать контент.' },
        { iconClass: 'fas fa-layer-group', title: 'Оверлеи', text: 'Cookie bar и плавающие кнопки — настраиваются и работают в экспорте.' },
      ],
    },
  },

  blogIndex: {
    type: 'blogIndex',
    title: 'Блог (index)',
    schema: {
      h1: {
        type: 'text',
        label: 'H1',
        section: 'content',
        default: 'Блог разработки',
      },
      subtitle: {
        type: 'textarea',
        label: 'Подзаголовок',
        section: 'content',
        rows: 2,
        default: 'Короткие заметки о том, как развивается Nordic Builder.',
      },
    },
    defaultContent: {
      h1: 'Блог разработки',
      subtitle: 'Короткие заметки о том, как развивается Nordic Builder.',
    },
  },
}

export function listPageContentSchemaDefs(): PageContentSchemaDef[] {
  return Object.values(PAGE_CONTENT_SCHEMAS)
}

export function getPageContentSchemaDef(type: string | null | undefined): PageContentSchemaDef | null {
  const t = String(type || '').trim() as PageContentType
  return (PAGE_CONTENT_SCHEMAS as any)[t] || null
}

export function suggestPageContentTypeByPath(pathname: string): PageContentType | null {
  const p = String(pathname || '').trim()
  if (p === '/') return 'landing'
  if (p === '/blog') return 'blogIndex'
  return null
}

export function isEmptyObject(v: any): boolean {
  return !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0
}
