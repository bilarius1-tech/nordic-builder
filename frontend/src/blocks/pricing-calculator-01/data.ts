export type PricingPeriod = {
  id: string
  label: string
  suffix?: string
}

export type PricingCalcItem = {
  id: string
  title: string
  description?: string
  kind: 'toggle' | 'qty'
  defaultEnabled?: boolean
  defaultQty?: number
  min?: number
  max?: number
  step?: number

  amountByPeriod: Record<string, string>
}

export const pricingCalculator01Default = {
  backgroundPreset: 'light',
  autoTone: true,
  useCustomTextColors: false,

  overrides: {
    elements: {},
  },

  accentColor: '#2C5F2D',

  styleVariant: 'classic',

  title: 'Рассчитайте стоимость',
  subtitle: 'Выберите услуги и получите ориентировочную цену. Итог обновляется мгновенно.',

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  currency: '₽',

  billingEnabled: true,
  billingDefaultPeriodId: 'oneTime',
  billingPeriods: [
    { id: 'oneTime', label: 'Разово', suffix: '' },
    { id: 'monthly', label: 'В месяц', suffix: '/мес' },
  ] as PricingPeriod[],

  showBreakdown: true,
  showCta: true,
  ctaLabel: 'Получить точный расчёт',
  ctaLink: { kind: 'external', href: 'https://t.me/yourusername', target: '_blank' },

  items: [
    {
      id: 'design',
      title: 'Дизайн (UI)',
      description: 'Уникальный дизайн под задачу.',
      kind: 'toggle',
      defaultEnabled: true,
      amountByPeriod: { oneTime: '25000', monthly: '0' },
    },
    {
      id: 'layout',
      title: 'Верстка + адаптив',
      description: 'Чистая верстка + мобильная версия.',
      kind: 'toggle',
      defaultEnabled: true,
      amountByPeriod: { oneTime: '18000', monthly: '0' },
    },
    {
      id: 'seo',
      title: 'SEO базовое',
      description: 'Метатеги, микроразметка, скорость.',
      kind: 'toggle',
      defaultEnabled: false,
      amountByPeriod: { oneTime: '9000', monthly: '0' },
    },
    {
      id: 'pages',
      title: 'Доп. страницы',
      description: 'Укажите количество страниц.',
      kind: 'qty',
      defaultEnabled: true,
      defaultQty: 2,
      min: 0,
      max: 30,
      step: 1,
      amountByPeriod: { oneTime: '3500', monthly: '0' },
    },
    {
      id: 'support',
      title: 'Поддержка',
      description: 'Обновления и мелкие правки.',
      kind: 'toggle',
      defaultEnabled: false,
      amountByPeriod: { oneTime: '0', monthly: '4900' },
    },
  ] as PricingCalcItem[],
}
