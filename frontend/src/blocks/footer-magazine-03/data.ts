export type FooterLinkItem = {
  label?: string
  link?: any
}

export type FooterColumn = {
  title?: string
  links?: FooterLinkItem[]
}

export const footerMagazine03Default = {
  backgroundPreset: 'dark',
  backgroundColor: '#0F172A',
  autoTone: true,
  tone: 'light',
  useCustomTextColors: false,
  textColor: '#FFFFFF',
  mutedTextColor: '#94A3B8',

  showLogo: true,
  logoText: 'Nordic Builder',
  logoImage: '',
  description: 'Создавайте сайты быстрее с Nordic Builder.',

  showImage: true,
  imageSrc: '/1.jpg',
  imageAlt: 'Превью продукта',

  showCta: true,
  ctaText: 'Запросить демо',
  ctaLink: { kind: 'scroll', href: '#contacts', target: '_self' },

  showPages: true,
  pagesTitle: 'Навигация',

  columns: [
    {
      title: 'Ресурсы',
      links: [
        { label: 'Документация', link: { kind: 'internal', href: '/docs', target: '_self' } },
        { label: 'Помощь', link: { kind: 'internal', href: '/help', target: '_self' } },
        { label: 'Комьюнити', link: { kind: 'internal', href: '/community', target: '_self' } },
      ],
    },
    {
      title: 'Компания',
      links: [
        { label: 'О нас', link: { kind: 'internal', href: '/about', target: '_self' } },
        { label: 'Блог', link: { kind: 'internal', href: '/blog', target: '_self' } },
        { label: 'Вакансии', link: { kind: 'internal', href: '/careers', target: '_self' } },
      ],
    },
  ] as FooterColumn[],

  showSocials: true,
  socials: [
    { icon: { icon: 'fa-vk', style: 'fab', color: '#FFFFFF' }, link: { kind: 'external', href: 'https://vk.com', target: '_blank' } },
    { icon: { icon: 'fa-telegram', style: 'fab', color: '#FFFFFF' }, link: { kind: 'external', href: 'https://t.me', target: '_blank' } },
  ],

  showContacts: true,
  email: 'hello@nordic.ru',
  phone: '+7 (999) 123‑45‑67',
  address: 'г. Москва, ул. Примерная, 10',

  showBottomBar: true,
  bottomLeft: '© Nordic Builder, 2026',
  bottomRight: 'Политика обработки данных',
  bottomRightLink: { kind: 'internal', href: '/privacy', target: '_self' },
}
