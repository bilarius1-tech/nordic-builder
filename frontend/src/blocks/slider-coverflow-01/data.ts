export const sliderCoverflow01Default = {
  backgroundToken: '',
  backgroundPreset: 'light',
  backgroundColor: '#FFFFFF',
  autoTone: true,
  tone: 'dark',
  useCustomTextColors: false,
  textColor: '#0B1220',
  mutedTextColor: '#64748B',

  kicker: 'ВИТРИНА',
  title: 'Coverflow',
  subtitle: 'Горизонтальная витрина со snap‑прокруткой. В экспорте кнопки и эффекты управляются runtime.',

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  slidesTypography: {
    titleDesktopPx: 20,
    titleMobilePx: 18,
    subtitleDesktopPx: 16,
    subtitleMobilePx: 14,
  },

  showArrows: true,
  showDots: true,
  loop: false,
  infinite: false,
  showCounter: true,
  showAutoplayProgress: true,

  keyboard: true,
  wheel: true,

  drag: true,
  inertia: true,
  snapAfterDrag: true,

  autoplay: false,
  autoplayMs: 5200,
  pauseOnHover: true,

  transitionMs: 220,
  transitionEasing: 'ease-out',

  cardWidth: '320',

  slides: [
    { image: '/2148518417.jpg', title: 'Обложка 1', subtitle: 'Короткая подпись.', meta: 'A' },
    { image: '/2148518429.jpg', title: 'Обложка 2', subtitle: 'Короткая подпись.', meta: 'B' },
    { image: '/2148518432.jpg', title: 'Обложка 3', subtitle: 'Короткая подпись.', meta: 'C' },
    { image: '/2148763899.jpg', title: 'Обложка 4', subtitle: 'Короткая подпись.', meta: 'D' },
    { image: '/2148831192.jpg', title: 'Обложка 5', subtitle: 'Короткая подпись.', meta: 'E' },
  ],
}
