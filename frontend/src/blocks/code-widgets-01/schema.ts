import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'

export const codeWidgets01Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  desktopColumns: {
    type: 'select',
    label: 'Колонки на компьютере',
    section: 'layout',
    default: 2 as any,
    options: [
      { label: '1 колонка', value: 1 as any },
      { label: '2 колонки', value: 2 as any },
    ],
    description: 'На телефоне всегда будет 1 колонка (стек).',
  },

  gapPx: {
    type: 'number',
    label: 'Отступ между колонками',
    section: 'layout',
    default: 24,
    min: 0,
    max: 120,
    step: 2,
    unit: 'px',
  },

  showPreviewInEditor: {
    type: 'boolean',
    label: 'Показывать превью в редакторе',
    section: 'editor',
    default: true,
    description: 'В редакторе превью запускается в iframe (безопасно), но может быть тяжелым.',
  },

  leftPreset: {
    type: 'select',
    label: 'Левый виджет — пресет',
    section: 'left',
    default: 'custom',
    options: [
      { label: 'Пользовательский код', value: 'custom' },
      { label: 'Яндекс Карты (конструктор)', value: 'yandexMapsConstructor' },
      { label: 'Яндекс Формы', value: 'yandexForms' },
      { label: 'Marquiz', value: 'marquiz' },
      { label: 'Отзывы 2ГИС', value: '2gisReviews' },
      { label: 'Отзывы Яндекс', value: 'yandexReviews' },
    ],
    description: 'Выберите пресет и нажмите “Применить пресет” в самом блоке (на холсте).',
  },
  leftRunJs: {
    type: 'boolean',
    label: 'Левый виджет — выполнять JS',
    section: 'left',
    default: true,
  },
  leftCode: {
    type: 'textarea',
    label: 'Левый виджет — код',
    section: 'left',
    default: '',
    rows: 12,
  },

  rightPreset: {
    type: 'select',
    label: 'Правый виджет — пресет',
    section: 'right',
    default: 'custom',
    options: [
      { label: 'Пользовательский код', value: 'custom' },
      { label: 'Яндекс Карты (конструктор)', value: 'yandexMapsConstructor' },
      { label: 'Яндекс Формы', value: 'yandexForms' },
      { label: 'Marquiz', value: 'marquiz' },
      { label: 'Отзывы 2ГИС', value: '2gisReviews' },
      { label: 'Отзывы Яндекс', value: 'yandexReviews' },
    ],
    description: 'Выберите пресет и нажмите “Применить пресет” в самом блоке (на холсте).',
  },
  rightRunJs: {
    type: 'boolean',
    label: 'Правый виджет — выполнять JS',
    section: 'right',
    default: true,
  },
  rightCode: {
    type: 'textarea',
    label: 'Правый виджет — код',
    section: 'right',
    default: '',
    rows: 12,
  },
}
