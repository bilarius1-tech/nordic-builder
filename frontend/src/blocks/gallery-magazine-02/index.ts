import type { BlockDefinition } from '@/types'
import { galleryMagazine02Default } from './data'
import { galleryMagazine02Schema } from './schema'
import { GalleryMagazine02Editor } from './Editor'

export const GalleryMagazine02: BlockDefinition = {
  id: 'gallery-magazine-02',
  name: 'Галерея Magazine 02 — Masonry',
  category: 'gallery',
  icon: 'fa-border-all',
  description: 'Колонки разной высоты (masonry) + подписи и лайтбокс.',
  version: '1.0.0',
  tags: ['gallery', 'masonry', 'photos', 'collage'],
  schema: galleryMagazine02Schema,
  getDefaultData: () => galleryMagazine02Default,
  Editor: GalleryMagazine02Editor,
}
