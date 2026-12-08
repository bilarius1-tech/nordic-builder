export const aboutPhotoText01Default = {
  backgroundPreset: 'light',
  autoTone: true,
  useCustomTextColors: false,

  kicker: 'О компании',
  title: 'Как мы работаем',
  subtitle:
    'Собираем проекты как продукт: структура, визуальная система и аккуратная подача — без лишнего шума.',

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  accentColor: 'var(--color-primary)',

  layoutMode: 'zigzag', // zigzag | image-left | image-right
  imageAspect: '4/3', // 4/3 | 1/1 | 16/9 | 3/4

  sections: [
    {
      id: 's1',
      eyebrow: 'Подход',
      title: 'Дизайн, который работает на бизнес',
      text:
        'Мы делаем упор на ясность: сильная типографика, воздух, одна главная мысль на экране. Это ускоряет восприятие и повышает доверие.',
      image: '/10.jpg',
      imageAlt: 'Дизайн, который работает на бизнес',
      bullets: [
        { text: 'Сетка и ритм: стабильная структура' },
        { text: 'Контраст: читаемость и акценты' },
        { text: 'Система карточек: единый язык блоков' },
      ],
      ctaLabel: 'Смотреть кейсы',
      ctaLink: { kind: 'scroll', href: '#portfolio', target: '_self' },
    },
    {
      id: 's2',
      eyebrow: 'Процесс',
      title: 'Сначала смысл — потом декоративность',
      text:
        'Строим страницу вокруг сценария: что человек должен понять и сделать. Дальше — визуальные решения, которые поддерживают эту цель.',
      image: '/2148831192.jpg',
      imageAlt: 'Сначала смысл — потом декоративность',
      bullets: [
        { text: 'Проверка контента и структуры' },
        { text: 'Модульный дизайн под разные страницы' },
        { text: 'Экспорт в автономный сайт без привязки' },
      ],
      ctaLabel: 'Оставить заявку',
      ctaLink: { kind: 'scroll', href: '#contacts', target: '_self' },
    },
  ],

  overrides: {
    elements: {},
  },
}
