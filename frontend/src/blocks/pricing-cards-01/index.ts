import type { BlockDefinition } from '@/types'
import { pricingCards01Schema } from './schema'
import { pricingCards01Default } from './data'
import { PricingCards01Editor } from './Editor'

export const PricingCards01: BlockDefinition = {
  id: 'pricing-cards-01',
  name: 'Прайсы — карточки (Classic)',
  category: 'pricing',
  icon: 'fa-tags',
  description: 'Карточки тарифов с переключателем периода (месяц/год) и CTA без корзины.',
  version: '1.0.0',
  tags: ['pricing', 'tariffs', 'plans'],
  schema: pricingCards01Schema,
  getDefaultData: () => pricingCards01Default,
  Editor: PricingCards01Editor,
}

export default PricingCards01
