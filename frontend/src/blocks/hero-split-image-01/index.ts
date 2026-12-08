import type { BlockDefinition } from '@/types'
import { heroSplitImage01Schema } from './schema'
import { heroSplitImage01Default } from './data'
import { HeroSplitImage01Editor } from './Editor'

export const HeroSplitImage01: BlockDefinition = {
	id: 'hero-split-image-01',
	name: 'Hero: классический (картинка слева/справа)',
	category: 'hero',
	description: 'Hero: классический (картинка слева/справа) блок',
	icon: 'lucide:layers',
	qualityGate: 'new',
	preview: '/screenshots/hero-split-image-01.jpg',
	tags: ['hero', 'contract', 'modern', 'responsive', 'cta', 'media', 'text', 'inline-edit'],
	schema: heroSplitImage01Schema,
	getDefaultData: () => heroSplitImage01Default,
	Editor: HeroSplitImage01Editor,
}

export default HeroSplitImage01

