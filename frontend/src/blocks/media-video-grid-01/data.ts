export type MediaVideoItem = {
  title?: string
  url?: string
  caption?: string
}

export const mediaVideoGrid01Default = {
  backgroundMode: 'token',
  backgroundToken: 'background',
  tone: 'dark',

  title: 'Видео',
  subtitle: 'Подборка роликов в стандартном размере',
  showTitle: true,

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  columns: 3,
  gap: 20,
  cardRadius: 16,
  cardShadow: true,
  showCaptions: true,

  videos: [
    {
      title: 'Rutube — обзор',
      url: 'https://rutube.ru/video/ac9994ac8e6c4ecb8af0561f7cfca4f2/?r=wd',
      caption: 'Стандартный формат 16:9',
    },
    {
      title: 'Rutube — кейс',
      url: 'https://rutube.ru/video/3c94139ce444dc36346f186d57fa4db1/?r=wd',
      caption: 'Второй пример из Rutube',
    },
    {
      title: 'Rutube — интервью',
      url: 'https://rutube.ru/video/9038b3ef8cd1dd26e44ebc2b3d865cf1/?r=wd',
      caption: 'Третий пример из Rutube',
    },
    {
      title: 'VK Video — выпуск',
      url: 'https://vkvideo.ru/video-44289646_166837905',
      caption: 'VK Video в стандартном размере',
    },
    {
      title: 'VK Video — сюжет',
      url: 'https://vkvideo.ru/video-75383797_171524536',
      caption: 'Еще один пример VK Video',
    },
  ] as MediaVideoItem[],
}
