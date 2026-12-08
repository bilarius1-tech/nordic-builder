export type MediaStoryItem = {
  title?: string
  url?: string
  caption?: string
}

export const mediaVideoStories01Default = {
  backgroundMode: 'token',
  backgroundToken: 'background',
  tone: 'dark',

  title: 'Видео‑сторис',
  subtitle: 'Вертикальный формат 9:16',
  showTitle: true,

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  cardWidth: 240,
  gap: 16,
  cardRadius: 22,
  showCaptions: true,

  stories: [
    {
      title: 'VK Clip 1',
      url: 'https://vkvideo.ru/clip-219683285_456239231',
      caption: 'Вертикальный ролик',
    },
    {
      title: 'VK Clip 2',
      url: 'https://vkvideo.ru/clip-219638194_456239238',
      caption: 'Формат сторис',
    },
    {
      title: 'VK Clip 3',
      url: 'https://vkvideo.ru/clip-219683292_456239234',
      caption: 'Короткий клип',
    },
    {
      title: 'VK Clip 4',
      url: 'https://vkvideo.ru/clip-219683292_456239234',
      caption: 'Еще один пример',
    },
  ] as MediaStoryItem[],
}
