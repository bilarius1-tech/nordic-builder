import type { Block } from '@/types'
import { testKitchenSink01Default } from './data'

export const TestKitchenSink01DemoBlock: Block = {
  id: 'test-kitchen-sink-01-demo',
  type: 'test-kitchen-sink-01',
  version: '1.0.0',
  data: testKitchenSink01Default,
  visible: true,
}
