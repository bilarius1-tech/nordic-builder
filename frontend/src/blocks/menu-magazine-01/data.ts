export const menuMagazine01Default = {
  backgroundPreset: 'light',
  backgroundColor: '#FFFFFF',
  autoTone: true,
  tone: 'dark',

  sticky: true,

  showSectionNav: true,
  sectionNavMode: 'auto',
  sectionNavTitle: 'Разделы',
  sectionNavSticky: true,
  sectionAnchors: [
    { title: 'О нас', link: { kind: 'scroll', href: '#about', target: '_self' } },
    { title: 'Услуги', link: { kind: 'scroll', href: '#services', target: '_self' } },
  ],

  overflowEnabled: false,
  overflowLabel: 'Ещё',

  logoText: 'Nordic',
  logoImage: '',

  showPages: true,

  extraItems: [
    {
      title: 'Услуги',
      link: { kind: 'scroll', href: '#services', target: '_self' },
      children: [
        { title: 'Дизайн', link: { kind: 'scroll', href: '#design', target: '_self' } },
        { title: 'Разработка', link: { kind: 'scroll', href: '#dev', target: '_self' } },
      ],
    },
  ],

  showSocials: true,
  socials: [
    { icon: { icon: 'fa-instagram', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://instagram.com', target: '_blank' } },
    { icon: { icon: 'fa-telegram', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://t.me', target: '_blank' } },
  ],

  showPhone: true,
  phoneText: '+7 (999) 123-45-67',
  phoneLink: { kind: 'phone', href: '+79991234567', target: '_self' },

  showCta: true,
  ctaText: 'Оставить заявку',
  ctaLink: { kind: 'scroll', href: '#contacts', target: '_self' },

  menuItemFontSize: '13',
  itemRadius: '12',
}
