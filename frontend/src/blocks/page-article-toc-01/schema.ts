import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { textRichBaseSchema } from '@/blocks/_shared/page/textRichBaseSchema'
import { makeCardSurfaceSchema, makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const pageArticleToc01Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  ...makeCardSurfaceSchema({ section: 'background' }),

  // Reuse base page styling controls (background/colors/layout/author/media/typography/etc)
  // but replace the main content model with explicit sections for TOC.
  ...(() => {
    const {
      body: _body,
      coverLayout: _coverLayout,
      showInlineImage: _showInlineImage,
      inlineImage: _inlineImage,
      inlineCaption: _inlineCaption,
      ...base
    } = textRichBaseSchema as any
    return base as BlockSchema
  })(),

  ...makeTypographyDesktopMobileSchema({ section: 'content' }),

  // ===== Sidebar UX normalization for inherited fields =====
  showRubricsNav: {
    type: 'boolean',
    label: 'Показывать навигацию по рубрикам',
    section: 'content',
    tab: 'content',
    group: 'Рубрики',
    groupOrder: 5,
    order: 5,
    default: true,
  },
  rubrics: {
    type: 'repeater',
    label: 'Рубрики (мини-навигация)',
    section: 'content',
    tab: 'content',
    group: 'Рубрики',
    groupOrder: 5,
    order: 10,
    description: 'Визуальная навигация как в журнальных темах/WordPress. В редакторе клики не переходят по ссылкам.',
    fields: {
      label: { type: 'text', label: 'Название', default: 'Рубрика', required: true, order: 10 },
      href: { type: 'link', label: 'Ссылка', default: { kind: 'scroll', href: '#', target: '_self' }, order: 20 },
    },
    showIf: (d) => d?.showRubricsNav !== false,
  },

  showMeta: {
    type: 'boolean',
    label: 'Показывать мета-строку (над обложкой)',
    section: 'content',
    tab: 'content',
    group: 'Мета',
    groupOrder: 15,
    order: 10,
    default: true,
  },
  metaLeft: {
    type: 'text',
    label: 'Мета слева',
    section: 'content',
    tab: 'content',
    group: 'Мета',
    groupOrder: 15,
    order: 20,
    default: '12 янв • 7 минут чтения',
    showIf: (d) => d?.showMeta !== false,
  },
  metaRight: {
    type: 'text',
    label: 'Мета справа',
    section: 'content',
    tab: 'content',
    group: 'Мета',
    groupOrder: 15,
    order: 30,
    default: 'Съёмка: Nordic Studio',
    showIf: (d) => d?.showMeta !== false,
  },

  columnsDesktop: {
    type: 'select',
    label: 'Колонки текста (desktop)',
    section: 'other',
    tab: 'layout',
    group: 'Типографика',
    groupOrder: 60,
    order: 20,
    default: '2',
    options: [
      { label: '1 колонка', value: '1' },
      { label: '2 колонки', value: '2' },
      { label: '3 колонки', value: '3' },
    ],
  },
  columnsMobile: {
    type: 'select',
    label: 'Колонки текста (mobile)',
    section: 'other',
    tab: 'layout',
    group: 'Типографика',
    groupOrder: 60,
    order: 21,
    default: '1',
    options: [
      { label: '1 колонка', value: '1' },
      { label: '2 колонки', value: '2' },
    ],
  },
  dropCap: {
    type: 'boolean',
    label: 'Дропкап (первая буква)',
    section: 'other',
    tab: 'layout',
    group: 'Типографика',
    groupOrder: 60,
    order: 22,
    default: true,
  },

  showPullQuote: {
    type: 'boolean',
    label: 'Показывать цитату-вставку',
    section: 'content',
    tab: 'content',
    group: 'Цитата',
    groupOrder: 70,
    order: 10,
    default: true,
  },
  pullQuote: {
    type: 'textarea',
    label: 'Цитата',
    section: 'content',
    tab: 'content',
    group: 'Цитата',
    groupOrder: 70,
    order: 20,
    rows: 2,
    default: '«Дизайн — это не украшение, а ясность. В северной эстетике это особенно заметно.»',
    showIf: (d) => d?.showPullQuote !== false,
  },
  pullQuoteAuthor: {
    type: 'text',
    label: 'Подпись к цитате',
    section: 'content',
    tab: 'content',
    group: 'Цитата',
    groupOrder: 70,
    order: 30,
    default: 'Редактор рубрики',
    showIf: (d) => d?.showPullQuote !== false,
  },

  showAuthor: {
    type: 'boolean',
    label: 'Показывать блок автора',
    section: 'content',
    tab: 'content',
    group: 'Автор',
    groupOrder: 80,
    order: 10,
    advanced: true,
    default: true,
  },
  author: {
    type: 'object',
    label: 'Автор',
    section: 'content',
    tab: 'content',
    group: 'Автор',
    groupOrder: 80,
    order: 20,
    advanced: true,
    showIf: (d) => d?.showAuthor !== false,
    fields: {
      name: { type: 'text', label: 'Имя', default: 'Астрид Норд', order: 10 },
      role: { type: 'text', label: 'Роль', default: 'Автор • Журнальная редакция', order: 20 },
      bio: { type: 'textarea', label: 'Био', rows: 3, default: 'Пишет про архитектуру, предметный дизайн и северную типографику.', order: 30 },
      avatar: { type: 'image', label: 'Аватар', recommendedSize: '256x256', aspectRatio: 1, order: 40 },
      avatarAlt: { type: 'text', label: 'Alt-текст аватара', default: 'Аватар автора', order: 50 },
    },
  },

  // Content
  kicker: { type: 'text', label: 'Мета-строка (сверху)', section: 'content', tab: 'content', group: 'Заголовок', groupOrder: 10, order: 10, default: 'РУБРИКА • 28 фев 2025' },
  title: { type: 'textarea', label: 'Заголовок', section: 'content', tab: 'content', group: 'Заголовок', groupOrder: 10, order: 20, rows: 2, default: 'Заголовок статьи' },
  lead: { type: 'textarea', label: 'Подзаголовок', section: 'content', tab: 'content', group: 'Заголовок', groupOrder: 10, order: 30, rows: 3, default: 'Короткий лид для статьи.' },

  // Media
  coverImage: {
    type: 'image',
    label: 'Обложка: изображение',
    section: 'media',
    tab: 'content',
    group: 'Обложка',
    groupOrder: 20,
    order: 10,
    recommendedSize: '1600x900',
    aspectRatio: 16 / 9,
  },
  coverImageAlt: { type: 'text', label: 'Обложка: alt', section: 'media', tab: 'content', group: 'Обложка', groupOrder: 20, order: 20, default: 'Обложка статьи', advanced: true },
  coverCaption: { type: 'text', label: 'Подпись к фото', section: 'media', tab: 'content', group: 'Обложка', groupOrder: 20, order: 30, default: 'Северный свет и чистая геометрия' },
  coverRounded: { type: 'boolean', label: 'Скругление обложки', section: 'media', tab: 'content', group: 'Обложка', groupOrder: 20, order: 40, default: true },
  coverShadow: { type: 'boolean', label: 'Тень у обложки', section: 'media', tab: 'content', group: 'Обложка', groupOrder: 20, order: 50, default: false, advanced: true },

  // TOC
  showToc: { type: 'boolean', label: 'Показывать оглавление', section: 'content', tab: 'content', group: 'Оглавление', groupOrder: 30, order: 10, default: true },
  tocTitle: {
    type: 'text',
    label: 'Заголовок оглавления',
    section: 'content',
    tab: 'content',
    group: 'Оглавление',
    groupOrder: 30,
    order: 20,
    default: 'Содержание',
    showIf: (d: any) => d?.showToc !== false,
  },

  // Sections
  sections: {
    type: 'repeater',
    label: 'Разделы (H2 + контент)',
    section: 'content',
    tab: 'content',
    group: 'Разделы',
    groupOrder: 40,
    order: 10,
    fields: {
      title: { type: 'text', label: 'Заголовок (H2)', order: 10, default: 'Заголовок раздела', required: true },
      body: {
        type: 'richtext',
        label: 'Текст',
        order: 20,
        rows: 10,
        default: 'Текст раздела…',
      },
      image: {
        type: 'image',
        label: 'Картинка (необязательно)',
        order: 30,
        recommendedSize: '1400x900',
        aspectRatio: 16 / 10,
      },
      imageAlt: { type: 'text', label: 'Alt-текст картинки', order: 31, default: 'Иллюстрация', advanced: true },
      imageCaption: { type: 'text', label: 'Подпись к картинке', order: 32, default: '' },
    },
  },

  maxWidth: {
    type: 'select',
    label: 'Ширина контента',
    section: 'other',
    tab: 'layout',
    group: 'Блок',
    groupOrder: 90,
    order: 5,
    default: 'wide',
    options: [
      { label: 'Узкая (как статья)', value: 'narrow' },
      { label: 'Средняя', value: 'normal' },
      { label: 'Широкая', value: 'wide' },
    ],
  },
  align: {
    type: 'select',
    label: 'Выравнивание заголовка',
    section: 'other',
    tab: 'layout',
    group: 'Блок',
    groupOrder: 90,
    order: 6,
    default: 'left',
    options: [
      { label: 'Слева', value: 'left' },
      { label: 'По центру', value: 'center' },
    ],
  },
}
