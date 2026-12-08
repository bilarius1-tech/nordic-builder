export const pagePolicy01Default = {
  // Shared styling defaults (compatible with text-rich-01 palette)
  backgroundPreset: 'light',
  backgroundColor: '#FFFFFF',
  autoTone: true,
  tone: 'dark',
  useCustomTextColors: false,
  textColor: '#0B1220',
  mutedTextColor: '#64748B',
  accentColor: '#0B1220',

  maxWidth: 'narrow',
  layoutVariant: 'hero', // 'hero' | 'sidebar'

  documentKind: 'privacy', // 'privacy' | 'terms' | 'cookies' | 'custom'

  updatedAt: 'Обновлено: янв 2025',
  title: 'Политика конфиденциальности',
  subtitle: 'Коротко о том, какие данные мы собираем и как их используем.',

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 34,
    subtitleDesktopPx: 15,
    subtitleMobilePx: 14,
  },

  showVersionToggle: true,
  versionLegalLabel: 'Юридическая версия',
  versionSimpleLabel: 'Простая версия',
  defaultVersion: 'legal',

  showToc: true,
  tocTitle: 'Содержание',
  tocSticky: true,
  tocMaxHeight: 520,

  scrollOffset: 0,
  dropCap: false,

  introLegal:
    'Используя сайт, вы подтверждаете, что ознакомились с данной политикой и принимаете её условия. Мы можем обновлять этот документ, публикуя новую редакцию на сайте.',
  introSimple:
    'Мы собираем минимум данных, чтобы сайт работал и становился лучше. Ниже — что именно и зачем.',

  sectionsLegal: [
    {
      title: 'Принятие условий',
      body:
        'Пользуясь сайтом, вы соглашаетесь с условиями этой политики. Если вы не согласны с любым пунктом — пожалуйста, не используйте сайт.',
    },
    {
      title: 'Какие данные мы собираем',
      body:
        'Мы можем собирать технические данные (IP, user-agent, cookies) и данные, которые вы добровольно отправляете через формы (например, email).',
    },
    {
      title: 'Зачем мы это делаем',
      body:
        'Данные нужны для работы сайта, аналитики, поддержки пользователей и повышения качества сервиса.',
    },
    {
      title: 'Передача третьим лицам',
      body:
        'Мы не продаём персональные данные. Передача возможна только подрядчикам (хостинг/аналитика) и в случаях, предусмотренных законом.',
    },
    {
      title: 'Срок хранения',
      body:
        'Мы храним данные столько, сколько требуется для целей обработки или в соответствии с требованиями законодательства.',
    },
    {
      title: 'Контакты',
      body:
        'Если у вас есть вопросы, напишите нам на <a href="mailto:privacy@example.com">privacy@example.com</a>.',
    },
  ],

  sectionsSimple: [
    {
      title: 'Что мы собираем',
      body: 'Технические данные (cookies, браузер) и то, что вы сами отправляете (например, email).',
    },
    {
      title: 'Зачем',
      body: 'Чтобы сайт работал, мы понимали, что улучшать, и могли вам отвечать.',
    },
    {
      title: 'С кем делимся',
      body: 'Только с сервисами, которые помогают сайту работать (например, хостинг). Не продаём данные.',
    },
    {
      title: 'Как связаться',
      body: 'Пишите на <a href="mailto:privacy@example.com">privacy@example.com</a>.',
    },
  ],
}
