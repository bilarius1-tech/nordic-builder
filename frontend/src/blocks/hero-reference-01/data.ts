export const heroReference01Default = {
  // Background
  backgroundImage: '/1.jpg',
  backgroundImageAlt: 'Фоновое фото',
  backgroundPosition: 'center',

  backgroundVideoEnabled: false,
  backgroundVideoSrc: '',
  backgroundVideoPoster: '',
  backgroundVideoPosterAlt: '',

  overlayMode: 'gradient',
  overlayColor: 'var(--color-text)',
  overlayOpacity: 60,
  overlayGradientFrom: 'var(--color-text)',
  overlayGradientTo: 'transparent',
  overlayGradientAngle: 120,

  tone: 'light',
  accentColor: 'var(--color-primary)',

  // Badge
  showBadge: true,
  badgeText: 'Референсный блок',
  badgeIcon: { icon: 'fa-star', style: 'fas', color: 'var(--color-accent)' },

  // Copy
  title: 'Собираем единый стандарт сайдбара — и он работает в блоках',
  titleTag: 'h1',
  subtitle:
    'Этот блок специально создан как эталон: фон (фото/видео), медиа (фото/видео), иконки, плашки и кнопки + on-canvas overrides. Дальше по нему можно мигрировать остальные блоки.',

  // Media panel
  mediaMode: 'image',
  mediaImage: '/1.jpg',
  mediaImageAlt: 'Медиа: изображение',
  mediaVideoSrc: '',
  mediaVideoPoster: '',
  mediaVideoPosterAlt: '',

  // Meta row
  showMeta: true,
  metaItems: [
    { id: 'm1', icon: { icon: 'fa-rocket', style: 'fas', color: 'var(--color-accent)' }, text: 'Быстрый референс' },
    { id: 'm2', icon: { icon: 'fa-shield-alt', style: 'fas', color: 'var(--color-accent)' }, text: 'Предсказуемый UX' },
  ],

  // Feature items
  showFeatures: true,
  featureItems: [
    { id: 'f1', icon: { icon: 'fa-check', style: 'fas', color: 'var(--color-primary)' }, text: 'Заголовки/кнопки редактируются на холсте' },
    { id: 'f2', icon: { icon: 'fa-check', style: 'fas', color: 'var(--color-primary)' }, text: 'Overrides управляются из единой панели' },
    { id: 'f3', icon: { icon: 'fa-check', style: 'fas', color: 'var(--color-primary)' }, text: 'Фон/медиа остаются во вкладке “Контент”' },
  ],

  // Stats
  showStats: true,
  stats: [
    { id: 's1', value: '1', label: 'референс' },
    { id: 's2', value: '2', label: 'кнопки' },
    { id: 's3', value: '∞', label: 'миграций' },
  ],

  // Buttons
  showPrimary: true,
  primaryText: 'Связаться',
  primaryLink: { kind: 'custom', href: '#contact', target: '_self' },

  showSecondary: true,
  secondaryText: 'Посмотреть примеры',
  secondaryLink: { kind: 'scroll', href: '#blocks', target: '_self' },

  overrides: {
    elements: {},
  },
}
