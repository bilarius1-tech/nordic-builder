import type { BlockDefinition } from '@/types'
import { codeInline01Default } from './data'
import { codeInline01Schema } from './schema'
import { CodeInline01Editor } from './Editor'

export const CodeInline01: BlockDefinition = {
  id: 'code-inline-01',
  name: 'Код — Inline вставка (без iframe)',
  category: 'code',
  icon: 'fa-code',
  description: 'Простая вставка произвольного кода прямо в страницу (без iframe). Высота блока — по содержимому. В редакторе превью показывается в iframe для безопасности.',
  version: '1.0.0',
  tags: ['code', 'embed', 'inline', 'html', 'widget'],
  schema: codeInline01Schema,
  getDefaultData: () => codeInline01Default,
  Editor: CodeInline01Editor,
}
