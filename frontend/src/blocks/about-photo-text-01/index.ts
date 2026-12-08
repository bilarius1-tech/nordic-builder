import type { BlockDefinition } from '@/types'
import { aboutPhotoText01Default } from './data'
import { aboutPhotoText01Schema } from './schema'
import { AboutPhotoText01Editor } from './Editor'

export const AboutPhotoText01: BlockDefinition = {
  id: 'about-photo-text-01',
  name: 'О компании 02 — Фото + текст',
  category: 'about',
  icon: 'fa-images',
  description: 'Современная секция “О компании”: фото + текст, с зигзагом (чередование слева/справа), буллетами и CTA.',
  version: '1.0.0',
  tags: ['about', 'image', 'text', 'zigzag', 'magazine', 'modern'],
  schema: aboutPhotoText01Schema,
  getDefaultData: () => aboutPhotoText01Default,
  Editor: AboutPhotoText01Editor as any,
}

export default AboutPhotoText01
