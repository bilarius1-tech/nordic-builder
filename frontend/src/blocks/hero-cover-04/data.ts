export const heroCover04Default = {
  backgroundImage: '/1.jpg',
  backgroundImageAlt: 'Фоновое фото',
  backgroundPosition: 'center',
  overlayMode: 'gradient',
  overlayColor: 'var(--color-text)',
  overlayOpacity: 55,
  overlayGradientFrom: 'var(--color-text)',
  overlayGradientTo: 'transparent',
  overlayGradientAngle: 120,
  tone: 'light',

  accentColor: 'var(--color-primary)',
  contentAlign: 'left',
  contentMaxWidth: 620,

  showBadge: true,
  badgeText: 'Стратегия роста',
  badgeIcon: { icon: 'fa-star', style: 'fas', color: 'var(--color-accent)' },

  title: 'Строим культуру инноваций, которая даёт результат',
  subtitle: 'Помогаем командам перестроить процессы, внедрить эксперименты и получить устойчивый рост за счёт понятной системы работы.',
  typography: {
    titleDesktopPx: 64,
    titleMobilePx: 38,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 17,
  },

  showMeta: true,
  metaItems: [
    {
      id: 'm1',
      icon: { icon: 'fa-rocket', style: 'fas', color: 'var(--color-accent)' },
      text: 'Запуск за 2–4 недели',
    },
    {
      id: 'm2',
      icon: { icon: 'fa-users', style: 'fas', color: 'var(--color-accent)' },
      text: 'Команды 5–200 человек',
    },
  ],

  showFeatures: true,
  featureItems: [
    {
      id: 'f1',
      icon: { icon: 'fa-chart-line', style: 'fas', color: 'var(--color-primary)' },
      text: 'Рост KPI без лишней бюрократии',
    },
    {
      id: 'f2',
      icon: { icon: 'fa-shield-alt', style: 'fas', color: 'var(--color-primary)' },
      text: 'Понятные правила и прозрачные метрики',
    },
    {
      id: 'f3',
      icon: { icon: 'fa-lightbulb', style: 'fas', color: 'var(--color-primary)' },
      text: 'Идеи превращаются в работающие решения',
    },
  ],

  showStats: true,
  stats: [
    { id: 's1', value: '120+', label: 'проектов' },
    { id: 's2', value: '6 лет', label: 'опыта' },
    { id: 's3', value: '92%', label: 'повторных клиентов' },
  ],

  showPrimary: true,
  primaryText: 'Связаться',
  primaryLink: { kind: 'custom', href: '#contact', target: '_self' },

  showSecondary: true,
  secondaryText: 'Смотреть кейсы',
  secondaryLink: { kind: 'scroll', href: '#cases', target: '_self' },

  overrides: {
    elements: {},
  },
}
