import type { BlockDefinition } from '@/types'
import { testSandbox01Schema } from './schema'
import { testSandbox01Default } from './data'
import { TestSandbox01Editor } from './Editor'

export const TestSandbox01: BlockDefinition = {
	id: 'test-sandbox-01',
	name: 'Test Sandbox 01',
	category: 'custom',
	description: 'Тестовый блок для проверки генератора',
	icon: 'lucide:flask',
	qualityGate: 'new',
	preview: '/screenshots/test-sandbox-01.jpg',
	tags: ['custom', 'modern', 'responsive', 'cta', 'media', 'text', 'inline-edit'],
	schema: testSandbox01Schema,
	getDefaultData: () => testSandbox01Default,
	Editor: TestSandbox01Editor,
}

export default TestSandbox01

