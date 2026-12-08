import type { BlockDefinition } from '@/types'
import { productsCatalog07Schema } from './schema'
import { productsCatalog07Default } from './data'
import { ProductsCatalog07Editor } from './Editor'

export const ProductsCatalog07: BlockDefinition = {
  id: 'products-catalog-07',
  name: 'Товары — Каталог (07) — Фото сверху + контент',
  category: 'shop',
  icon: 'fa-id-card',
  description: 'Карточки с обложкой сверху (с затемнением и иконкой) и чистым контентом снизу; CTA — маленькие кнопки.',
  version: '1.0.0',
  tags: ['products', 'catalog', 'cards', 'cover', 'overlay', 'icons'],
  schema: productsCatalog07Schema,
  getDefaultData: () => productsCatalog07Default,
  Editor: ProductsCatalog07Editor as any,
}

export default ProductsCatalog07
