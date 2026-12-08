const demoRootImages = ['/1.jpg', '/2.jpg', '/3.jpg', '/4.jpg', '/5.jpg', '/6.jpg', '/7.jpg', '/8.jpg', '/9.jpg', '/10.jpg']

function pickDemoImage(seed: number): string {
  const list = demoRootImages
  const idx = Math.abs(seed) % list.length
  return list[idx] || '/8.jpg'
}

export const productsCatalog07Default = {
  backgroundPreset: 'light',
  autoTone: true,
  useCustomTextColors: false,

  accentColor: '#2C5F2D',
  kicker: 'Каталог',
  title: 'Фото сверху + детали',
  subtitle: 'Удобно для “категорий”: обложка сверху, затемнение, иконка; ниже — спокойный текст и CTA.',

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  columnsDesktop: 3,
  columnsMobile: 1,
  gap: 16,
  coverAspect: '16/9',

  imageOverlay: true,
  imageOverlayOpacity: '35',

  items: [
    {
      id: 't1',
      icon: { icon: 'fa-snowflake', style: 'fas', color: '#60A5FA' },
      badge: 'Серия',
      title: 'Шкафы и гардеробные',
      subtitle: 'Фасады, ниши, подсветка и фурнитура.',
      priceText: 'от 49 000 ₽',
      image: pickDemoImage(6),
      primaryLabel: 'Подробнее',
      primaryLink: { kind: 'anchor', href: '#catalog', target: '_self' },
      secondaryLabel: 'WhatsApp',
      secondaryLink: { kind: 'whatsapp', href: '+79990000000', target: '_blank' },
    },
    {
      id: 't2',
      icon: { icon: 'fa-tree', style: 'fas', color: '#2C5F2D' },
      badge: '',
      title: 'Кухни',
      subtitle: 'Скандинавские фасады и аккуратные детали.',
      priceText: 'от 120 000 ₽',
      image: pickDemoImage(2),
      primaryLabel: 'Смотреть',
      primaryLink: { kind: 'anchor', href: '#catalog', target: '_self' },
      secondaryLabel: 'Позвонить',
      secondaryLink: { kind: 'phone', href: '+79990000000', target: '_self' },
    },
    {
      id: 't3',
      icon: { icon: 'fa-couch', style: 'fas', color: '#F59E0B' },
      badge: 'Хит',
      title: 'Гостиные',
      subtitle: 'ТВ-зоны, панели, витрины, подсветка.',
      priceText: 'от 55 000 ₽',
      image: pickDemoImage(4),
      primaryLabel: 'Открыть',
      primaryLink: { kind: 'anchor', href: '#catalog', target: '_self' },
      secondaryLabel: 'Почта',
      secondaryLink: { kind: 'email', href: 'hello@example.com', target: '_self' },
    },
  ],
}
