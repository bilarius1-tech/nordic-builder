import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'

export const heroVideo01Schema: BlockSchema = {
  ...makeSectionSkinSchema({ backgroundSection: 'background', contentSection: 'content' }),

  videoEnabled: { type: 'boolean', label: 'Видео: включено', default: true, section: 'background' as any },
  videoSrc: {
    type: 'file',
    label: 'Видео: файл (MP4/WebM)',
    default: '',
    section: 'background' as any,
    showIf: (d) => d?.videoEnabled !== false,
    description: 'Можно загрузить файл (nb-asset://...) или вставить ПРЯМУЮ ссылку на .mp4/.webm (не ссылку на страницу VK/YouTube и т.п.).',
  },
  posterImage: {
    type: 'image',
    label: 'Видео: постер (fallback)',
    default: '/1.jpg',
    section: 'background' as any,
    description: 'Показывается если видео не загрузилось/не разрешено автопроигрывание, а также при prefers-reduced-motion.',
  },
  posterImageAlt: {
    type: 'text',
    label: 'Постер: ALT (обычно пусто)',
    default: '',
    section: 'background' as any,
    description: 'Постер используется как фон. Для декоративных изображений ALT лучше оставлять пустым.',
  },
  overlayColor: { type: 'color', label: 'Затемнение: цвет', default: 'var(--color-text)', section: 'background' as any },
  overlayOpacity: { type: 'number', label: 'Затемнение: сила', default: 55, min: 0, max: 90, step: 1, unit: '%', section: 'background' as any },

  minHeightVh: { type: 'number', label: 'Высота секции', default: 80, min: 40, max: 100, step: 5, unit: 'vh', section: 'content' as any },
  contentAlign: {
    type: 'select',
    label: 'Выравнивание текста',
    default: 'center',
    section: 'content' as any,
    options: [
      { label: 'По центру', value: 'center' },
      { label: 'По левому краю', value: 'left' },
      { label: 'По правому краю', value: 'right' },
    ],
  },

  kicker: { type: 'text', label: 'Кикер', default: 'Видео‑обложка', section: 'content' as any },
  typography: {
    type: 'group',
    label: 'Типографика (desktop/mobile)',
    section: 'content',
    description: 'Размеры задаются в px. Блок задаёт только --nb-font-size, а масштаб берётся из глобального дизайна (heading/subheading scale). В mobile preview размер фиксируется в mobile px.',
    fields: {
      titleDesktopPx: { type: 'number', label: 'Заголовок — desktop', default: 72, min: 24, max: 180, step: 1, unit: 'px' },
      titleMobilePx: { type: 'number', label: 'Заголовок — mobile', default: 35, min: 18, max: 140, step: 1, unit: 'px' },
      subtitleDesktopPx: { type: 'number', label: 'Подзаголовок — desktop', default: 18, min: 12, max: 64, step: 1, unit: 'px' },
      subtitleMobilePx: { type: 'number', label: 'Подзаголовок — mobile', default: 16, min: 10, max: 48, step: 1, unit: 'px' },
    },
  },
  title: { type: 'textarea', label: 'Заголовок', default: 'Ваш бренд —\nв движении', rows: 3, section: 'content' as any },
  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
    default:
      'Фон‑видео на всю ширину + аккуратное затемнение. Текст и кнопки остаются читабельными, а экспорт не ломается (есть постер‑заглушка).',
    rows: 4,
    section: 'content' as any,
  },

  showPrimary: { type: 'boolean', label: 'Показывать кнопку 1', default: true, section: 'content' as any },
  primaryText: { type: 'text', label: 'Кнопка 1: текст', default: 'Посмотреть каталог', section: 'content' as any, showIf: (d) => d?.showPrimary !== false },
  primaryLink: { type: 'link', label: 'Кнопка 1: ссылка', default: '/#catalog', section: 'content' as any, showIf: (d) => d?.showPrimary !== false },

  showSecondary: { type: 'boolean', label: 'Показывать кнопку 2', default: true, section: 'content' as any },
  secondaryText: { type: 'text', label: 'Кнопка 2: текст', default: 'Связаться', section: 'content' as any, showIf: (d) => d?.showSecondary !== false },
  secondaryLink: { type: 'link', label: 'Кнопка 2: ссылка', default: '/#contacts', section: 'content' as any, showIf: (d) => d?.showSecondary !== false },
}
