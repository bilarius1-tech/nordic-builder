import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { footerMagazine01Schema } from '@/blocks/footer-magazine-01/schema'

export const footerMagazine03Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  ...footerMagazine01Schema,
  showImage: { type: 'boolean', label: 'Показывать картинку', default: true, section: 'content' },
  imageSrc: { type: 'image', label: 'Картинка', recommendedSize: '1200x800', aspectRatio: 3 / 2, default: '/1.jpg', section: 'content' },
  imageSrcAlt: { type: 'text', label: 'Alt-текст картинки', default: 'Превью продукта', section: 'content' },
  imageAlt: { type: 'text', label: 'Alt-текст картинки', default: 'Превью продукта', section: 'content' },

  showCta: { type: 'boolean', label: 'Показывать CTA', default: true, section: 'content' },
  ctaText: { type: 'text', label: 'Текст CTA', default: 'Запросить демо', section: 'content' },
  ctaLink: { type: 'link', label: 'Ссылка CTA', default: { kind: 'scroll', href: '#contacts', target: '_self' }, section: 'content' },
}
