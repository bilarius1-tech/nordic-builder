import type { BlockDefinition } from '@/types'
import { testKitchenSink01Schema } from './schema'
import { testKitchenSink01Default } from './data'
import { TestKitchenSink01Editor } from './Editor'

export const TestKitchenSink01: BlockDefinition = {
	id: 'test-kitchen-sink-01',
	name: 'Test: Kitchen Sink',
	category: 'hero',
	description: 'Test: Kitchen Sink блок',
	icon: 'lucide:layers',
	qualityGate: 'new',
	preview: '/screenshots/test-kitchen-sink-01.svg',
	tags: ['hero', 'contract', 'modern', 'responsive', 'cta', 'media', 'text', 'inline-edit'],
	schema: testKitchenSink01Schema,
	getDefaultData: () => testKitchenSink01Default,
	Editor: TestKitchenSink01Editor,
}

export default TestKitchenSink01

