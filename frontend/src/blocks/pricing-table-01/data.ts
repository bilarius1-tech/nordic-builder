export type PricingPeriod = {
  id: string
  label: string
}

export type PricingPlan = {
  id: string
  name: string
  badgeText: string
  isFeatured: boolean
  priceByPeriod: Record<string, { priceText: string; oldPriceText?: string }>
  ctaLabel: string
  ctaLink: any
}

export type PricingTableCell = {
  kind: 'bool' | 'text' | 'none'
  bool?: boolean
  text?: string
}

export type PricingTableRow =
  | {
      kind: 'group'
      label: string
    }
  | {
      kind: 'feature'
      label: string
      hint?: string
      cells: PricingTableCell[]
    }

export const pricingTable01Default = {
  backgroundPreset: 'light',
  autoTone: true,
  useCustomTextColors: false,

  overrides: {
    elements: {},
  },

  accentColor: '#2C5F2D',

  styleVariant: 'classic',

  title: 'Сравнение тарифов',
  subtitle: 'Матрица фич и цен. На мобиле — аккордеон по тарифам.',

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  billingEnabled: true,
  billingPeriods: [
    { id: 'monthly', label: 'Месяц' },
    { id: 'yearly', label: 'Год' },
  ] as PricingPeriod[],
  billingDefaultPeriodId: 'monthly',

  mobileMode: 'accordion',
  stickyHeader: true,
  showPrices: true,
  showCtas: true,

  plans: [
    {
      id: 'basic',
      name: 'Базовый',
      badgeText: '',
      isFeatured: false,
      priceByPeriod: {
        monthly: { priceText: '9 990 ₽', oldPriceText: '12 990 ₽' },
        yearly: { priceText: '89 000 ₽', oldPriceText: '119 000 ₽' },
      },
      ctaLabel: 'Заявка',
      ctaLink: { kind: 'external', href: 'https://t.me/yourusername', target: '_blank' },
    },
    {
      id: 'pro',
      name: 'Бизнес',
      badgeText: 'Хит',
      isFeatured: true,
      priceByPeriod: {
        monthly: { priceText: '19 990 ₽', oldPriceText: '24 990 ₽' },
        yearly: { priceText: '179 000 ₽', oldPriceText: '239 000 ₽' },
      },
      ctaLabel: 'Telegram',
      ctaLink: { kind: 'external', href: 'https://t.me/yourusername', target: '_blank' },
    },
    {
      id: 'max',
      name: 'MAX',
      badgeText: 'Выгодно',
      isFeatured: false,
      priceByPeriod: {
        monthly: { priceText: '39 990 ₽' },
        yearly: { priceText: '349 000 ₽' },
      },
      ctaLabel: 'Созвон',
      ctaLink: { kind: 'phone', href: '+79990000000', target: '_self' },
    },
  ] as PricingPlan[],

  rows: [
    { kind: 'group', label: 'База' },
    {
      kind: 'feature',
      label: 'Страницы',
      hint: 'Максимум страниц в проекте',
      cells: [{ kind: 'text', text: '1' }, { kind: 'text', text: 'до 5' }, { kind: 'text', text: 'до 12' }],
    },
    {
      kind: 'feature',
      label: 'Дизайн + верстка',
      cells: [{ kind: 'bool', bool: true }, { kind: 'bool', bool: true }, { kind: 'bool', bool: true }],
    },
    {
      kind: 'feature',
      label: 'Редактура текста',
      cells: [{ kind: 'none' }, { kind: 'bool', bool: true }, { kind: 'bool', bool: true }],
    },
    { kind: 'group', label: 'Маркетинг' },
    {
      kind: 'feature',
      label: 'CTA/воронка',
      cells: [{ kind: 'none' }, { kind: 'text', text: 'база' }, { kind: 'text', text: 'стратегия' }],
    },
    {
      kind: 'feature',
      label: 'A/B гипотезы',
      cells: [{ kind: 'none' }, { kind: 'none' }, { kind: 'bool', bool: true }],
    },
  ] as PricingTableRow[],
}
