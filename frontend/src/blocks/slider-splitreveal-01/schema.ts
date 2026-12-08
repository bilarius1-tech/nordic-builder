import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeBackgroundTokenSchema } from '@/blocks/_shared/sectionSkinTokensSchema'
import { makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const sliderSplitreveal01Schema: BlockSchema = {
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
    titleDesktopDefault: 40,
    titleMobileDefault: 26,
    subtitleDesktopDefault: 16,
    subtitleMobileDefault: 14,
  }),

  kicker: { type: 'text', label: 'Кикер', default: 'HERO REVEAL', section: 'content' as any },
  title: { type: 'text', label: 'Заголовок', default: 'Split reveal', section: 'content' as any },
  subtitle: { type: 'textarea', label: 'Подзаголовок', default: 'Переход через шторку.', rows: 3, section: 'content' as any },

  textPanelEnabled: {
    type: 'boolean',
    label: 'Подложка под текст на слайде: включить',
    default: true,
    section: 'background' as any,
  },
  textPanelBgColor: {
    type: 'color',
    label: 'Подложка под текст: цвет',
    default: '#000000',
    section: 'background' as any,
    showIf: (d) => (d as any)?.textPanelEnabled !== false,
  },
  textPanelBgAlpha: {
    type: 'number',
    label: 'Подложка под текст: прозрачность (0..1)',
    default: 0.55,
    min: 0,
    max: 1,
    step: 0.05,
    section: 'background' as any,
    showIf: (d) => (d as any)?.textPanelEnabled !== false,
  },
  textPanelTextColor: {
    type: 'color',
    label: 'Подложка под текст: цвет основного текста',
    default: '#FFFFFF',
    section: 'content' as any,
    showIf: (d) => (d as any)?.textPanelEnabled !== false,
  },
  textPanelMutedTextColor: {
    type: 'color',
    label: 'Подложка под текст: цвет вторичного текста',
    default: '#E2E8F0',
    section: 'content' as any,
    showIf: (d) => (d as any)?.textPanelEnabled !== false,
  },

  aspect: {
    type: 'select',
    label: 'Пропорция кадра',
    default: '16/9',
    section: 'layout' as any,
    options: [
      { label: '16:9', value: '16/9' },
      { label: '4:3', value: '4/3' },
      { label: '1:1', value: '1/1' },
      { label: '3:4', value: '3/4' },
    ],
  },

  revealDir: {
    type: 'select',
    label: 'Направление шторки',
    default: 'left',
    section: 'controls' as any,
    options: [
      { label: 'Слева направо', value: 'left' },
      { label: 'Справа налево', value: 'right' },
      { label: 'Сверху вниз', value: 'top' },
      { label: 'Снизу вверх', value: 'bottom' },
    ],
  },

  showArrows: { type: 'boolean', label: 'Стрелки', default: true, section: 'controls' as any },
  showDots: { type: 'boolean', label: 'Точки', default: true, section: 'controls' as any },
  navStyle: {
    type: 'select',
    label: 'Навигация',
    default: 'dots',
    section: 'controls' as any,
    options: [
      { label: 'Точки', value: 'dots' },
      { label: 'Миниатюры', value: 'thumbs' },
    ],
  },
  showCounter: { type: 'boolean', label: 'Счётчик 1 / N', default: true, section: 'controls' as any },
  showAutoplayProgress: { type: 'boolean', label: 'Прогресс автопрокрутки', default: true, section: 'controls' as any },
  loop: { type: 'boolean', label: 'Зациклить', default: true, section: 'controls' as any },

  keyboard: { type: 'boolean', label: 'Клавиши ←/→', default: true, section: 'controls' as any },
  swipe: { type: 'boolean', label: 'Свайп (тач/мышь)', default: true, section: 'controls' as any },

  autoplay: { type: 'boolean', label: 'Автопрокрутка', default: false, section: 'controls' as any },
  autoplayMs: {
    type: 'number',
    label: 'Интервал автопрокрутки (мс)',
    default: 4800,
    min: 1200,
    max: 60000,
    step: 100,
    section: 'controls' as any,
  },
  pauseOnHover: { type: 'boolean', label: 'Пауза при наведении', default: true, section: 'controls' as any },

  transitionMs: {
    type: 'number',
    label: 'Анимация (мс)',
    default: 520,
    min: 0,
    max: 2000,
    step: 10,
    section: 'controls' as any,
  },
  transitionEasing: {
    type: 'select',
    label: 'Кривая анимации',
    default: 'cubic-bezier(0.22,1,0.36,1)',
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
    label: 'Слайды',
    section: 'slides' as any,
    fields: {
      image: { type: 'image', label: 'Фото', default: '/2149429041.jpg', recommendedSize: '1600x900', aspectRatio: 16 / 9 },
      imageAlt: { type: 'text', label: 'Alt-текст фото', default: '' },
      bgType: { type: 'text', label: 'Фоновая типографика', default: 'NORD' },
      title: { type: 'text', label: 'Заголовок', default: 'Нордический акцент' },
      subtitle: { type: 'textarea', label: 'Текст', default: 'Короткий текст.', rows: 3 },

      showButton: { type: 'boolean', label: 'CTA: показывать кнопку', default: false },
      buttonText: { type: 'text', label: 'CTA: текст', default: 'Подробнее', showIf: (sd) => !!(sd as any).showButton },
      buttonLink: { type: 'link', label: 'CTA: ссылка', showIf: (sd) => !!(sd as any).showButton },
    },
  },
}
