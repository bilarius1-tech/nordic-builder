import type { BlockDefinition } from '@/types'
import { galleryMagazine04Default } from './data'
import { galleryMagazine04Schema } from './schema'
import { GalleryMagazine04Editor } from './Editor'

export const GalleryMagazine04: BlockDefinition = {
  id: 'gallery-magazine-04',
  name: 'Галерея Magazine 04 — Фича + миниатюры',
  category: 'gallery',
  icon: 'fa-image',
  description: 'Крупное фиче-фото + сетка миниатюр, подписи и лайтбокс.',
  version: '1.0.0',
  tags: ['gallery', 'featured', 'thumbnails', 'photos'],
  schema: galleryMagazine04Schema,
  getDefaultData: () => galleryMagazine04Default,
  Editor: GalleryMagazine04Editor,
}
