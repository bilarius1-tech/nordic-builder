import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeCardSurfaceSchema } from '@/blocks/_shared/schemaPresets'

export const pricingCards01Schema: BlockSchema = {
  ...makeSectionSkinSchema({ backgroundSection: 'background', contentSection: 'content', includeTextColorOverrides: true }),

  // Surfaces / cards (per-block overrides over Global Design tokens)
  ...makeCardSurfaceSchema({ section: 'background', group: 'Плашки, бордюры и тени' }),

  accentColor: {
    type: 'color',
    label: 'Акцентный цвет',
    default: '#2C5F2D',
    section: 'other',
    tab: 'layout',
    group: 'Цвета',
    groupOrder: 10,
    order: 10,
  },

  styleVariant: {
    type: 'select',
    label: 'Стиль',
    default: 'classic',
    section: 'other',
    tab: 'layout',
    group: 'Блок',
    groupOrder: 5,
    options: [{ label: 'Classic', value: 'classic' }],
    order: 5,
    advanced: true,
  },

  title: {
    type: 'text',
    label: 'Заголовок',
    default: 'Прайсы',
    section: 'content',
    tab: 'content',
    group: 'Хедер',
    groupOrder: 10,
    order: 10,
  },
  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
    default: 'Выберите тариф и оставьте заявку — без корзины и оплаты.',
    rows: 3,
    section: 'content',
    tab: 'content',
    group: 'Хедер',
    groupOrder: 10,
    order: 20,
  },

  billingEnabled: {
    type: 'boolean',
    label: 'Показывать переключатель периода',
    default: true,
    section: 'content',
    tab: 'content',
    group: 'Периоды',
    groupOrder: 20,
    order: 30,
  },
  billingHint: {
    type: 'text',
    label: 'Подсказка/бейдж (например “-20% за год”)',
    default: 'Скидка при оплате за год',
    section: 'content',
    tab: 'content',
    group: 'Периоды',
    groupOrder: 20,
    order: 40,
    showIf: (d) => d?.billingEnabled !== false,
  },
  billingDefaultPeriodId: {
    type: 'text',
    label: 'Период по умолчанию (id)',
    default: 'monthly',
    section: 'content',
    tab: 'content',
    group: 'Периоды',
    groupOrder: 20,
    description: 'Должен совпадать с id в “Периоды”. Например: monthly / yearly.',
    order: 50,
    advanced: true,
    showIf: (d) => d?.billingEnabled !== false,
  },
  billingPeriods: {
    type: 'repeater',
    label: 'Периоды',
    section: 'content',
    tab: 'content',
    group: 'Периоды',
    groupOrder: 20,
    fields: {
      id: { type: 'text', label: 'ID', default: 'monthly', order: 10, advanced: true },
      label: { type: 'text', label: 'Название', default: 'Месяц', order: 20 },
    },
    order: 60,
    showIf: (d) => d?.billingEnabled !== false,
  },

  columnsDesktop: {
    type: 'select',
    label: 'Колонки (десктоп)',
    default: '3',
    section: 'other',
    tab: 'layout',
    group: 'Лейаут',
    groupOrder: 30,
    options: [
      { label: '2', value: '2' },
      { label: '3', value: '3' },
      { label: '4', value: '4' },
    ],
    order: 10,
  },

  showBadges: {
    type: 'boolean',
    label: 'Показывать бейджи',
    default: true,
    section: 'other',
    tab: 'layout',
    group: 'Видимость',
    groupOrder: 40,
    order: 20,
  },
  showOldPrice: {
    type: 'boolean',
    label: 'Показывать старую цену',
    default: true,
    section: 'other',
    tab: 'layout',
    group: 'Видимость',
    groupOrder: 40,
    order: 30,
  },
  showPriceNote: {
    type: 'boolean',
    label: 'Показывать подпись к цене',
    default: true,
    section: 'other',
    tab: 'layout',
    group: 'Видимость',
    groupOrder: 40,
    order: 40,
    advanced: true,
  },
  showFeatures: {
    type: 'boolean',
    label: 'Показывать список фич',
    default: true,
    section: 'other',
    tab: 'layout',
    group: 'Видимость',
    groupOrder: 40,
    order: 50,
  },

  plans: {
    type: 'repeater',
    label: 'Тарифы',
    section: 'content',
    tab: 'content',
    group: 'Тарифы',
    groupOrder: 30,
    fields: {
      id: { type: 'text', label: 'ID', default: 'plan', order: 10, advanced: true },
      name: { type: 'text', label: 'Название', default: 'Тариф', order: 20 },
      description: { type: 'textarea', label: 'Описание', default: 'Коротко о тарифе.', rows: 2, order: 30 },
      badgeText: { type: 'text', label: 'Бейдж', default: '', order: 40 },
      isFeatured: { type: 'boolean', label: 'Выделить как главный', default: false, order: 50 },

      priceByPeriod: {
        type: 'object',
        label: 'Цены по периодам',
        order: 60,
        fields: {
          monthly: {
            type: 'object',
            label: 'Monthly',
            order: 10,
            fields: {
              priceText: { type: 'text', label: 'Цена', default: '9 990 ₽', order: 10 },
              oldPriceText: { type: 'text', label: 'Старая цена', default: '', order: 20 },
            },
          },
          yearly: {
            type: 'object',
            label: 'Yearly',
            order: 20,
            fields: {
              priceText: { type: 'text', label: 'Цена', default: '89 000 ₽', order: 10 },
              oldPriceText: { type: 'text', label: 'Старая цена', default: '', order: 20 },
            },
          },
        },
      },

      priceNote: { type: 'text', label: 'Подпись (например “за проект”)', default: 'за проект', order: 70 },

      ctaLabel: { type: 'text', label: 'CTA: текст', default: 'Оставить заявку', section: 'links', order: 80 },
      ctaLink: { type: 'link', label: 'CTA: ссылка', section: 'links', order: 90 },

      features: {
        type: 'repeater',
        label: 'Фичи (3–7)',
        order: 100,
        fields: {
          text: { type: 'text', label: 'Текст', default: 'Фича', order: 10 },
        },
      },
    },
    order: 100,
  },
}
