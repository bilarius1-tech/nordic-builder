import type { BlockSchema } from '@/types'

export type SectionSkinTokensSchemaOptions = {
  backgroundSection?: string
  contentSection?: string
}

export type SectionBackgroundFoundationTokensSchemaOptions = {
  backgroundSection?: string
  contentSection?: string
  /** Include solid color mode (color picker). Default: true. */
  includeSolid?: boolean
  /** Include gradient mode. Default: true. */
  includeGradient?: boolean
  /** Include image + overlay mode. Default: true. */
  includeImage?: boolean
  /** Include video + overlay mode. Default: true. */
  includeVideo?: boolean
}

export type BackgroundTokenSchemaOptions = {
  backgroundSection?: string
  /**
   * When true, adds an empty option that means: use legacy backgroundPreset/backgroundColor.
   * Useful for hybrid migrations.
   */
  allowEmpty?: boolean
  /** Default value for backgroundToken (usually '' for hybrid, 'background' for tokens-first). */
  defaultValue?: string
}

export function makeBackgroundTokenSchema(options: BackgroundTokenSchemaOptions = {}): BlockSchema {
  // Deprecated: we're moving to a single “foundation” background model
  // (color / gradient / image+overlay / video+overlay). Keep the function
  // for backward compatibility in old schemas, but render nothing.
  void options
  return {}
}

/**
 * Token-first baseline for section background + text tone.
 *
 * Why:
 * - Works with Global Design presets out of the box (CSS vars)
 * - Avoids hardcoded hex colors in new blocks
 */
export function makeSectionSkinTokensSchema(options: SectionSkinTokensSchemaOptions = {}): BlockSchema {
  const { backgroundSection = 'background', contentSection = 'content' } = options

  // Keep the function name for backward compatibility, but provide the full
  // “foundation” background controls so all token-first blocks share the same UX.
  return makeSectionBackgroundFoundationTokensSchema({
    backgroundSection,
    contentSection,
    includeSolid: true,
    includeGradient: true,
    includeImage: true,
    includeVideo: true,
  })
}

/**
 * Tokens-first “foundation” for section background.
 *
 * Goal:
 * - One unified, strict-safe model: token / gradient / image+overlay / video+overlay
 * - No hex defaults; only CSS vars and tokens
 *
 * Note: real <video> rendering still depends on the block; this schema provides data/UX.
 */
export function makeSectionBackgroundFoundationTokensSchema(
  options: SectionBackgroundFoundationTokensSchemaOptions = {},
): BlockSchema {
  const {
    backgroundSection = 'background',
    contentSection = 'content',
    includeSolid = true,
    includeGradient = true,
    includeImage = true,
    includeVideo = true,
  } = options

  const modeOptions: Array<{ label: string; value: string }> = [
    ...(includeSolid ? [{ label: 'Цвет', value: 'solid' }] : []),
    ...(includeGradient ? [{ label: 'Градиент', value: 'gradient' }] : []),
    ...(includeImage ? [{ label: 'Фото + затемнение', value: 'image' }] : []),
    ...(includeVideo ? [{ label: 'Видео + затемнение', value: 'video' }] : []),
  ]

  const defaultMode = modeOptions[0]?.value || 'solid'

  return {
    backgroundMode: {
      type: 'select',
      label: 'Фон секции: режим',
      default: defaultMode,
      section: backgroundSection as any,
      tab: 'content',
      options: modeOptions as any,
      description:
        'Фундамент: цвет / градиент / фото+затемнение / видео+затемнение. Для видео нужен рендер-слой (иначе будет постер/фоллбек).',
    },

    ...(includeSolid
      ? {
          solidBackgroundColor: {
            type: 'color',
            label: 'Цвет фона',
            default: '',
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => String(d?.backgroundMode || defaultMode) === 'solid',
            description: 'Пусто = использовать var(--color-background).',
          },
        }
      : {}),

    ...(includeGradient
      ? {
          gradientType: {
            type: 'select',
            label: 'Тип градиента',
            default: 'linear',
            section: backgroundSection as any,
            tab: 'content',
            options: [
              { label: 'Линейный', value: 'linear' },
              { label: 'Радиальный', value: 'radial' },
            ],
            showIf: (d: any) => String(d?.backgroundMode || defaultMode) === 'gradient',
          },
          gradientFromColor: {
            type: 'color',
            label: 'Градиент: цвет 1',
            default: '',
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => String(d?.backgroundMode || defaultMode) === 'gradient',
            description: 'Пусто = использовать var(--color-background) как фоллбек.',
          },
          gradientToColor: {
            type: 'color',
            label: 'Градиент: цвет 2',
            default: '',
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => String(d?.backgroundMode || defaultMode) === 'gradient',
            description: 'Пусто = использовать var(--color-surface) как фоллбек.',
          },
          gradientAngle: {
            type: 'number',
            label: 'Угол (для линейного)',
            default: 135,
            min: 0,
            max: 360,
            step: 1,
            unit: 'deg',
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => String(d?.backgroundMode || defaultMode) === 'gradient' && String(d?.gradientType || 'linear') === 'linear',
          },
        }
      : {}),

    ...(includeImage || includeVideo
      ? {
          sectionBgMediaOverlayEnabled: {
            type: 'boolean',
            label: 'Затемнение: включить',
            default: true,
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => {
              const mode = String(d?.backgroundMode || defaultMode)
              return mode === 'image' || mode === 'video'
            },
          },
          sectionBgMediaOverlayColor: {
            type: 'color',
            label: 'Затемнение: цвет (приоритет)',
            default: '',
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => {
              const mode = String(d?.backgroundMode || defaultMode)
              return (mode === 'image' || mode === 'video') && d?.sectionBgMediaOverlayEnabled !== false
            },
            description: 'Если задан цвет — он используется вместо токена (удобно для точного затемнения).',
          },
          sectionBgMediaOverlayOpacity: {
            type: 'number',
            label: 'Затемнение: сила',
            default: 45,
            min: 0,
            max: 90,
            step: 1,
            unit: '%',
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => {
              const mode = String(d?.backgroundMode || defaultMode)
              return (mode === 'image' || mode === 'video') && d?.sectionBgMediaOverlayEnabled !== false
            },
          },
        }
      : {}),

    ...(includeImage
      ? {
          sectionBgImage: {
            type: 'image',
            label: 'Фото: изображение',
            default: '',
            recommendedSize: '1920x1080',
            aspectRatio: 16 / 9,
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => String(d?.backgroundMode || defaultMode) === 'image',
            description: 'Локальный путь (/1.jpg) или загруженный ассет (nb-asset://...).',
          },
          sectionBgImageAlt: {
            type: 'text',
            label: 'Фото: ALT (обычно пусто)',
            default: '',
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => String(d?.backgroundMode || defaultMode) === 'image' && !!String(d?.sectionBgImage || '').trim(),
            description: 'Фон обычно декоративный. Если изображение несёт смысл — укажите ALT.',
          },
          sectionBgImagePosition: {
            type: 'select',
            label: 'Фото: позиция',
            default: 'center',
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => String(d?.backgroundMode || defaultMode) === 'image' && !!String(d?.sectionBgImage || '').trim(),
            options: [
              { label: 'По центру', value: 'center' },
              { label: 'Сверху', value: 'top' },
              { label: 'Снизу', value: 'bottom' },
              { label: 'Слева', value: 'left' },
              { label: 'Справа', value: 'right' },
            ],
          },
        }
      : {}),

    ...(includeVideo
      ? {
          sectionBgVideoSrc: {
            type: 'file',
            label: 'Видео: файл (MP4/WebM)',
            default: '',
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => String(d?.backgroundMode || defaultMode) === 'video',
            description: 'Можно загрузить файл (nb-asset://...) или вставить ПРЯМУЮ ссылку на .mp4/.webm.',
          },
          sectionBgVideoPoster: {
            type: 'image',
            label: 'Видео: постер (fallback)',
            default: '',
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => String(d?.backgroundMode || defaultMode) === 'video',
            description: 'Показывается если видео не загрузилось/не разрешено автопроигрывание, а также при prefers-reduced-motion.',
          },
          sectionBgVideoPosterAlt: {
            type: 'text',
            label: 'Постер: ALT (обычно пусто)',
            default: '',
            section: backgroundSection as any,
            tab: 'content',
            showIf: (d: any) => String(d?.backgroundMode || defaultMode) === 'video' && !!String(d?.sectionBgVideoPoster || '').trim(),
            description: 'Постер используется как фон. Для декоративных изображений ALT лучше оставлять пустым.',
          },
        }
      : {}),

    tone: {
      type: 'select',
      label: 'Тон текста',
      default: 'dark',
      section: contentSection as any,
      tab: 'content',
      options: [
        { label: 'Тёмный текст (var(--color-text))', value: 'dark' },
        { label: 'Светлый текст (var(--color-background))', value: 'light' },
      ],
      description: 'Если фон тёмный/контрастный — выберите светлый тон вручную.',
    },
  }
}
