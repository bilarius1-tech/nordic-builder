export type FooterLinkItem = {
  label?: string
  link?: any
}

export type FooterColumn = {
  title?: string
  links?: FooterLinkItem[]
}

export const footerMagazine01Default = {
  backgroundPreset: 'dark',
  backgroundColor: '#0B1220',
  autoTone: true,
  tone: 'light',
  useCustomTextColors: false,
  textColor: '#FFFFFF',
  mutedTextColor: '#CBD5F5',

  showLogo: true,
  logoText: 'Nordic Builder',
  logoImage: '',
  description: 'Скандинавский конструктор сайтов для бизнеса.',

  typography: {
    titleDesktopPx: 16,
    titleMobilePx: 16,
    subtitleDesktopPx: 14,
    subtitleMobilePx: 14,
  },

  showPages: true,
  pagesTitle: 'Страницы',

  columns: [
    {
      title: 'Компания',
      links: [
        { label: 'О нас', link: { kind: 'internal', href: '/about', target: '_self' } },
        { label: 'Блог', link: { kind: 'internal', href: '/blog', target: '_self' } },
        { label: 'Контакты', link: { kind: 'scroll', href: '#contacts', target: '_self' } },
      ],
    },
    {
      title: 'Сервис',
      links: [
        { label: 'Помощь', link: { kind: 'internal', href: '/help', target: '_self' } },
        { label: 'FAQ', link: { kind: 'internal', href: '/faq', target: '_self' } },
      ],
    },
  ] as FooterColumn[],

  showSocials: true,
  socials: [
    { icon: { icon: 'fa-vk', style: 'fab', color: '#FFFFFF' }, link: { kind: 'external', href: 'https://vk.com', target: '_blank' } },
    { icon: { icon: 'fa-youtube', style: 'fab', color: '#FFFFFF' }, link: { kind: 'external', href: 'https://youtube.com', target: '_blank' } },
    { icon: { icon: 'fa-telegram', style: 'fab', color: '#FFFFFF' }, link: { kind: 'external', href: 'https://t.me', target: '_blank' } },
  ],

  showContacts: true,
  email: 'support@nordic.ru',
  phone: '+7 (999) 123‑45‑67',
  address: 'г. Москва, ул. Примерная, 10',

  showBottomBar: true,
  bottomLeft: '© Nordic Builder, 2026',
  bottomRight: 'Политика обработки данных',
  bottomRightLink: { kind: 'internal', href: '/privacy', target: '_self' },
}
