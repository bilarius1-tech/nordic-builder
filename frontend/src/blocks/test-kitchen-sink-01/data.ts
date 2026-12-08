export const testKitchenSink01Default = {
  backgroundPreset: 'light',
  autoTone: true,
  useCustomTextColors: false,

  mediaImage: '/3.jpg',
  mediaImageAlt: 'Контентное изображение',
  mediaIcon: { icon: 'fa-star', style: 'fas', color: 'var(--color-primary)' },

  title: 'Заголовок секции',
  titleTag: 'h1',
  subtitle: 'Короткий подзаголовок с пояснением. На мобилке всё в одну колонку.',

  kicker: 'Короткий лейбл',

  body: 'Пара предложений с пояснением. Это поле редактируется прямо на холсте кликом по тексту — как в magazine-блоках.',


  showPrimary: true,
  primaryText: 'Оставить заявку',
  primaryLink: { kind: 'external', href: 'https://t.me/yourusername', target: '_blank' },

  showSecondary: false,
  secondaryText: 'Подробнее',
  secondaryLink: { kind: 'none', href: '', target: '_self' },
}
