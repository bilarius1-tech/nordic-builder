import type { BlockDefinition } from '@/types'
import { heroPortfolio01Schema } from './schema'
import { heroPortfolio01Default } from './data'
import { HeroPortfolio01Editor } from './Editor'

export const HeroPortfolio01: BlockDefinition = {
	id: 'hero-portfolio-01',
	name: 'Hero: Портфолио специалиста',
	category: 'hero',
	description: 'Hero: Портфолио специалиста блок',
	icon: 'lucide:layers',
	qualityGate: 'new',
	preview: '/screenshots/hero-portfolio-01.svg',
	tags: ['hero', 'contract', 'modern', 'responsive', 'cta', 'media', 'text', 'inline-edit'],
	schema: heroPortfolio01Schema,
	getDefaultData: () => heroPortfolio01Default,
	Editor: HeroPortfolio01Editor,
}

export default HeroPortfolio01

