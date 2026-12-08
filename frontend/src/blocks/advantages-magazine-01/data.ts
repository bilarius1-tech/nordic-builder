export const advantagesMagazine01Default = {
  backgroundType: 'gradient',
  gradientStart: '#F6F7F5',
  gradientEnd: '#E7ECE8',
  backgroundColor: '#F6F7F5',
  backgroundImage: '/2149429041.jpg',
  imageOverlay: true,
  imageOverlayOpacity: '35',

  overrides: { elements: {} },

  kicker: 'Почему мы',
  title: 'Преимущества в журнальном стиле',
  titleTag: 'h2',
  subtitle: 'Коротко, чисто, с воздухом. Иконки — из медиабиблиотеки, цвета — настраиваются.',

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  accentColor: '#2C5F2D',
  cardStyle: 'glass', // glass | solid
  columns: '3',

  items: [
    {
      id: 'a1',
      icon: { icon: 'fa-snowflake', style: 'fas', color: '#2C5F2D' },
      title: 'Минимализм',
      text: 'Визуальная тишина: сетка, отступы, правильные размеры.',
      badge: 'Nordic',
      link: { kind: 'none' },
    },
    {
      id: 'a2',
      icon: { icon: 'fa-bolt', style: 'fas', color: '#2C5F2D' },
      title: 'Быстро',
      text: 'Собираем секции как редакторскую полосу — без кода.',
      badge: 'Speed',
      link: { kind: 'none' },
    },
    {
      id: 'a3',
      icon: { icon: 'fa-gem', style: 'fas', color: '#2C5F2D' },
      title: 'Премиально',
      text: 'Стекло, границы, тени — аккуратно и без перегруза.',
      badge: 'Quality',
      link: { kind: 'none' },
    },
  ],
}
