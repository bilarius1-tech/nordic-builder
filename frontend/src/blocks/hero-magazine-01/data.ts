export const heroMagazine01Default = {
  backgroundType: 'gradient',
  gradientStart: 'var(--color-background)',
  gradientEnd: 'var(--color-surface)',
  backgroundColor: 'var(--color-background)',
  backgroundImage: '/2149429041.jpg',
  backgroundImageAlt: '',
  imageOverlay: true,
  imageOverlayOpacity: '40',

  kicker: 'Nordic Journal',
  typography: {
    titleDesktopPx: 60,
    titleMobilePx: 32,
    subtitleDesktopPx: 18,
    subtitleMobilePx: 16,
  },
  title: 'Скандинавский журнал. Новый выпуск.',
  subtitle: 'Минимализм, воздух, типографика и фотоконтент. Собираем лендинги как редакторскую полосу.',
  metaLine: 'Январь 2026 · 7 минут чтения',

  coverImage: '/1.jpg',
  coverImageAlt: 'Обложка выпуска',
  coverAlt: 'Обложка выпуска',
  coverLabel: 'Обложка',
  coverCardTitle: '',

  showButton: true,
  buttonText: 'Читать выпуск',
  buttonLink: { kind: 'scroll', href: '#next', target: '_self' },

  showHighlights: true,
  highlights: [
    { id: 'h1', title: 'Материалы', text: 'Готовые блоки в журнальном стиле.', link: { kind: 'scroll', href: '#blocks', target: '_self' } },
    { id: 'h2', title: 'Сетка', text: 'Адаптивная типографика и отступы.' },
    { id: 'h3', title: 'Медиа', text: 'Галерея, загрузка и URL без боли.' },
  ],
}
