export const menuMagazine02Default = {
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

  overflowEnabled: true,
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

  // минимализм: без правых элементов
  showSocials: false,
  socials: [],

  showPhone: false,
  phoneText: '+7 (999) 123-45-67',
  phoneLink: { kind: 'phone', href: '+79991234567', target: '_self' },

  showCta: false,
  ctaText: 'Оставить заявку',
  ctaLink: { kind: 'scroll', href: '#contacts', target: '_self' },

  menuItemFontSize: '14',
  showMenuSeparators: true,
  menuSeparatorStyle: 'dot',
  itemRadius: '12',
}
