export type PricingPeriod = {
  id: string
  label: string
}

export type PricingPlanFeature = {
  text: string
}

export type PricingPlan = {
  id: string
  name: string
  description: string
  badgeText: string
  isFeatured: boolean

  priceByPeriod: Record<string, { priceText: string; oldPriceText?: string }>
  priceNote: string

  ctaLabel: string
  ctaLink: any

  features: PricingPlanFeature[]
}

export const pricingCards01Default = {
  backgroundPreset: 'light',
  autoTone: true,
  useCustomTextColors: false,

  overrides: {
    elements: {},
  },

  accentColor: '#2C5F2D',

  styleVariant: 'classic',

  title: 'Прайсы',
  subtitle: 'Выберите тариф и оставьте заявку — без корзины и оплаты.',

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
  billingHint: 'Скидка при оплате за год',

  columnsDesktop: 3,
  showBadges: true,
  showOldPrice: true,
  showPriceNote: true,
  showFeatures: true,

  plans: [
    {
      id: 'basic',
      name: 'Базовый',
      description: 'Для старта: лендинг + поддержка.',
      badgeText: '',
      isFeatured: false,
      priceByPeriod: {
        monthly: { priceText: '9 990 ₽', oldPriceText: '12 990 ₽' },
        yearly: { priceText: '89 000 ₽', oldPriceText: '119 000 ₽' },
      },
      priceNote: 'за проект',
      ctaLabel: 'Оставить заявку',
      ctaLink: { kind: 'external', href: 'https://t.me/yourusername', target: '_blank' },
      features: [{ text: '1 страница' }, { text: 'Дизайн + верстка' }, { text: 'Подключение домена' }],
    },
    {
      id: 'pro',
      name: 'Бизнес',
      description: 'Самый популярный: сайт + контент.',
      badgeText: 'Хит',
      isFeatured: true,
      priceByPeriod: {
        monthly: { priceText: '19 990 ₽', oldPriceText: '24 990 ₽' },
        yearly: { priceText: '179 000 ₽', oldPriceText: '239 000 ₽' },
      },
      priceNote: 'за проект',
      ctaLabel: 'Написать в Telegram',
      ctaLink: { kind: 'external', href: 'https://t.me/yourusername', target: '_blank' },
      features: [{ text: 'до 5 страниц' }, { text: 'Тексты (редактура)' }, { text: '2 итерации правок' }],
    },
    {
      id: 'max',
      name: 'MAX',
      description: 'Для запусков: упаковка и стратегия.',
      badgeText: 'Выгодно',
      isFeatured: false,
      priceByPeriod: {
        monthly: { priceText: '39 990 ₽' },
        yearly: { priceText: '349 000 ₽' },
      },
      priceNote: 'за проект',
      ctaLabel: 'Созвон',
      ctaLink: { kind: 'phone', href: '+79990000000', target: '_self' },
      features: [{ text: 'до 12 страниц' }, { text: 'Воронка и CTA' }, { text: 'A/B гипотезы' }],
    },
  ] as PricingPlan[],
}
