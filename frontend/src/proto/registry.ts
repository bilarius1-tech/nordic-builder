import type { ReactNode } from 'react'
import { getSampleDefaultData, SampleProtoVariant } from '@/proto/blocks/_sample/SampleProto'
import { getHeroBento01DefaultData, HeroBento01V1, HeroBento01V2, HeroBento01V3 } from '@/proto/blocks/hero-bento-01/HeroBento01'
import {
  getHeroFloatingBadges01DefaultData,
  HeroFloatingBadges01V1,
  HeroFloatingBadges01V2,
  HeroFloatingBadges01V3,
} from '@/proto/blocks/hero-floating-badges-01/HeroFloatingBadges01'
import {
  getHeroIconShowcase01DefaultData,
  HeroIconShowcase01V1,
  HeroIconShowcase01V2,
  HeroIconShowcase01V3,
} from '@/proto/blocks/hero-icon-showcase-01/HeroIconShowcase01'
import { getHeroIdeas01DefaultData, HeroIdeas01V1, HeroIdeas01V2, HeroIdeas01V3 } from '@/proto/blocks/hero-ideas-01/HeroIdeas01'
import { getHeroIdeas02DefaultData, HeroIdeas02V1, HeroIdeas02V2, HeroIdeas02V3 } from '@/proto/blocks/hero-ideas-02/HeroIdeas02'
import {
  getHeroKineticScroll01DefaultData,
  HeroKineticScroll01V1,
  HeroKineticScroll01V2,
  HeroKineticScroll01V3,
} from '@/proto/blocks/hero-kinetic-scroll-01/HeroKineticScroll01'
import {
  getHeroSplitInteractive01DefaultData,
  HeroSplitInteractive01V1,
  HeroSplitInteractive01V2,
  HeroSplitInteractive01V3,
} from '@/proto/blocks/hero-split-interactive-01/HeroSplitInteractive01'
import {
  getHeroSplitVideo01DefaultData,
  HeroSplitVideo01V1,
  HeroSplitVideo01V2,
  HeroSplitVideo01V3,
} from '@/proto/blocks/hero-split-video-01/HeroSplitVideo01'
import { getHeroStoryDefaultData, HeroStoryV1, HeroStoryV2, HeroStoryV3 } from '@/proto/blocks/hero-story-01/HeroStory01'
import { getHeroSwissDefaultData, HeroSwissV1, HeroSwissV2, HeroSwissV3 } from '@/proto/blocks/hero-swiss-01/HeroSwiss01'
import {
  getHeroSwissType01DefaultData,
  HeroSwissType01V1,
  HeroSwissType01V2,
  HeroSwissType01V3,
} from '@/proto/blocks/hero-swiss-type-01/HeroSwissType01'
import {
  getHeroVideoCards01DefaultData,
  HeroVideoCards01V1,
  HeroVideoCards01V2,
  HeroVideoCards01V3,
} from '@/proto/blocks/hero-video-cards-01/HeroVideoCards01'
import {
  getHeroVideoMask01DefaultData,
  HeroVideoMask01V1,
  HeroVideoMask01V2,
  HeroVideoMask01V3,
} from '@/proto/blocks/hero-video-mask-01/HeroVideoMask01'

export type ProtoViewMode = 'desktop' | 'tablet' | 'mobile'

export type ProtoStatus = 'new' | 'in-progress' | 'ready' | 'archived'

export type ProtoVariant = {
  key: string
  title: string
  description?: string
  promoteToBlockId?: string
  getDefaultData: () => any
  Render: (props: { data: any; viewMode: ProtoViewMode }) => ReactNode
}

export type ProtoRegistryEntry = {
  protoId: string
  title: string
  category?: string
  status?: ProtoStatus
  variants: ProtoVariant[]
}

type RegisterProtoInput = Omit<ProtoRegistryEntry, 'protoId'> & { id: string }

const _protoRegistry: ProtoRegistryEntry[] = []

function registerProto(input: RegisterProtoInput) {
  _protoRegistry.push({
    protoId: input.id,
    title: input.title,
    category: input.category,
    status: input.status,
    variants: input.variants,
  })
}

registerProto({
  id: 'sample-proto-01',
  title: 'sample-proto-01 — Primitives showcase',
  category: 'meta',
  status: 'ready',
  variants: [
    {
      key: 'v1',
      title: 'v1 — Grid',
      getDefaultData: getSampleDefaultData,
      Render: ({ data, viewMode }) => SampleProtoVariant({ data, viewMode, layout: 'grid' }),
    },
    {
      key: 'v2',
      title: 'v2 — Stack',
      getDefaultData: getSampleDefaultData,
      Render: ({ data, viewMode }) => SampleProtoVariant({ data, viewMode, layout: 'stack' }),
    },
    {
      key: 'v3',
      title: 'v3 — Wide',
      getDefaultData: getSampleDefaultData,
      Render: ({ data, viewMode }) => SampleProtoVariant({ data, viewMode, layout: 'wide' }),
    },
  ],
})

registerProto({
  id: 'hero-bento-01',
  title: 'Hero Bento 01 (Сетчатый герой)',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1 — Видимые границы (Tech / SaaS)',
      promoteToBlockId: 'hero-bento-borders-01',
      getDefaultData: getHeroBento01DefaultData,
      Render: ({ data, viewMode }) => HeroBento01V1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2 — Легкий фон и тени (Modern Product)',
      promoteToBlockId: 'hero-bento-shadows-01',
      getDefaultData: getHeroBento01DefaultData,
      Render: ({ data, viewMode }) => HeroBento01V2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3 — Темная тема с hover-эффектами (Interactive)',
      promoteToBlockId: 'hero-bento-interactive-01',
      getDefaultData: getHeroBento01DefaultData,
      Render: ({ data, viewMode }) => HeroBento01V3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-floating-badges-01',
  title: 'Hero Floating Badges 01',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1 — Темная тема',
      promoteToBlockId: 'hero-floating-badges-dark-01',
      getDefaultData: getHeroFloatingBadges01DefaultData,
      Render: ({ data, viewMode }) => HeroFloatingBadges01V1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2 — Сетка',
      promoteToBlockId: 'hero-floating-badges-split-01',
      getDefaultData: getHeroFloatingBadges01DefaultData,
      Render: ({ data, viewMode }) => HeroFloatingBadges01V2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3 — Светлая тема',
      promoteToBlockId: 'hero-floating-badges-light-01',
      getDefaultData: getHeroFloatingBadges01DefaultData,
      Render: ({ data, viewMode }) => HeroFloatingBadges01V3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-icon-showcase-01',
  title: 'Hero Icon Showcase 01',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1 — Темная тема',
      promoteToBlockId: 'hero-icon-showcase-dark-01',
      getDefaultData: getHeroIconShowcase01DefaultData,
      Render: ({ data, viewMode }) => HeroIconShowcase01V1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2 — Светлая тема',
      promoteToBlockId: 'hero-icon-showcase-light-01',
      getDefaultData: getHeroIconShowcase01DefaultData,
      Render: ({ data, viewMode }) => HeroIconShowcase01V2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3 — Альтернативная',
      promoteToBlockId: 'hero-icon-showcase-alt-01',
      getDefaultData: getHeroIconShowcase01DefaultData,
      Render: ({ data, viewMode }) => HeroIconShowcase01V3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-ideas-01',
  title: 'Hero Ideas 01',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1',
      getDefaultData: getHeroIdeas01DefaultData,
      Render: ({ data, viewMode }) => HeroIdeas01V1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2',
      getDefaultData: getHeroIdeas01DefaultData,
      Render: ({ data, viewMode }) => HeroIdeas01V2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3',
      getDefaultData: getHeroIdeas01DefaultData,
      Render: ({ data, viewMode }) => HeroIdeas01V3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-ideas-02',
  title: 'Hero Ideas 02',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1',
      getDefaultData: getHeroIdeas02DefaultData,
      Render: ({ data, viewMode }) => HeroIdeas02V1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2',
      getDefaultData: getHeroIdeas02DefaultData,
      Render: ({ data, viewMode }) => HeroIdeas02V2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3',
      getDefaultData: getHeroIdeas02DefaultData,
      Render: ({ data, viewMode }) => HeroIdeas02V3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-kinetic-scroll-01',
  title: 'Hero Kinetic Scroll 01 (Кинетический скролл)',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1 — Fade-out и смещение вверх',
      promoteToBlockId: 'hero-kinetic-fade-01',
      getDefaultData: getHeroKineticScroll01DefaultData,
      Render: ({ data, viewMode }) => HeroKineticScroll01V1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2 — Crossfade (смена текста)',
      promoteToBlockId: 'hero-kinetic-crossfade-01',
      getDefaultData: getHeroKineticScroll01DefaultData,
      Render: ({ data, viewMode }) => HeroKineticScroll01V2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3 — Разлет букв/слов (Transform)',
      promoteToBlockId: 'hero-kinetic-fly-01',
      getDefaultData: getHeroKineticScroll01DefaultData,
      Render: ({ data, viewMode }) => HeroKineticScroll01V3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-split-interactive-01',
  title: 'Hero Split Interactive 01 (Сплит-экран)',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1 — Статичный сплит 50/50',
      promoteToBlockId: 'hero-split-static-01',
      getDefaultData: getHeroSplitInteractive01DefaultData,
      Render: ({ data, viewMode }) => HeroSplitInteractive01V1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2 — Плавная анимация ширины',
      promoteToBlockId: 'hero-split-width-01',
      getDefaultData: getHeroSplitInteractive01DefaultData,
      Render: ({ data, viewMode }) => HeroSplitInteractive01V2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3 — Анимация + смена прозрачности',
      promoteToBlockId: 'hero-split-opacity-01',
      getDefaultData: getHeroSplitInteractive01DefaultData,
      Render: ({ data, viewMode }) => HeroSplitInteractive01V3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-split-video-01',
  title: 'Hero Split Video 01',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1 — Темная тема',
      promoteToBlockId: 'hero-split-video-dark-01',
      getDefaultData: getHeroSplitVideo01DefaultData,
      Render: ({ data, viewMode }) => HeroSplitVideo01V1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2 — Светлая тема',
      promoteToBlockId: 'hero-split-video-light-01',
      getDefaultData: getHeroSplitVideo01DefaultData,
      Render: ({ data, viewMode }) => HeroSplitVideo01V2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3 — Центрированный',
      promoteToBlockId: 'hero-split-video-center-01',
      getDefaultData: getHeroSplitVideo01DefaultData,
      Render: ({ data, viewMode }) => HeroSplitVideo01V3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-story-01',
  title: 'Hero Story 01',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1',
      getDefaultData: getHeroStoryDefaultData,
      Render: ({ data, viewMode }) => HeroStoryV1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2',
      getDefaultData: getHeroStoryDefaultData,
      Render: ({ data, viewMode }) => HeroStoryV2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3',
      getDefaultData: getHeroStoryDefaultData,
      Render: ({ data, viewMode }) => HeroStoryV3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-swiss-01',
  title: 'Hero Swiss 01 (International Typographic Style)',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1',
      promoteToBlockId: 'hero-swiss-01',
      getDefaultData: getHeroSwissDefaultData,
      Render: ({ data, viewMode }) => HeroSwissV1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2',
      promoteToBlockId: 'hero-swiss-02',
      getDefaultData: getHeroSwissDefaultData,
      Render: ({ data, viewMode }) => HeroSwissV2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3',
      promoteToBlockId: 'hero-swiss-03',
      getDefaultData: getHeroSwissDefaultData,
      Render: ({ data, viewMode }) => HeroSwissV3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-swiss-type-01',
  title: 'Hero Swiss Type 01 (Typography & media)',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1 — Сетка + медиа справа',
      promoteToBlockId: 'hero-swiss-type-grid-01',
      getDefaultData: getHeroSwissType01DefaultData,
      Render: ({ data, viewMode }) => HeroSwissType01V1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2 — Инверсия, акцентная линия',
      promoteToBlockId: 'hero-swiss-type-dark-01',
      getDefaultData: getHeroSwissType01DefaultData,
      Render: ({ data, viewMode }) => HeroSwissType01V2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3 — Текст поверх видео (mix-blend)',
      promoteToBlockId: 'hero-swiss-type-media-01',
      getDefaultData: getHeroSwissType01DefaultData,
      Render: ({ data, viewMode }) => HeroSwissType01V3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-video-cards-01',
  title: 'Hero Video Cards 01',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1 — Темная тема',
      promoteToBlockId: 'hero-video-cards-dark-01',
      getDefaultData: getHeroVideoCards01DefaultData,
      Render: ({ data, viewMode }) => HeroVideoCards01V1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2 — Светлая тема',
      promoteToBlockId: 'hero-video-cards-light-01',
      getDefaultData: getHeroVideoCards01DefaultData,
      Render: ({ data, viewMode }) => HeroVideoCards01V2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3 — Альтернативная',
      promoteToBlockId: 'hero-video-cards-alt-01',
      getDefaultData: getHeroVideoCards01DefaultData,
      Render: ({ data, viewMode }) => HeroVideoCards01V3({ data, viewMode }),
    },
  ],
})

registerProto({
  id: 'hero-video-mask-01',
  title: 'Hero Video Mask 01 (Кинематографичный минимализм)',
  category: 'hero',
  status: 'new',
  variants: [
    {
      key: 'v1',
      title: 'v1 — Видео внутри текста (Темная тема)',
      promoteToBlockId: 'hero-video-mask-dark-01',
      getDefaultData: getHeroVideoMask01DefaultData,
      Render: ({ data, viewMode }) => HeroVideoMask01V1({ data, viewMode }),
    },
    {
      key: 'v2',
      title: 'v2 — Видео внутри текста + Декор (Светлая тема)',
      promoteToBlockId: 'hero-video-mask-light-01',
      getDefaultData: getHeroVideoMask01DefaultData,
      Render: ({ data, viewMode }) => HeroVideoMask01V2({ data, viewMode }),
    },
    {
      key: 'v3',
      title: 'v3 — Видео внутри текста + Жидкое искажение',
      promoteToBlockId: 'hero-video-mask-liquid-01',
      getDefaultData: getHeroVideoMask01DefaultData,
      Render: ({ data, viewMode }) => HeroVideoMask01V3({ data, viewMode }),
    },
  ],
})

export const protoRegistry: ProtoRegistryEntry[] = _protoRegistry
