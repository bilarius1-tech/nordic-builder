export type HeroCover04ElementKey =
  | 'title'
  | 'subtitle'
  | 'badge'
  | 'meta'
  | 'feature'
  | 'panel'
  | 'statsValue'
  | 'statsLabel'
  | 'primaryButton'
  | 'secondaryButton'

export type HeroCover04ElementsOverrides = Partial<Record<HeroCover04ElementKey, Record<string, any>>>

export const heroCover04ElementOrder: HeroCover04ElementKey[] = [
  'title',
  'subtitle',
  'badge',
  'meta',
  'feature',
  'panel',
  'statsValue',
  'statsLabel',
  'primaryButton',
  'secondaryButton',
]

export const heroCover04ElementLabels: Record<HeroCover04ElementKey, string> = {
  title: 'Заголовок',
  subtitle: 'Подзаголовок',
  badge: 'Бейдж',
  meta: 'Мета-строка',
  feature: 'Пункт',
  panel: 'Карточка пункта',
  statsValue: 'Метрика: значение',
  statsLabel: 'Метрика: подпись',
  primaryButton: 'Кнопка 1',
  secondaryButton: 'Кнопка 2',
}

const legacyFieldMap: Record<HeroCover04ElementKey, Record<string, string>> = {
  title: {
    color: 'titleColor',
    weight: 'titleWeight',
    letterSpacing: 'titleLetterSpacing',
    lineHeight: 'titleLineHeight',
  },
  subtitle: {
    color: 'subtitleColor',
    lineHeight: 'subtitleLineHeight',
  },
  badge: {
    textColor: 'badgeTextColor',
    bgColor: 'badgeBgColor',
    borderColor: 'badgeBorderColor',
  },
  meta: {
    textColor: 'metaTextColor',
  },
  feature: {
    textColor: 'featureTextColor',
  },
  panel: {
    bgColor: 'panelBgColor',
    borderColor: 'panelBorderColor',
  },
  statsValue: {
    color: 'statsValueColor',
  },
  statsLabel: {
    color: 'statsLabelColor',
  },
  primaryButton: {
    bgColor: 'primaryButtonBg',
    textColor: 'primaryButtonTextColor',
    radius: 'primaryButtonRadius',
  },
  secondaryButton: {
    bgColor: 'secondaryButtonBg',
    textColor: 'secondaryButtonTextColor',
    borderColor: 'secondaryButtonBorderColor',
    radius: 'secondaryButtonRadius',
  },
}

function hasLegacyValue(value: unknown) {
  if (value === undefined || value === null) return false
  if (typeof value === 'number') return Number.isFinite(value) && value !== 0
  const str = String(value).trim()
  return !!str && str !== '0'
}

export function getHeroCover04ElementOverrides(rawOverrides: any): HeroCover04ElementsOverrides {
  return getHeroCover04ElementOverridesByView(rawOverrides, 'desktop')
}

export function getHeroCover04ElementOverridesByView(
  rawOverrides: any,
  viewMode: 'desktop' | 'mobile' = 'desktop'
): HeroCover04ElementsOverrides {
  const raw = rawOverrides && typeof rawOverrides === 'object' ? (rawOverrides as any) : {}
  const elementsDesktop = (raw as any).elements
  const desktopFromElements = elementsDesktop && typeof elementsDesktop === 'object' ? (elementsDesktop as HeroCover04ElementsOverrides) : null

  const elementsMobile = (raw as any).elementsMobile
  const mobileFromElements = elementsMobile && typeof elementsMobile === 'object' ? (elementsMobile as HeroCover04ElementsOverrides) : null

  if (desktopFromElements) {
    if (viewMode === 'mobile') {
      return mobileFromElements ? ({ ...desktopFromElements, ...mobileFromElements } as any) : desktopFromElements
    }
    return desktopFromElements
  }

  const legacy = rawOverrides && typeof rawOverrides === 'object' ? rawOverrides : {}
  const elements: HeroCover04ElementsOverrides = {}

  heroCover04ElementOrder.forEach((key) => {
    const mapping = legacyFieldMap[key]
    const next: Record<string, any> = {}

    Object.entries(mapping).forEach(([nextKey, legacyKey]) => {
      const value = (legacy as Record<string, any>)[legacyKey]
      if (hasLegacyValue(value)) next[nextKey] = value
    })

    if (Object.keys(next).length > 0) {
      elements[key] = next
    }
  })

  if (viewMode === 'mobile') {
    // Legacy mapping is treated as desktop baseline. Mobile overrides are only taken from elementsMobile.
    return mobileFromElements ? ({ ...elements, ...mobileFromElements } as any) : elements
  }

  return elements
}
