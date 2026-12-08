import type { BlockDefinition } from '@/types'
import { textAccent01Default } from './data'
import { textAccent01Schema } from './schema'
import { TextAccent01Editor } from './Editor'

export const TextAccent01: BlockDefinition = {
  id: 'text-accent-01',
  name: 'Акцентный текст — Нестандартная сетка',
  category: 'text',
  icon: 'fa-highlighter',
  description: 'Большой тезис + карточки ключевых мыслей. Нестандартный сплит 7/5, мягкий scroll-reveal без JS и настройка размера крупного текста на mobile.',
  version: '1.0.0',
  tags: ['text', 'accent', 'thesis', 'magazine', 'scroll'],
  schema: textAccent01Schema,
  getDefaultData: () => textAccent01Default,
  Editor: TextAccent01Editor,
}
