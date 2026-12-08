import type { BlockDefinition } from '@/types'
import { aboutTeamSpread01Schema } from './schema'
import { aboutTeamSpread01Default } from './data'
import { AboutTeamSpread01Editor } from './Editor'

export const AboutTeamSpread01: BlockDefinition = {
	id: 'about-team-spread-01',
	name: 'About Team Spread 01 — Studio Members',
	category: 'about',
	description: 'About Team Spread 01 — Studio Members блок',
	icon: 'lucide:layers',
	qualityGate: 'new',
	preview: '/screenshots/about-team-spread-01.svg',
	tags: ['about', 'contract', 'modern', 'responsive', 'cta', 'repeater', 'media', 'text', 'inline-edit'],
	schema: aboutTeamSpread01Schema,
	getDefaultData: () => aboutTeamSpread01Default,
	Editor: AboutTeamSpread01Editor,
}

export default AboutTeamSpread01

