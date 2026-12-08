export const contactsMagazineDefaults = {
  overrides: {
    elements: {},
  },

  backgroundPreset: 'light',
  backgroundColor: '#FFFFFF',
  autoTone: true,
  tone: 'dark',
  useCustomTextColors: false,
  textColor: '#0B1220',
  mutedTextColor: '#64748B',

  kicker: 'Контакты',
  title: 'Свяжитесь с нами',
  subtitle: 'Ответим в течение рабочего дня. Можно написать в мессенджер или позвонить.',
  titleTag: 'h2',

  accentColor: '#2C5F2D',

  addressTitle: 'Адрес',
  addressText: 'Москва, ул. Примерная, 10, офис 305',
  addressNote: 'БЦ «Север», вход со двора',

  phones: [
    { label: 'Телефон', value: '+7 (999) 123-45-67' },
  ],
  emails: [
    { label: 'Почта', value: 'hello@nordic.ru' },
  ],
  workHours: 'Пн–Пт: 09:00–19:00, Сб: 11:00–16:00',

  offices: [
    {
      title: 'Главный офис',
      address: 'Москва, ул. Примерная, 10, офис 305',
      note: 'БЦ «Север», вход со двора',
      lat: 55.751244,
      lng: 37.618423,
      phone: '+7 (999) 123-45-67',
      email: 'hello@nordic.ru',
      workHours: 'Пн–Пт: 09:00–19:00',
      linkLabel: 'Перейти на сайт',
      link: { kind: 'external', href: 'https://nordic-builder.ru', target: '_blank' },
    },
    {
      title: 'Офис в Санкт-Петербурге',
      address: 'Санкт-Петербург, Невский пр., 12',
      note: '2 этаж, кабинет 214',
      lat: 59.9342802,
      lng: 30.3350986,
      phone: '+7 (812) 123-45-67',
      email: 'spb@nordic.ru',
      workHours: 'Пн–Пт: 10:00–18:00',
      linkLabel: 'Записаться на визит',
      link: { kind: 'internal', href: '/visit', target: '_self' },
    },
  ],

  showSocials: true,
  socials: [
    { icon: { icon: 'fa-telegram', style: 'fab', color: '#2C5F2D' }, link: { kind: 'external', href: 'https://t.me/yourusername', target: '_blank' } },
    { icon: { icon: 'fa-whatsapp', style: 'fab', color: '#25D366' }, link: { kind: 'external', href: 'https://wa.me/79991234567', target: '_blank' } },
    { icon: { icon: 'fa-instagram', style: 'fab', color: '#E1306C' }, link: { kind: 'external', href: 'https://instagram.com', target: '_blank' } },
  ],

  showRequisites: false,
  requisitesTitle: 'Реквизиты',
  requisites: [
    { label: 'ИНН', value: '7701234567' },
    { label: 'ОГРН', value: '1217700000000' },
    { label: 'КПП', value: '770101001' },
  ],
  requisitesNote: 'По запросу можем выслать договор и счёт.',

  mapProvider: 'yandex',
  mapMode: 'coords',
  mapLat: 55.751244,
  mapLng: 37.618423,
  mapZoom: 16,
  mapAddress: 'Москва, ул. Примерная, 10',
  mapCustomUrl: '',
  mapHeight: 420,
  mapRounded: true,
  mapShadow: true,
  mapOpenButton: true,
  mapOpenLabel: 'Открыть на карте',
}
