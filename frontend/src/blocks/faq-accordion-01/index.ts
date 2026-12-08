import type { BlockDefinition } from '@/types'
import { faqAccordion01Schema } from './schema'
import { faqAccordion01Default } from './data'
import { FaqAccordion01Editor } from './Editor'

export const FaqAccordion01: BlockDefinition = {
	id: 'faq-accordion-01',
	name: 'FAQ: Аккордеон',
	category: 'faq',
	description: 'FAQ: Аккордеон блок',
	icon: 'lucide:circle-help',
	qualityGate: 'new',
	preview: '/screenshots/faq-accordion-01.jpg',
	tags: ['faq', 'contract', 'modern', 'responsive', 'cta', 'repeater', 'text', 'inline-edit'],
	schema: faqAccordion01Schema,
	getDefaultData: () => faqAccordion01Default,
	Editor: FaqAccordion01Editor,
}

export default FaqAccordion01

