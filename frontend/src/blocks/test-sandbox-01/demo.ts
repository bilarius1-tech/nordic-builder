import type { Block } from '@/types'
import { testSandbox01Default } from './data'

export const TestSandbox01DemoBlock: Block = {
  id: 'test-sandbox-01-demo',
  type: 'test-sandbox-01',
  version: '1.0.0',
  data: testSandbox01Default,
  visible: true,
}
