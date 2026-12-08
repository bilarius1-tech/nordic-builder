import type { BlockDefinition } from '@/types'
import { codeWidgets01Default } from './data'
import { codeWidgets01Schema } from './schema'
import { CodeWidgets01Editor } from './Editor'

export const CodeWidgets01: BlockDefinition = {
  id: 'code-widgets-01',
  name: 'Код — Виджеты (2 колонки + пресеты)',
  category: 'code',
  icon: 'fa-code',
  description: 'Два виджета рядом: карта + отзывы, форма + чат и т.д. На мобиле складывается в одну колонку. На сайте/в экспорте вставка inline (без iframe).',
  version: '1.0.0',
  tags: ['code', 'widgets', 'embed', 'yandex', '2gis', 'marquiz'],
  schema: codeWidgets01Schema,
  getDefaultData: () => codeWidgets01Default,
  Editor: CodeWidgets01Editor,
}
