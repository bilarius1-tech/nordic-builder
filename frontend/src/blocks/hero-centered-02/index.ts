import type { BlockDefinition } from '@/types'
import { heroCentered02Schema } from './schema'
import { heroCentered02Default } from './data'
import { HeroCentered02Editor } from './Editor'

export const HeroCentered02: BlockDefinition = {
	id: 'hero-centered-02',
	name: 'Hero Centered 02 — Standard with Badge',
	category: 'hero',
	description: 'Hero Centered 02 — Standard with Badge блок',
	icon: 'lucide:layers',
	qualityGate: 'new',
	preview: '/screenshots/hero-centered-02.svg',
	tags: ['hero', 'contract', 'modern', 'responsive', 'cta', 'text', 'inline-edit'],
	schema: heroCentered02Schema,
	getDefaultData: () => heroCentered02Default,
	Editor: HeroCentered02Editor,
}

export default HeroCentered02

