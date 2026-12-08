import type { BlockDefinition } from '@/types'
import { codeEmbed01Default } from './data'
import { codeEmbed01Schema } from './schema'
import { CodeEmbed01Editor } from './Editor'

export const CodeEmbed01: BlockDefinition = {
  id: 'code-embed-01',
  name: 'Код — Вставка HTML/CSS/JS',
  category: 'code',
  icon: 'fa-code',
  description: 'Вставка произвольного кода (HTML/CSS/JS) с режимами split/full и безопасным рендером через runtime для экспорта.',
  version: '1.0.0',
  tags: ['code', 'embed', 'html', 'css', 'js'],
  schema: codeEmbed01Schema,
  getDefaultData: () => codeEmbed01Default,
  Editor: CodeEmbed01Editor,
}
