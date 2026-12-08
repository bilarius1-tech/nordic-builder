export type TestimonialCardItem = {
  name?: string
  role?: string
  company?: string
  date?: string
  rating?: number
  text?: string
  avatar?: string
  avatarAlt?: string
  link?: any
  badge?: string
  verified?: boolean
  highlight?: boolean
}

export const testimonialsMagazine01Default = {
  backgroundPreset: 'light',
  backgroundColor: '#FFFFFF',
  autoTone: true,
  tone: 'dark',
  useCustomTextColors: false,
  textColor: '#0B1220',
  mutedTextColor: '#64748B',

  title: 'Отзывы клиентов',
  subtitle: 'Короткие и честные истории о совместной работе.',
  showTitle: true,

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  columns: 3,
  gap: 20,
  cardRadius: 16,
  cardPadding: 18,
  cardBgColor: '#FFFFFF',
  cardBorderColor: 'rgba(15, 23, 42, 0.10)',
  cardShadow: 'soft',

  showRating: true,
  maxStars: 5,
  showStars: true,
  showScore: true,
  scoreSuffix: '/5',
  starColor: '#F59E0B',

  showAvatar: true,
  avatarSize: 48,
  avatarShape: 'circle',
  showCompany: true,
  showRole: true,
  showDate: false,
  showVerified: true,
  verifiedLabel: 'Проверено',

  showButton: false,
  buttonText: 'Все отзывы',
  buttonLink: { kind: 'scroll', href: '#reviews', target: '_self' },

  testimonials: [
    {
      name: 'Мария К.',
      role: 'Руководитель маркетинга',
      company: 'Nordic Studio',
      date: 'Январь 2026',
      rating: 5,
      text: 'Сильная команда, аккуратный дизайн и понятные сроки.',
      avatar: '/1.jpg',
      avatarAlt: 'Мария, клиент',
      badge: 'Премиум',
      verified: true,
      highlight: true,
    },
    {
      name: 'Алексей П.',
      role: 'Основатель',
      company: 'Pine Labs',
      date: 'Декабрь 2025',
      rating: 4.8,
      text: 'Всё по делу, быстро и без лишних итераций.',
      avatar: '/2.jpg',
      avatarAlt: 'Алексей, клиент',
      verified: true,
    },
    {
      name: 'Екатерина М.',
      role: 'Product Lead',
      company: 'Northwave',
      date: 'Ноябрь 2025',
      rating: 4.9,
      text: 'Понравилась структура работы и прозрачные статусы.',
      avatar: '/3.jpg',
      avatarAlt: 'Екатерина, клиент',
      verified: true,
    },
  ] as TestimonialCardItem[],
}
