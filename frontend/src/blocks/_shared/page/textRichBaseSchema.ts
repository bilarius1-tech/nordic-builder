import type { BlockSchema } from '@/types'

/**
 * Minimal shared schema for “rich page/article” blocks.
 * Used as a base for page-like blocks (e.g. page-article-toc-01) without depending on removed blocks.
 */
export const textRichBaseSchema: BlockSchema = {
  // Content model (may be overridden by consumers)
  body: {
    type: 'richtext',
    label: 'Текст',
    section: 'content',
    tab: 'content',
    group: 'Контент',
    groupOrder: 10,
    order: 10,
    default: '',
  } as any,

  // Cover/layout knobs (consumers can omit/replace)
  coverLayout: {
    type: 'select',
    label: 'Обложка: компоновка',
    section: 'media',
    tab: 'content',
    group: 'Обложка',
    groupOrder: 20,
    order: 10,
    default: 'image-top',
    options: [
      { label: 'Картинка сверху', value: 'image-top' },
      { label: 'Картинка слева', value: 'image-left' },
      { label: 'Картинка справа', value: 'image-right' },
      { label: 'Без картинки', value: 'none' },
    ],
  } as any,

  showInlineImage: {
    type: 'boolean',
    label: 'Вставить изображение в тексте',
    section: 'media',
    tab: 'content',
    group: 'Медиа',
    groupOrder: 30,
    order: 10,
    default: false,
  } as any,

  inlineImage: {
    type: 'image',
    label: 'Изображение в тексте',
    section: 'media',
    tab: 'content',
    group: 'Медиа',
    groupOrder: 30,
    order: 20,
    showIf: (d: any) => !!d?.showInlineImage,
  } as any,

  inlineCaption: {
    type: 'text',
    label: 'Подпись к изображению',
    section: 'media',
    tab: 'content',
    group: 'Медиа',
    groupOrder: 30,
    order: 30,
    default: '',
    showIf: (d: any) => !!d?.showInlineImage,
  } as any,

  // Background / tone
  backgroundPreset: {
    type: 'select',
    label: 'Фон секции',
    section: 'background',
    tab: 'layout',
    group: 'Фон',
    groupOrder: 10,
    order: 10,
    default: 'transparent',
    options: [
      { label: 'Прозрачный (наследовать фон страницы)', value: 'transparent' },
      { label: 'Светлый (белый)', value: 'light' },
      { label: 'Тёмный (почти чёрный)', value: 'dark' },
      { label: 'Кастомный цвет', value: 'custom' },
    ],
  } as any,

  backgroundColor: {
    type: 'color',
    label: 'Цвет фона (если выбран “Кастомный”)',
    section: 'background',
    tab: 'layout',
    group: 'Фон',
    groupOrder: 10,
    order: 20,
    default: '#FFFFFF',
    showIf: (d: any) => String(d?.backgroundPreset || '') === 'custom',
  } as any,

  autoTone: {
    type: 'boolean',
    label: 'Авто-контраст (тон) по фону',
    section: 'background',
    tab: 'layout',
    group: 'Фон',
    groupOrder: 10,
    order: 30,
    default: true,
  } as any,

  tone: {
    type: 'select',
    label: 'Тон (если авто-контраст выключен)',
    section: 'background',
    tab: 'layout',
    group: 'Фон',
    groupOrder: 10,
    order: 40,
    default: 'dark',
    options: [
      { label: 'Тёмный текст', value: 'dark' },
      { label: 'Светлый текст', value: 'light' },
    ],
    showIf: (d: any) => d?.autoTone === false,
  } as any,

  // Layout
  maxWidth: {
    type: 'select',
    label: 'Ширина контента',
    section: 'other',
    tab: 'layout',
    group: 'Лейаут',
    groupOrder: 30,
    order: 50,
    default: 'narrow',
    options: [
      { label: 'Узкая (как статья)', value: 'narrow' },
      { label: 'Средняя', value: 'medium' },
      { label: 'Широкая', value: 'wide' },
    ],
  } as any,
}
