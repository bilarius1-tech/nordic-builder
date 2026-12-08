const photo01 = './our-team-01.jpg'
const photo02 = './our-team-02.jpg'
const photo03 = './our-team-03.jpg'
const photo04 = './our-team-04.jpg'
const photo05 = './our-team-05.jpg'
const photo06 = './our-team-06.jpg'

export type TeamSocialItem = {
  icon?: { icon?: string; style?: string; color?: string }
  link?: any
}

export type TeamMember = {
  photo?: string
  name?: string
  role?: string
  socials?: TeamSocialItem[]
}

export const partnersTeam02Default = {
  backgroundPreset: 'light',
  backgroundColor: '#FFFFFF',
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

  kicker: 'НАША КОМАНДА',
  title: 'Команда, которая делает результат',
  subtitle: '6 карточек — удобно для студии или агентства.',
  showKicker: true,
  showSubtitle: true,

  members: [
    { photo: photo01, name: 'Анна Вельс', role: 'Продакт-менеджер', socials: [{ icon: { icon: 'fa-telegram', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://t.me', target: '_blank' } }] },
    { photo: photo02, name: 'Илья Сканди', role: 'Дизайнер', socials: [{ icon: { icon: 'fa-instagram', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://instagram.com', target: '_blank' } }] },
    { photo: photo03, name: 'Мария Норд', role: 'Поддержка', socials: [{ icon: { icon: 'fa-vk', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://vk.com', target: '_blank' } }] },
    { photo: photo04, name: 'Егор Финн', role: 'Разработчик', socials: [{ icon: { icon: 'fa-github', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://github.com', target: '_blank' } }] },
    { photo: photo05, name: 'Ольга Лапланд', role: 'Маркетинг', socials: [{ icon: { icon: 'fa-youtube', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://youtube.com', target: '_blank' } }] },
    { photo: photo06, name: 'Павел Север', role: 'Аккаунт-менеджер', socials: [{ icon: { icon: 'fa-telegram', style: 'fab', color: '#0B1220' }, link: { kind: 'external', href: 'https://t.me', target: '_blank' } }] },
  ] as TeamMember[],

  avatarRadius: 999,
  cardRadius: 18,
  cardBg: '#F8FAFC',
  cardBorder: 'rgba(15, 23, 42, 0.10)',
}
