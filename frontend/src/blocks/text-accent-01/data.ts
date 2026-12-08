export const textAccent01Default = {
  backgroundPreset: 'light',
  backgroundColor: '#FFFFFF',
  autoTone: true,
  tone: 'dark',

  useCustomTextColors: false,
  textColor: '#0B1220',
  mutedTextColor: '#64748B',
  accentColor: '#2C5F2D',

  kicker: 'Ключевые тезисы',
  titleTag: 'h2',
  title: 'Большой акцентный текст, который читается как манифест',
  lead: '1–2 строки пояснения. Здесь — смысл, контекст и обещание результата.',

  typography: {
    titleDesktopPx: 72,
    titleMobilePx: 30,
    subtitleDesktopPx: 18,
    subtitleMobilePx: 16,
  },

  items: [
    { label: '01', text: 'Коротко. Чётко. Без лишнего.' },
    { label: '02', text: 'Точная типографика и воздух.' },
    { label: '03', text: 'Сильный тезис — как заголовок статьи.' },
  ],

  enableReveal: true,
  revealStagger: true,

  mobileTextSize: '30px',

  overrides: { elements: {} },
}
