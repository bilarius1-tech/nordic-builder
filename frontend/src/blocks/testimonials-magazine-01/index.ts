import type { BlockDefinition } from '@/types'
import { testimonialsMagazine01Default } from './data'
import { testimonialsMagazine01Schema } from './schema'
import { TestimonialsMagazine01Editor } from './Editor'

export const TestimonialsMagazine01: BlockDefinition = {
  id: 'testimonials-magazine-01',
  name: 'Отзывы Magazine 01 — карточки с рейтингом',
  category: 'testimonials',
  icon: 'fa-quote-left',
  description: 'Сетка карточек: аватар, рейтинг, текст, бейджи и CTA.',
  version: '1.0.0',
  tags: ['testimonials', 'ratings', 'cards', 'avatars'],
  schema: testimonialsMagazine01Schema,
  getDefaultData: () => testimonialsMagazine01Default,
  Editor: TestimonialsMagazine01Editor,
}

export default TestimonialsMagazine01
