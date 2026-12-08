export const formProject01Default = {
  formId: '',
  submitUrl: 'https://nordic-builder.ru/__auth_api.php?action=formSubmit',

  overrides: {
    elements: {},
  },

  title: 'Оставьте заявку',
  text: 'Заполните форму — мы свяжемся с вами в ближайшее время.',
  buttonLabel: 'Отправить',

  showSuccess: true,
  successTitle: 'Готово',
  successText: 'Спасибо! Мы получили вашу заявку.',

  maxWidth: '720',
  backgroundPreset: 'transparent',
  tone: 'dark',

  // Совместимость со старой моделью: backgroundColor мог использоваться при custom.
  // В новом стандарте это поле остаётся в makeSectionSkinSchema().
  backgroundColor: 'var(--color-background)',

  // Размеры шрифтов: блок задаёт только --nb-font-size, семейство/начертание берётся из дизайн-системы.
  typography: {
    titleDesktopPx: 30,
    titleMobilePx: 24,
    subtitleDesktopPx: 18,
    subtitleMobilePx: 16,
  },
  accentColor: 'var(--color-primary)',
} as const
