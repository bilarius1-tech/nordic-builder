import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeSeoTitleTagSchema, makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const advantagesMagazine01Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  ...makeTypographyDesktopMobileSchema({ section: 'content' }),

  backgroundType: {
    type: 'select',
    label: 'Фон: тип',
    default: 'gradient',
    options: [
      { label: 'Градиент', value: 'gradient' },
      { label: 'Цвет', value: 'color' },
      { label: 'Изображение', value: 'image' },
    ],
  },
  backgroundColor: {
    type: 'color',
    label: 'Фон: цвет',
    default: '#F6F7F5',
    showIf: (d) => d.backgroundType === 'color',
  },
  gradientStart: {
    type: 'color',
    label: 'Градиент: начало',
    default: '#F6F7F5',
    showIf: (d) => d.backgroundType === 'gradient',
  },
  gradientEnd: {
    type: 'color',
    label: 'Градиент: конец',
    default: '#E7ECE8',
    showIf: (d) => d.backgroundType === 'gradient',
  },
  backgroundImage: {
    type: 'image',
    label: 'Фон: изображение',
    recommendedSize: '1920x1080',
    aspectRatio: 16 / 9,
    showIf: (d) => d.backgroundType === 'image',
  },
  backgroundImageAlt: {
    type: 'text',
    label: 'Фон: Alt-текст',
    default: '',
    showIf: (d) => d.backgroundType === 'image',
  },
  imageOverlay: {
    type: 'boolean',
    label: 'Фон: затемнение',
    default: true,
    showIf: (d) => d.backgroundType === 'image',
  },
  imageOverlayOpacity: {
    type: 'select',
    label: 'Фон: интенсивность',
    default: '35',
    options: [
      { label: 'Лёгкое 20%', value: '20' },
      { label: 'Среднее 35%', value: '35' },
      { label: 'Сильное 55%', value: '55' },
    ],
    showIf: (d) => d.backgroundType === 'image' && d.imageOverlay,
    disabledIf: (d) => !d.imageOverlay,
  },

  kicker: { type: 'text', label: 'Кикер', default: 'Почему мы' },
  title: { type: 'text', label: 'Заголовок', default: 'Преимущества в журнальном стиле', required: true },
  ...makeSeoTitleTagSchema({
    defaultTag: 'h2',
  }),
  subtitle: { type: 'textarea', label: 'Подзаголовок', default: 'Коротко, чисто, с воздухом.', rows: 3 },

  accentColor: { type: 'color', label: 'Акцентный цвет', default: '#2C5F2D' },
  cardStyle: {
    type: 'select',
    label: 'Карточки: стиль',
    default: 'glass',
    options: [
      { label: 'Стекло', value: 'glass' },
      { label: 'Плотные', value: 'solid' },
    ],
  },
  columns: {
    type: 'select',
    label: 'Колонки',
    default: '3',
    options: [
      { label: '2', value: '2' },
      { label: '3', value: '3' },
      { label: '4', value: '4' },
    ],
  },

  items: {
    type: 'repeater',
    label: 'Преимущества',
    description: 'Иконка берётся из медиабиблиотеки (Icon Picker). Цвет можно менять в выборе иконки.',
    fields: {
      icon: {
        type: 'icon',
        label: 'Иконка',
        default: { icon: 'fa-star', style: 'fas', color: '#2C5F2D' },
      },
      title: { type: 'text', label: 'Заголовок', default: 'Преимущество' },
      badge: { type: 'text', label: 'Бейдж (опционально)', default: 'Nordic' },
      text: { type: 'textarea', label: 'Описание', default: 'Короткая подача.', rows: 2 },
      link: { type: 'link', label: 'Ссылка (опционально)' },
    },
  },
}
