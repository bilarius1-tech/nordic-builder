import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'

export const pricingCalculator01Schema: BlockSchema = {
  ...makeSectionSkinSchema({ backgroundSection: 'background', contentSection: 'content', includeTextColorOverrides: true }),

  accentColor: {
    type: 'color',
    label: 'Акцентный цвет',
    default: '#2C5F2D',
    section: 'content',
  },

  styleVariant: {
    type: 'select',
    label: 'Стиль',
    default: 'classic',
    section: 'content',
    options: [{ label: 'Classic', value: 'classic' }],
  },

  title: { type: 'text', label: 'Заголовок', default: 'Рассчитайте стоимость', section: 'content' },
  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
    default: 'Выберите услуги и получите ориентировочную цену. Итог обновляется мгновенно.',
    rows: 3,
    section: 'content',
  },

  currency: { type: 'text', label: 'Валюта', default: '₽', section: 'pricing', description: 'Например: ₽ / $ / €' },

  billingEnabled: { type: 'boolean', label: 'Показывать переключатель периода', default: true, section: 'pricing' },
  billingDefaultPeriodId: {
    type: 'text',
    label: 'Период по умолчанию (id)',
    default: 'oneTime',
    section: 'pricing',
  },
  billingPeriods: {
    type: 'repeater',
    label: 'Периоды',
    section: 'pricing',
    fields: {
      id: { type: 'text', label: 'ID', default: 'oneTime' },
      label: { type: 'text', label: 'Название', default: 'Разово' },
      suffix: { type: 'text', label: 'Суффикс', default: '' },
    },
  },

  showBreakdown: { type: 'boolean', label: 'Показывать детализацию', default: true, section: 'layout' },

  showCta: { type: 'boolean', label: 'Показывать CTA', default: true, section: 'content' },
  ctaLabel: { type: 'text', label: 'CTA: текст', default: 'Получить точный расчёт', section: 'content', showIf: (d) => !!(d as any)?.showCta },
  ctaLink: { type: 'link', label: 'CTA: ссылка', section: 'content', showIf: (d) => !!(d as any)?.showCta },

  items: {
    type: 'repeater',
    label: 'Позиции калькулятора',
    section: 'table',
    fields: {
      id: { type: 'text', label: 'ID', default: 'item' },
      title: { type: 'text', label: 'Название', default: 'Услуга' },
      description: { type: 'textarea', label: 'Описание', default: '', rows: 2 },
      kind: {
        type: 'select',
        label: 'Тип',
        default: 'toggle',
        options: [
          { label: 'Чекбокс', value: 'toggle' },
          { label: 'Количество', value: 'qty' },
        ],
      },
      defaultEnabled: { type: 'boolean', label: 'Включено по умолчанию', default: true },
      defaultQty: { type: 'text', label: 'Кол-во по умолчанию', default: '1', showIf: (d) => String((d as any)?.kind || '') === 'qty' },
      min: { type: 'text', label: 'Мин', default: '0', showIf: (d) => String((d as any)?.kind || '') === 'qty' },
      max: { type: 'text', label: 'Макс', default: '30', showIf: (d) => String((d as any)?.kind || '') === 'qty' },
      step: { type: 'text', label: 'Шаг', default: '1', showIf: (d) => String((d as any)?.kind || '') === 'qty' },

      amountByPeriod: {
        type: 'object',
        label: 'Стоимость по периодам',
        fields: {
          oneTime: { type: 'text', label: 'One-time (число)', default: '0' },
          monthly: { type: 'text', label: 'Monthly (число)', default: '0' },
          yearly: { type: 'text', label: 'Yearly (число)', default: '0' },
        },
      },
    },
  },
}
