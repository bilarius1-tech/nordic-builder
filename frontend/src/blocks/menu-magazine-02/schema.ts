import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { menuMagazineSchema } from '@/blocks/_shared/menu/menuMagazineSchema'

const {
  showSocials: _showSocials,
  socials: _socials,
  showPhone: _showPhone,
  phoneText: _phoneText,
  phoneLink: _phoneLink,
  showCta: _showCta,
  ctaText: _ctaText,
  ctaLink: _ctaLink,
  ...rest
} = menuMagazineSchema

// Минималистичный вариант: убираем настройки соцсетей/телефона/CTA из панели.
export const menuMagazine02Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  ...rest,

  showMenuSeparators: {
    type: 'boolean',
    label: 'Разделители между пунктами',
    default: true,
    section: 'other',
  },
  menuSeparatorStyle: {
    type: 'select',
    label: 'Стиль разделителя',
    default: 'dot',
    section: 'other',
    options: [
      { label: 'Точки', value: 'dot' },
      { label: 'Линии', value: 'line' },
    ],
    showIf: (data: any) => data?.showMenuSeparators !== false,
  },
}
