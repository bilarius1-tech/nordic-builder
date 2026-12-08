const photo01 = './our-team-01.jpg'
const photo02 = './our-team-02.jpg'
const photo03 = './our-team-03.jpg'

export type TeamSocialItem = {
  icon?: { icon?: string; style?: string; color?: string }
  link?: any
}

export type TeamMember = {
  photo?: string
  name?: string
  role?: string
  bio?: string
  socials?: TeamSocialItem[]
}

export const partnersTeam01Default = {
  backgroundPreset: 'light',
  backgroundColor: '#F8FAFC',
  autoTone: true,
  tone: 'dark',
  useCustomTextColors: false,
  textColor: '#0B1220',
  mutedTextColor: '#64748B',

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  kicker: 'КОМАНДА',
  title: 'Наша команда',
  subtitle: 'Люди, которые отвечают за продукт, дизайн и поддержку.',
  showKicker: true,
  showSubtitle: true,

  members: [
    {
      photo: photo01,
      name: 'Анна Вельс',
      role: 'Продакт-менеджер',
      bio: 'Отвечает за стратегию продукта и развитие.',
      socials: [
        { icon: { icon: 'fa-telegram', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://t.me', target: '_blank' } },
        { icon: { icon: 'fa-vk', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://vk.com', target: '_blank' } },
      ],
    },
    {
      photo: photo02,
      name: 'Илья Сканди',
      role: 'Дизайнер',
      bio: 'Собирает интерфейсы и следит за визуальной чистотой.',
      socials: [
        { icon: { icon: 'fa-instagram', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://instagram.com', target: '_blank' } },
      ],
    },
    {
      photo: photo03,
      name: 'Мария Норд',
      role: 'Поддержка',
      bio: 'Помогает клиентам собирать страницы и решать вопросы.',
      socials: [
        { icon: { icon: 'fa-youtube', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://youtube.com', target: '_blank' } },
      ],
    },
  ] as TeamMember[],

  showBios: true,
  avatarRadius: 18,
  cardRadius: 22,
  cardBg: 'rgba(255,255,255,0.70)',
  cardBorder: 'rgba(15, 23, 42, 0.10)',
}
