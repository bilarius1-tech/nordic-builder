import type { BlockDefinition } from '@/types'
import { estimateCalculator01Default } from './data'
import { estimateCalculator01Schema } from './schema'
import { EstimateCalculator01Editor } from './Editor'

export const EstimateCalculator01: BlockDefinition = {
  id: 'estimate-calculator-01',
  name: 'Калькулятор сметы 01',
  category: 'form',
  icon: 'fa-receipt',
  description: 'Калькулятор сметы: позиции (кол-во × цена) → итог. Работает и в экспорте.',
  version: '1.0.0',
  tags: ['calculator', 'pricing', 'estimate'],
  schema: estimateCalculator01Schema,
  getDefaultData: () => estimateCalculator01Default,
  Editor: EstimateCalculator01Editor,
}
