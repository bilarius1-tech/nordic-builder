import type { BlockDefinition } from '@/types'
import { pricingCalculator01Schema } from './schema'
import { pricingCalculator01Default } from './data'
import { PricingCalculator01Editor } from './Editor'

export const PricingCalculator01: BlockDefinition = {
  id: 'pricing-calculator-01',
  name: 'Прайсы: калькулятор 01',
  category: 'pricing',
  description: 'Прайс-лист с интерактивным расчетом (чекбоксы + количества) и итогом.',
  icon: 'fa-calculator',
  tags: ['pricing', 'calculator', 'estimate'],
  schema: pricingCalculator01Schema,
  getDefaultData: () => pricingCalculator01Default,
  Editor: PricingCalculator01Editor,
}

export default PricingCalculator01
