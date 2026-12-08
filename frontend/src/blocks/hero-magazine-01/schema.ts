import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeSeoTitleTagSchema } from '@/blocks/_shared/schemaPresets'

export const heroMagazine01Schema: BlockSchema = {
  ...makeSectionSkinSchema({ includeTextColorOverrides: false }),

  // Background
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
    default: 'var(--color-background)',
    showIf: (d) => d.backgroundType === 'color',
  },
  gradientStart: {
    type: 'color',
    label: 'Градиент: начало',
    default: 'var(--color-background)',
    showIf: (d) => d.backgroundType === 'gradient',
  },
  gradientEnd: {
    type: 'color',
    label: 'Градиент: конец',
    default: 'var(--color-surface)',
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
    label: 'Фон: ALT изображения',
    default: '',
    advanced: true,
    section: 'media',
    description: 'Описание изображения для доступности. Для CSS-фона не отображается, но сохраняется в данных/экспорте.',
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
    default: '40',
    advanced: true,
    options: [
      { label: 'Лёгкое 20%', value: '20' },
      { label: 'Среднее 40%', value: '40' },
      { label: 'Сильное 60%', value: '60' },
    ],
    showIf: (d) => d.backgroundType === 'image' && d.imageOverlay,
    disabledIf: (d) => !d.imageOverlay,
  },

  // Content
  kicker: {
    type: 'text',
    label: 'Кикер (над заголовком)',
    default: 'Nordic Journal',
    placeholder: 'Например: Nordic Journal',
  },
  typography: {
    type: 'group',
    label: 'Типографика (desktop/mobile)',
    section: 'content',
    advanced: true,
    description: 'Размеры задаются в px. Блок задаёт только --nb-font-size, а масштаб берётся из глобального дизайна (heading/subheading scale). В mobile preview размер фиксируется в mobile px.',
    fields: {
      titleDesktopPx: { type: 'number', label: 'Заголовок — desktop', default: 60, min: 24, max: 160, step: 1, unit: 'px' },
      titleMobilePx: { type: 'number', label: 'Заголовок — mobile', default: 32, min: 18, max: 120, step: 1, unit: 'px' },
      subtitleDesktopPx: { type: 'number', label: 'Подзаголовок — desktop', default: 18, min: 12, max: 64, step: 1, unit: 'px' },
      subtitleMobilePx: { type: 'number', label: 'Подзаголовок — mobile', default: 16, min: 10, max: 48, step: 1, unit: 'px' },
    },
  },
  title: {
    type: 'text',
    label: 'Заголовок',
    default: 'Скандинавский журнал. Новый выпуск.',
    required: true,
  },
  ...makeSeoTitleTagSchema({
    defaultTag: 'h1',
    description: 'Рекомендуем: на странице должен быть один H1. Остальные hero можно сделать H2/H3.',
  }),
  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
    default: 'Минимализм, воздух, типографика и фотоконтент. Собираем лендинги как редакторскую полосу.',
    rows: 3,
  },
  metaLine: {
    type: 'text',
    label: 'Мета-строка',
    default: 'Январь 2026 · 7 минут чтения',
  },

  coverImage: {
    type: 'image',
    label: 'Обложка (изображение)',
    recommendedSize: '1400x1600',
    aspectRatio: 7 / 8,
  },
  coverImageAlt: {
    type: 'text',
    label: 'ALT для обложки',
    default: 'Обложка выпуска',
    advanced: true,
    section: 'media',
  },
  coverAlt: {
    type: 'text',
    label: 'Alt для обложки',
    default: 'Обложка выпуска',
    advanced: true,
  },

  coverLabel: {
    type: 'text',
    label: 'Подпись под обложкой (лейбл)',
    default: 'Обложка',
    advanced: true,
    description: 'Небольшая подпись под изображением обложки справа.',
  },
  coverCardTitle: {
    type: 'text',
    label: 'Заголовок под обложкой',
    default: '',
    advanced: true,
    description: 'Если пусто — используется основной заголовок блока.',
  },

  showButton: {
    type: 'boolean',
    label: 'Показывать кнопку',
    default: true,
  },
  buttonText: {
    type: 'text',
    label: 'Текст кнопки',
    default: 'Читать выпуск',
    showIf: (d) => !!d.showButton,
  },
  buttonLink: {
    type: 'link',
    label: 'Ссылка кнопки',
    showIf: (d) => !!d.showButton,
  },

  showHighlights: {
    type: 'boolean',
    label: 'Показывать хайлайты',
    default: true,
  },
  highlights: {
    type: 'repeater',
    label: 'Хайлайты (3–6)',
    description: 'Повторяемые пункты: удобно для преимуществ/фактов/содержания выпуска.',
    showIf: (d) => !!d.showHighlights,
    fields: {
      title: { type: 'text', label: 'Заголовок', default: 'Тема' },
      text: { type: 'textarea', label: 'Описание', default: 'Коротко и по делу.', rows: 2 },
      link: { type: 'link', label: 'Ссылка (опционально)' },
    },
  },

  useCustomTextColors: {
    type: 'boolean',
    label: 'Переопределить цвета текста вручную',
    default: false,
    advanced: true,
  },
  textColor: {
    type: 'color',
    label: 'Цвет основного текста',
    default: 'var(--color-text)',
    advanced: true,
    showIf: (d) => !!d.useCustomTextColors,
  },
  mutedTextColor: {
    type: 'color',
    label: 'Цвет вторичного текста',
    default: 'var(--color-text-muted)',
    advanced: true,
    showIf: (d) => !!d.useCustomTextColors,
  },
}
