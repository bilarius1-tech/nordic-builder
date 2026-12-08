import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'

export const codeCodepen01Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  penUrl: {
    type: 'text',
    label: 'Ссылка на CodePen',
    section: 'content',
    default: 'https://codepen.io/team/codepen/pen/PNaGbb',
    placeholder: 'https://codepen.io/{user}/pen/{id}',
    description: 'Можно вставить обычную ссылку /pen/... или embed-ссылку /embed/... — блок сам приведёт к embed.',
    required: true,
  },

  defaultTab: {
    type: 'select',
    label: 'Вкладка по умолчанию',
    section: 'embed',
    default: 'result',
    options: [
      { label: 'Result', value: 'result' },
      { label: 'HTML + Result', value: 'html,result' },
      { label: 'CSS + Result', value: 'css,result' },
      { label: 'JS + Result', value: 'js,result' },
      { label: 'HTML/CSS/JS + Result', value: 'html,css,js,result' },
    ],
  },

  themeId: {
    type: 'select',
    label: 'Тема',
    section: 'embed',
    default: 'light',
    options: [
      { label: 'Light', value: 'light' },
      { label: 'Dark', value: 'dark' },
    ],
    description: 'CodePen поддерживает light/dark (и иногда числовые theme-id).',
  },

  heightPx: {
    type: 'number',
    label: 'Высота',
    section: 'embed',
    default: 420,
    min: 200,
    max: 2000,
    step: 10,
    unit: 'px',
  },

  editable: {
    type: 'boolean',
    label: 'Разрешить редактирование',
    section: 'embed',
    default: false,
    description: 'Показывает редактор в embed (если разрешено CodePen).',
  },

  preview: {
    type: 'boolean',
    label: 'Режим preview',
    section: 'embed',
    default: true,
    description: 'CodePen preview упрощает интерфейс встраивания.',
  },

  loading: {
    type: 'select',
    label: 'Загрузка iframe',
    section: 'performance',
    default: 'lazy',
    options: [
      { label: 'Lazy', value: 'lazy' },
      { label: 'Eager', value: 'eager' },
    ],
  },

  allowFullscreen: {
    type: 'boolean',
    label: 'Разрешить fullscreen',
    section: 'embed',
    default: true,
  },

  showPreviewInEditor: {
    type: 'boolean',
    label: 'Показывать превью в редакторе',
    section: 'editor',
    default: true,
    description: 'Если превью тормозит — выключите. На опубликованной странице embed всегда будет виден.',
  },
}
