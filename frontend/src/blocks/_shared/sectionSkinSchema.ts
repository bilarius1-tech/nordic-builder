import type { BlockSchema } from '@/types'

export type SectionSkinSchemaOptions = {
  backgroundPresetLabel?: string
  backgroundColorLabel?: string
  backgroundSection?: string
  contentSection?: string
  includeTextColorOverrides?: boolean

  /** Enables the unified backgroundMode field. When false, the schema behaves like classic legacy presets only. */
  includeBackgroundMode?: boolean
  /** Include legacy preset mode (backgroundPreset/backgroundColor). Default: true. */
  includeLegacyPresets?: boolean
  /** Include solid color mode. Default: true. */
  includeSolid?: boolean
  /** Include gradient mode. Default: true. */
  includeGradient?: boolean
  /** Include image + overlay mode. Default: true. */
  includeImage?: boolean
  /** Include video + overlay mode (NOTE: requires block to actually render <video>). Default: false. */
  includeVideo?: boolean
}

export function makeSectionSkinSchema(options: SectionSkinSchemaOptions = {}): BlockSchema {
  const {
    backgroundPresetLabel = 'Фон секции',
    backgroundColorLabel = 'Цвет фона (если выбран “Кастомный”)',
    backgroundSection = 'background',
    contentSection = 'content',
    includeTextColorOverrides = true,

    includeBackgroundMode = true,
    includeLegacyPresets = true,
    includeSolid = true,
    includeGradient = true,
    includeImage = true,
    includeVideo = true,
  } = options

  const backgroundModeOptions: Array<{ label: string; value: string }> = [
    ...(includeLegacyPresets ? [{ label: 'Как раньше (пресеты)', value: 'legacy' }] : []),
    ...(includeSolid ? [{ label: 'Однотонный цвет', value: 'solid' }] : []),
    ...(includeGradient ? [{ label: 'Градиент', value: 'gradient' }] : []),
    ...(includeImage ? [{ label: 'Фото + затемнение', value: 'image' }] : []),
    ...(includeVideo ? [{ label: 'Видео + затемнение', value: 'video' }] : []),
  ]

  const defaultBackgroundMode = includeLegacyPresets
    ? 'legacy'
    : (backgroundModeOptions[0]?.value || 'solid')

  return {
    ...(includeBackgroundMode
      ? {
          backgroundMode: {
            type: 'select',
            label: 'Фон секции: режим',
            default: defaultBackgroundMode,
            section: backgroundSection as any,
            tab: 'layout',
            description:
              'Фундамент: цвет / градиент / фото+затемнение / видео+затемнение. “Как раньше” использует пресеты ниже (light/dark/gradient/custom).',
            options: backgroundModeOptions as any,
          },
        }
      : {}),

    ...(includeBackgroundMode && includeSolid
      ? {
          solidBackgroundColor: {
            type: 'color',
            label: 'Однотонный: цвет',
            default: 'var(--color-background)',
            section: backgroundSection as any,
            tab: 'layout',
            showIf: (d) => String((d as any)?.backgroundMode || defaultBackgroundMode) === 'solid',
          },
        }
      : {}),

    backgroundPreset: {
      type: 'select',
      label: backgroundPresetLabel,
      default: 'light',
      section: backgroundSection as any,
      tab: 'layout',
      showIf: includeBackgroundMode
        ? ((d) => String((d as any)?.backgroundMode || defaultBackgroundMode) === 'legacy')
        : undefined,
      options: [
        { label: 'Прозрачный (наследовать фон страницы)', value: 'transparent' },
        { label: 'Светлый (белый)', value: 'light' },
        { label: 'Тёмный (почти чёрный)', value: 'dark' },
        { label: 'Градиент', value: 'gradient' },
        { label: 'Кастомный цвет', value: 'custom' },
      ],
    },
    gradientType: {
      type: 'select',
      label: 'Тип градиента',
      default: 'linear',
      section: backgroundSection as any,
      tab: 'layout',
      options: [
        { label: 'Линейный', value: 'linear' },
        { label: 'Радиальный', value: 'radial' },
      ],
      showIf: (d) => String((d as any)?.backgroundPreset || '') === 'gradient' || String((d as any)?.backgroundMode || defaultBackgroundMode) === 'gradient',
    },
    gradientFrom: {
      type: 'color',
      label: 'Градиент: цвет 1',
      default: '#FFFFFF',
      section: backgroundSection as any,
      tab: 'layout',
      showIf: (d) => String((d as any)?.backgroundPreset || '') === 'gradient' || String((d as any)?.backgroundMode || defaultBackgroundMode) === 'gradient',
    },
    gradientTo: {
      type: 'color',
      label: 'Градиент: цвет 2',
      default: '#F6F7F5',
      section: backgroundSection as any,
      tab: 'layout',
      showIf: (d) => String((d as any)?.backgroundPreset || '') === 'gradient' || String((d as any)?.backgroundMode || defaultBackgroundMode) === 'gradient',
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
      tab: 'layout',
      showIf: (d) => (String((d as any)?.backgroundPreset || '') === 'gradient' || String((d as any)?.backgroundMode || defaultBackgroundMode) === 'gradient') && String((d as any)?.gradientType || 'linear') === 'linear',
    },
    backgroundColor: {
      type: 'color',
      label: backgroundColorLabel,
      default: '#FFFFFF',
      section: backgroundSection as any,
      tab: 'layout',
      showIf: (d) => String((d as any)?.backgroundPreset || '') === 'custom',
    },

    sectionBgMediaOverlayEnabled: {
      type: 'boolean',
      label: 'Затемнение (для фото/видео): включить',
      default: true,
      section: backgroundSection as any,
      tab: 'layout',
      showIf: (d) => {
        const mode = String((d as any)?.backgroundMode || defaultBackgroundMode)
        return mode === 'image' || mode === 'video'
      },
    },
    sectionBgMediaOverlayColor: {
      type: 'color',
      label: 'Затемнение: цвет',
      default: 'var(--color-text)',
      section: backgroundSection as any,
      tab: 'layout',
      showIf: (d) => {
        const mode = String((d as any)?.backgroundMode || defaultBackgroundMode)
        return (mode === 'image' || mode === 'video') && (d as any)?.sectionBgMediaOverlayEnabled !== false
      },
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
      tab: 'layout',
      showIf: (d) => {
        const mode = String((d as any)?.backgroundMode || defaultBackgroundMode)
        return (mode === 'image' || mode === 'video') && (d as any)?.sectionBgMediaOverlayEnabled !== false
      },
    },

    sectionBgImage: {
      type: 'image',
      label: 'Фото: изображение',
      default: '',
      recommendedSize: '1920x1080',
      aspectRatio: 16 / 9,
      section: backgroundSection as any,
      tab: 'layout',
      showIf: (d) => String((d as any)?.backgroundMode || defaultBackgroundMode) === 'image',
      description: 'Локальный путь (/1.jpg) или загруженный ассет (nb-asset://...).',
    },
    sectionBgImageAlt: {
      type: 'text',
      label: 'Фото: ALT (обычно пусто)',
      default: '',
      section: backgroundSection as any,
      tab: 'layout',
      showIf: (d) => String((d as any)?.backgroundMode || defaultBackgroundMode) === 'image' && !!String((d as any)?.sectionBgImage || '').trim(),
      description: 'Фон обычно декоративный. Если изображение несёт смысл — укажите ALT.',
    },
    sectionBgImagePosition: {
      type: 'select',
      label: 'Фото: позиция',
      default: 'center',
      section: backgroundSection as any,
      tab: 'layout',
      showIf: (d) => String((d as any)?.backgroundMode || defaultBackgroundMode) === 'image' && !!String((d as any)?.sectionBgImage || '').trim(),
      options: [
        { label: 'По центру', value: 'center' },
        { label: 'Сверху', value: 'top' },
        { label: 'Снизу', value: 'bottom' },
        { label: 'Слева', value: 'left' },
        { label: 'Справа', value: 'right' },
      ],
    },

    sectionBgVideoSrc: {
      type: 'file',
      label: 'Видео: файл (MP4/WebM)',
      default: '',
      section: backgroundSection as any,
      tab: 'layout',
      showIf: (d) => String((d as any)?.backgroundMode || defaultBackgroundMode) === 'video',
      description: 'Можно загрузить файл (nb-asset://...) или вставить ПРЯМУЮ ссылку на .mp4/.webm.',
    },
    sectionBgVideoPoster: {
      type: 'image',
      label: 'Видео: постер (fallback)',
      default: '',
      section: backgroundSection as any,
      tab: 'layout',
      showIf: (d) => String((d as any)?.backgroundMode || defaultBackgroundMode) === 'video',
      description: 'Показывается если видео не загрузилось/не разрешено автопроигрывание, а также при prefers-reduced-motion.',
    },
    sectionBgVideoPosterAlt: {
      type: 'text',
      label: 'Постер: ALT (обычно пусто)',
      default: '',
      section: backgroundSection as any,
      tab: 'layout',
      showIf: (d) => String((d as any)?.backgroundMode || defaultBackgroundMode) === 'video' && !!String((d as any)?.sectionBgVideoPoster || '').trim(),
      description: 'Постер используется как фон. Для декоративных изображений ALT лучше оставлять пустым.',
    },
    autoTone: {
      type: 'boolean',
      label: 'Авто-контраст (тон) по фону',
      default: true,
      section: backgroundSection as any,
      tab: 'layout',
    },
    tone: {
      type: 'select',
      label: 'Тон (если авто-контраст выключен)',
      default: 'dark',
      section: backgroundSection as any,
      tab: 'layout',
      options: [
        { label: 'Тёмный текст', value: 'dark' },
        { label: 'Светлый текст', value: 'light' },
      ],
      // Для градиента авто-определение контраста ненадёжно, поэтому тон всегда доступен.
      showIf: (d) => {
        const mode = String((d as any)?.backgroundMode || defaultBackgroundMode)
        const preset = String((d as any)?.backgroundPreset || '')
        return (d as any)?.autoTone === false || preset === 'gradient' || mode === 'gradient' || mode === 'image' || mode === 'video'
      },
    },

    ...(includeTextColorOverrides
      ? {
          useCustomTextColors: {
            type: 'boolean',
            label: 'Переопределить цвета текста вручную',
            default: false,
            section: contentSection as any,
          },
          textColor: {
            type: 'color',
            label: 'Цвет основного текста',
            default: '#0B1220',
            section: contentSection as any,
            showIf: (data) => !!(data as any)?.useCustomTextColors,
          },
          mutedTextColor: {
            type: 'color',
            label: 'Цвет вторичного текста',
            default: '#64748B',
            section: contentSection as any,
            showIf: (data) => !!(data as any)?.useCustomTextColors,
          },
        }
      : {}),
  }
}
