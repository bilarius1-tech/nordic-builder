import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeBackgroundTokenSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const sliderCoverflow01Schema: BlockSchema = {
  ...makeSectionSkinSchema({
    backgroundSection: 'background',
    contentSection: 'content',
    includeTextColorOverrides: true,
  }),

  ...makeBackgroundTokenSchema({ backgroundSection: 'background', allowEmpty: true, defaultValue: '' }),

  ...makeTypographyDesktopMobileSchema({ section: 'content' }),

  ...makeTypographyDesktopMobileSchema({
    key: 'slidesTypography',
    section: 'slides',
    label: 'Текст в слайдах (desktop/mobile)',
    titleLabel: 'Заголовок',
    subtitleLabel: 'Подзаголовок',
    titleDesktopDefault: 20,
    titleMobileDefault: 18,
    subtitleDesktopDefault: 16,
    subtitleMobileDefault: 14,
  }),

  kicker: { type: 'text', label: 'Кикер', default: 'ВИТРИНА', section: 'content' as any },
  title: { type: 'text', label: 'Заголовок', default: 'Coverflow', section: 'content' as any },
  subtitle: { type: 'textarea', label: 'Подзаголовок', default: 'Горизонтальная витрина.', rows: 3, section: 'content' as any },

  textPanelEnabled: {
    type: 'boolean',
    label: 'Подложка под текст (карточки): включить',
    default: false,
    section: 'background' as any,
  },
  textPanelBgColor: {
    type: 'color',
    label: 'Подложка текста: цвет',
    default: '#FFFFFF',
    section: 'background' as any,
    showIf: (d) => (d as any)?.textPanelEnabled === true,
  },
  textPanelBgAlpha: {
    type: 'number',
    label: 'Подложка текста: прозрачность (0..1)',
    default: 1,
    min: 0,
    max: 1,
    step: 0.05,
    section: 'background' as any,
    showIf: (d) => (d as any)?.textPanelEnabled === true,
  },
  textPanelTextColor: {
    type: 'color',
    label: 'Подложка текста: цвет основного текста',
    default: '#0B1220',
    section: 'content' as any,
    showIf: (d) => (d as any)?.textPanelEnabled === true,
  },
  textPanelMutedTextColor: {
    type: 'color',
    label: 'Подложка текста: цвет вторичного текста',
    default: '#64748B',
    section: 'content' as any,
    showIf: (d) => (d as any)?.textPanelEnabled === true,
  },

  cardWidth: {
    type: 'select',
    label: 'Ширина карточки',
    default: '320',
    section: 'layout' as any,
    options: [
      { label: '280px', value: '280' },
      { label: '320px', value: '320' },
      { label: '360px', value: '360' },
      { label: '420px', value: '420' },
    ],
  },

  showArrows: { type: 'boolean', label: 'Стрелки', default: true, section: 'controls' as any },
  showDots: { type: 'boolean', label: 'Точки', default: true, section: 'controls' as any },
  loop: { type: 'boolean', label: 'Зациклить (для coverflow не рекомендуется)', default: false, section: 'controls' as any },
  infinite: { type: 'boolean', label: 'Infinite (бесконечный режим)', default: false, section: 'controls' as any },
  showCounter: { type: 'boolean', label: 'Счётчик 1 / N', default: true, section: 'controls' as any },
  showAutoplayProgress: { type: 'boolean', label: 'Прогресс автопрокрутки', default: true, section: 'controls' as any },

  keyboard: { type: 'boolean', label: 'Клавиши ←/→', default: true, section: 'controls' as any },
  wheel: { type: 'boolean', label: 'Колесо (горизонтальная прокрутка)', default: true, section: 'controls' as any },

  drag: { type: 'boolean', label: 'Drag мышью', default: true, section: 'controls' as any },
  inertia: { type: 'boolean', label: 'Инерция после drag', default: true, section: 'controls' as any },
  snapAfterDrag: { type: 'boolean', label: 'Snap к центру после drag', default: true, section: 'controls' as any },

  autoplay: { type: 'boolean', label: 'Автопрокрутка', default: false, section: 'controls' as any },
  autoplayMs: {
    type: 'number',
    label: 'Интервал автопрокрутки (мс)',
    default: 5200,
    min: 1200,
    max: 60000,
    step: 100,
    section: 'controls' as any,
  },
  pauseOnHover: { type: 'boolean', label: 'Пауза при наведении', default: true, section: 'controls' as any },

  transitionMs: {
    type: 'number',
    label: 'Анимация (мс)',
    default: 220,
    min: 0,
    max: 2000,
    step: 10,
    section: 'controls' as any,
  },
  transitionEasing: {
    type: 'select',
    label: 'Кривая анимации',
    default: 'ease-out',
    section: 'controls' as any,
    options: [
      { label: 'ease-out', value: 'ease-out' },
      { label: 'ease-in-out', value: 'ease-in-out' },
      { label: 'linear', value: 'linear' },
      { label: 'cubic-bezier(0.22,1,0.36,1)', value: 'cubic-bezier(0.22,1,0.36,1)' },
    ],
  },

  slides: {
    type: 'repeater',
    label: 'Обложки',
    section: 'slides' as any,
    fields: {
      image: { type: 'image', label: 'Фото', default: '/2148518417.jpg', recommendedSize: '1200x1600', aspectRatio: 3 / 4 },
      imageAlt: { type: 'text', label: 'Alt-текст фото', default: '' },
      meta: { type: 'text', label: 'Метка (опц.)', default: 'A' },
      title: { type: 'text', label: 'Заголовок', default: 'Обложка' },
      subtitle: { type: 'text', label: 'Подпись', default: 'Короткая подпись.' },
    },
  },
}
