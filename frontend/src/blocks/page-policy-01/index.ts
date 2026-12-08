import type { BlockDefinition } from '@/types'
import { pagePolicy01Default } from './data'
import { pagePolicy01Schema } from './schema'
import { PagePolicy01Editor } from './Editor'

export const PagePolicy01: BlockDefinition = {
  id: 'page-policy-01',
  name: 'Страница — Политика / Условия (2 версии + оглавление)',
  category: 'page',
  icon: 'fa-file-contract',
  description: 'Юридический документ в журнальном стиле: хиро, две версии текста (юридическая/простая) и оглавление с автопрокруткой.',
  version: '1.0.0',
  tags: ['page', 'policy', 'terms', 'legal', 'toc'],
  preview: '/screenshots/page-policy-01.jpg',
  schema: pagePolicy01Schema,
  getDefaultData: () => pagePolicy01Default,
  Editor: PagePolicy01Editor,
}

export default PagePolicy01
