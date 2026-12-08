export const sliderSplitreveal01Default = {
  backgroundToken: '',
  backgroundPreset: 'light',
  backgroundColor: '#FFFFFF',
  autoTone: true,
  tone: 'dark',
  useCustomTextColors: false,
  textColor: '#0B1220',
  mutedTextColor: '#64748B',

  kicker: 'HERO REVEAL',
  title: 'Split reveal',
  subtitle: 'Переход между слайдами через «шторку»/маску (CSS clip-path) + крупная типографика на фоне.',

  typography: {
    titleDesktopPx: 44,
    titleMobilePx: 30,
    subtitleDesktopPx: 20,
    subtitleMobilePx: 18,
  },

  slidesTypography: {
    titleDesktopPx: 40,
    titleMobilePx: 26,
    subtitleDesktopPx: 16,
    subtitleMobilePx: 14,
  },

  // Legacy (block-level) CTA; kept for backward compatibility.
  // New CTA lives on each slide: slides[].showButton/buttonText/buttonLink.
  showButton: false,
  buttonText: 'Подробнее',
  buttonLink: undefined,

  aspect: '16/9',

  revealDir: 'left',

  showArrows: true,
  showDots: true,
  navStyle: 'dots',
  showCounter: true,
  showAutoplayProgress: true,
  loop: true,

  keyboard: true,
  swipe: true,

  autoplay: false,
  autoplayMs: 4800,
  pauseOnHover: true,

  transitionMs: 520,
  transitionEasing: 'cubic-bezier(0.22,1,0.36,1)',

  slides: [
    { image: '/2149429041.jpg', bgType: 'NORD', title: 'Нордический акцент', subtitle: 'Крупная типографика живёт в фоне, а кадр раскрывается шторкой.' },
    { image: '/2148831192.jpg', bgType: 'HERO', title: 'Split reveal', subtitle: 'Хорошо работает для hero‑слайдеров и заглавных историй.' },
    { image: '/2148763899.jpg', bgType: 'EDGE', title: 'Маска / clip-path', subtitle: 'В экспорте (ZIP/file://) переход управляется export-runtime.' },
  ],
}
