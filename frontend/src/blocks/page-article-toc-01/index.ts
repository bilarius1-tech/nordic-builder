import type { BlockDefinition } from '@/types'
import { pageArticleToc01Default } from './data'
import { pageArticleToc01Schema } from './schema'
import { PageArticleToc01Editor } from './Editor'

export const PageArticleToc01: BlockDefinition = {
  id: 'page-article-toc-01',
  name: 'Страница — Статья с оглавлением',
  category: 'page',
  icon: 'fa-file-lines',
  description: 'Страница-статья с обложкой, секциями (H2) и оглавлением с автоподсветкой при скролле.',
  version: '1.0.0',
  tags: ['page', 'article', 'toc', 'content'],
  preview: '/screenshots/page-article-toc-01.jpg',
  schema: pageArticleToc01Schema,
  getDefaultData: () => pageArticleToc01Default,
  Editor: PageArticleToc01Editor,
}

export default PageArticleToc01
