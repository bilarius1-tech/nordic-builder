import type { BlockDefinition } from '@/types'
import { pricingTable01Schema } from './schema'
import { pricingTable01Default } from './data'
import { PricingTable01Editor } from './Editor'

export const PricingTable01: BlockDefinition = {
  id: 'pricing-table-01',
  name: 'Прайсы — таблица (Classic)',
  category: 'pricing',
  icon: 'fa-table',
  description: 'Сравнительная таблица тарифов (desktop) + мобильный аккордеон по тарифам.',
  version: '1.0.0',
  tags: ['pricing', 'table', 'compare'],
  schema: pricingTable01Schema,
  getDefaultData: () => pricingTable01Default,
  Editor: PricingTable01Editor,
}

export default PricingTable01
