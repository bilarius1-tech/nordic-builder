import type { BlockDefinition } from '@/types'
import { codeCodepen01Default } from './data'
import { codeCodepen01Schema } from './schema'
import { CodeCodepen01Editor } from './Editor'

export const CodeCodepen01: BlockDefinition = {
  id: 'code-codepen-01',
  name: 'Код — CodePen',
  category: 'code',
  icon: 'fa-code',
  description: 'Встраивание CodePen по ссылке на pen (автоматически преобразуется в embed).',
  version: '1.0.0',
  tags: ['code', 'codepen', 'embed'],
  schema: codeCodepen01Schema,
  getDefaultData: () => codeCodepen01Default,
  Editor: CodeCodepen01Editor,
}
