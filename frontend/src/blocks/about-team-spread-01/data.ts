export const aboutTeamSpread01Default = {
  backgroundPreset: 'light',
  autoTone: true,
  useCustomTextColors: false,

  title: 'О компании',
  titleTag: 'h2',
  subtitle: 'Коротко рассказываем, чем живёт команда и как мы работаем.',

  body: 'Мы делаем проекты под ключ: продумываем детали, держим сроки и собираем понятную смету. Ниже — команда, которая ведёт проекты от замера до сдачи.',

  showPrimary: true,
  primaryText: 'Связаться с нами',
  primaryLink: { kind: 'scroll', href: '#contact', target: '_self' },

  showSecondary: false,
  secondaryText: 'Подробнее',
  secondaryLink: { kind: 'scroll', href: '#', target: '_self' },

  showCornerNotes: true,
  cornerNoteTopRight: '12+ лет опыта\nв строительстве и отделке',
  cornerNoteBottomLeft: 'Прозрачно\nпо срокам и бюджету',

  socialIconSizePx: 18,

  teamAlt: 'Фото участника команды',

  team: [
    {
      id: 'member_1',
      photoSrc: '/fotos/our-team-01.jpg',
      photoAlt: 'Фото участника команды',
      name: 'Алексей Никитин',
      role: 'Руководитель проектов',
      socials: [
        { id: 's_1', label: 'Telegram', icon: { icon: 'fa-telegram', style: 'fab', color: 'var(--color-primary)' }, link: { kind: 'scroll', href: '#', target: '_self' } },
        { id: 's_2', label: 'VK', icon: { icon: 'fa-vk', style: 'fab', color: 'var(--color-primary)' }, link: { kind: 'scroll', href: '#', target: '_self' } },
      ],
    },
    {
      id: 'member_2',
      photoSrc: '/fotos/our-team-02.jpg',
      photoAlt: 'Фото участника команды',
      name: 'Екатерина Смирнова',
      role: 'Дизайн и комплектация',
      socials: [
        { id: 's_1', label: 'Telegram', icon: { icon: 'fa-telegram', style: 'fab', color: 'var(--color-primary)' }, link: { kind: 'scroll', href: '#', target: '_self' } },
      ],
    },
    {
      id: 'member_3',
      photoSrc: '/fotos/our-team-03.jpg',
      photoAlt: 'Фото участника команды',
      name: 'Илья Кузнецов',
      role: 'Прораб',
      socials: [
        { id: 's_1', label: 'Телефон', icon: { icon: 'fa-phone', style: 'fas', color: 'var(--color-primary)' }, link: { kind: 'scroll', href: '#', target: '_self' } },
      ],
    },
    {
      id: 'member_4',
      photoSrc: '/fotos/our-team-04.jpg',
      photoAlt: 'Фото участника команды',
      name: 'Мария Фёдорова',
      role: 'Смета и договор',
      socials: [
        { id: 's_1', label: 'Email', icon: { icon: 'fa-envelope', style: 'fas', color: 'var(--color-primary)' }, link: { kind: 'scroll', href: '#', target: '_self' } },
      ],
    },
  ],
}
