import type { BlockDefinition } from '@/types'
import { heroSplitIllustration01Schema } from './schema'
import { heroSplitIllustration01Default } from './data'
import { HeroSplitIllustration01Editor } from './Editor'

export const HeroSplitIllustration01: BlockDefinition = {
	id: 'hero-split-illustration-01',
	name: 'Hero: преимущества + иллюстрация',
	category: 'hero',
	description: 'Hero: преимущества + иллюстрация блок',
	icon: 'lucide:layers',
	qualityGate: 'new',
	preview: '/screenshots/hero-split-illustration-01.jpg',
	tags: ['hero', 'modern', 'responsive', 'cta', 'media', 'text', 'inline-edit'],
	schema: heroSplitIllustration01Schema,
	getDefaultData: () => heroSplitIllustration01Default,
	Editor: HeroSplitIllustration01Editor,
}

export default HeroSplitIllustration01

