import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeSeoTitleTagSchema } from '@/blocks/_shared/schemaPresets'

export const bentoGridSchema: BlockSchema = {
  ...makeSectionSkinSchema({
    backgroundSection: 'background',
    contentSection: 'content',
    includeTextColorOverrides: true,
  }),

  kicker: { type: 'text', label: 'Кикер', default: 'СЕТКИ', section: 'content' as any },
  title: { type: 'text', label: 'Заголовок', default: 'Bento-сетка для офферов и карточек', required: true, section: 'content' as any },
  ...makeSeoTitleTagSchema({
    section: 'content',
    defaultTag: 'h2',
  }),
  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
    default: 'Готовые варианты раскладок: под услуги, продукты, портфолио или преимущества. На мобилке — одна колонка.',
    rows: 3,
    section: 'content' as any,
  },

  accentColor: { type: 'color', label: 'Акцентный цвет', default: '#2C5F2D', section: 'design' as any },
  cardStyle: {
    type: 'select',
    label: 'Карточки: стиль',
    default: 'solid',
    section: 'design' as any,
    options: [
      { label: 'Плотные', value: 'solid' },
      { label: 'Стекло', value: 'glass' },
    ],
  },
  layoutStyle: {
    type: 'select',
    label: 'Вариант сетки',
    default: '01',
    section: 'design' as any,
    options: [
      { label: '01 — 3 колонки', value: '01' },
      { label: '02 — Колонка + стек справа', value: '02' },
      { label: '03 — Wide + stack', value: '03' },
      { label: '04 — Stack + wide', value: '04' },
      { label: '05 — Мозаика 2×2', value: '05' },
      { label: '06 — Hero + 3 карточки', value: '06' },
    ],
  },

  cards: {
    type: 'repeater',
    label: 'Карточки (0..4)',
    section: 'content' as any,
    description: 'Карточки используются как фиксированный набор: A–D (первые 4). Иконки берутся из Icon Picker.',
    fields: {
      icon: {
        type: 'icon',
        label: 'Иконка (опционально)',
        default: { icon: 'fa-border-all', style: 'fas', color: '#2C5F2D' },
      },
      badge: { type: 'text', label: 'Бейдж (опционально)', default: 'Сетки' },
      title: { type: 'text', label: 'Заголовок', default: 'Заголовок карточки', required: true },
      text: { type: 'textarea', label: 'Текст', default: 'Короткое описание в 1–3 строки.', rows: 3 },
      image: { type: 'image', label: 'Изображение (опционально)', recommendedSize: '1600x1200', aspectRatio: 4 / 3 },
      imageAlt: { type: 'text', label: 'Изображение: alt (SEO)', default: '' },
      mediaPlacement: {
        type: 'select',
        label: 'Медиа: расположение',
        default: 'bottom',
        options: [
          { label: 'Сверху', value: 'top' },
          { label: 'Снизу', value: 'bottom' },
          { label: 'Скрыть', value: 'none' },
        ],
      },
      mediaRatio: {
        type: 'select',
        label: 'Медиа: пропорции',
        default: '4:3',
        options: [
          { label: '1:1', value: '1:1' },
          { label: '4:3', value: '4:3' },
          { label: '16:9', value: '16:9' },
          { label: '3:4', value: '3:4' },
        ],
        showIf: (d) => String((d as any)?.mediaPlacement || 'bottom') !== 'none',
      },
      showButton: { type: 'boolean', label: 'Показывать кнопку', default: true },
      buttonText: { type: 'text', label: 'Текст кнопки', default: 'Подробнее' },
      link: { type: 'link', label: 'Ссылка (опционально)' },
    },
  },
}
