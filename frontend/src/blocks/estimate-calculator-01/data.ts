export const estimateCalculator01Default = {
  overrides: {
    elements: {},
  },

  title: 'Смета услуг',
  subtitle: 'Соберите смету из готовых позиций и сразу получите итоговую сумму. Можно включать/выключать опции и менять количество.',

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  currency: '₽',
  priceRangePercent: 0,
  showBreakdown: true,

  // CTA
  button1Text: 'Позвонить',
  button1Link: 'tel:+79990000000',
  button2Text: 'Написать в Telegram',
  button2Link: 'https://t.me/nordic_builders',

  // Example: бухгалтерские услуги
  items: [
    {
      id: 'acc_monthly',
      title: 'Бухгалтерское сопровождение (месяц)',
      unit: 'мес',
      qty: 1,
      min: 1,
      max: 24,
      step: 1,
      unitPrice: 25000,
      userToggle: false,
      defaultEnabled: true,
    },
    {
      id: 'acc_reports',
      title: 'Сдача отчётности',
      unit: 'усл',
      qty: 1,
      min: 1,
      max: 1,
      step: 1,
      unitPrice: 8000,
      userToggle: true,
      toggleLabel: 'Сдача отчётности',
      defaultEnabled: true,
    },
    {
      id: 'acc_payroll',
      title: 'Зарплата и кадры',
      unit: 'мес',
      qty: 1,
      min: 1,
      max: 24,
      step: 1,
      unitPrice: 12000,
      userToggle: true,
      toggleLabel: 'Зарплата и кадры',
      defaultEnabled: false,
    },
    {
      id: 'acc_consult',
      title: 'Консультации',
      unit: 'час',
      qty: 2,
      min: 0,
      max: 100,
      step: 1,
      unitPrice: 3500,
      userToggle: true,
      toggleLabel: 'Консультации',
      defaultEnabled: true,
    },
  ],
}
