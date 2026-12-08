export type MediaSpotlightPoint = {
  text?: string
}

export const mediaVideoSpotlight01Default = {
  backgroundMode: 'token',
  backgroundToken: 'background',
  tone: 'dark',

  title: 'Главное видео',
  subtitle: 'Ключевой ролик с описанием',
  body: 'Короткий абзац о том, зачем это видео и что оно даёт клиенту.',
  showTitle: true,

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  videoUrl: 'https://rutube.ru/video/ac9994ac8e6c4ecb8af0561f7cfca4f2/?r=wd',

  points: [
    { text: '1–2 минуты о продукте' },
    { text: 'Удобно смотреть на мобильном' },
    { text: 'Подходит для презентаций и рассылок' },
  ] as MediaSpotlightPoint[],
}
