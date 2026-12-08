import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const aboutPhotoText01Schema: BlockSchema = {
  ...makeSectionSkinSchema({ backgroundSection: 'background', contentSection: 'content', includeTextColorOverrides: true }),

  ...makeTypographyDesktopMobileSchema({ section: 'content' }),

  accentColor: {
    type: 'select',
    label: 'Акцент (токен)',
    default: 'var(--color-primary)',
    section: 'content',
    options: [
      { label: 'primary', value: 'var(--color-primary)' },
      { label: 'secondary', value: 'var(--color-secondary)' },
      { label: 'accent', value: 'var(--color-accent)' },
      { label: 'text', value: 'var(--color-text)' },
    ],
    description: 'Используйте токены дизайн-системы. В старых проектах может быть своё значение — оно сохранится.',
  },

  kicker: { type: 'text', label: 'Кикер', default: 'О компании', section: 'content' },
  title: { type: 'text', label: 'Заголовок', default: 'Как мы работаем', section: 'content' },
  subtitle: {
    type: 'textarea',
    label: 'Подзаголовок',
    default: 'Собираем проекты как продукт: структура, визуальная система и аккуратная подача — без лишнего шума.',
    rows: 3,
    section: 'content',
  },

  layoutMode: {
    type: 'select',
    label: 'Расположение фото/текста',
    default: 'zigzag',
    section: 'other',
    options: [
      { label: 'Зигзаг (чередовать)', value: 'zigzag' },
      { label: 'Фото слева', value: 'image-left' },
      { label: 'Фото справа', value: 'image-right' },
    ],
  },

  imageAspect: {
    type: 'select',
    label: 'Фото: пропорции',
    default: '4/3',
    section: 'other',
    options: [
      { label: '4:3', value: '4/3' },
      { label: '1:1', value: '1/1' },
      { label: '16:9', value: '16/9' },
      { label: '3:4', value: '3/4' },
    ],
  },

  sections: {
    type: 'repeater',
    label: 'Секции',
    section: 'content',
    fields: {
      eyebrow: { type: 'text', label: 'Надзаголовок', default: 'Раздел' },
      title: { type: 'text', label: 'Заголовок', default: 'Заголовок' },
      text: { type: 'textarea', label: 'Текст', default: 'Короткий абзац о компании.', rows: 4 },
      image: { type: 'image', label: 'Фото', default: '/10.jpg', recommendedSize: '1600x1200', aspectRatio: 4 / 3 },
      imageAlt: {
        type: 'text',
        label: 'ALT текст',
        default: '',
        description: 'Для доступности. Если фото декоративное — оставьте пустым.',
      },
      bullets: {
        type: 'repeater',
        label: 'Пункты (опционально)',
        fields: {
          text: { type: 'text', label: 'Текст', default: 'Пункт' },
        },
      },
      ctaLabel: { type: 'text', label: 'CTA: текст (опционально)', default: '' },
      ctaLink: { type: 'link', label: 'CTA: ссылка (опционально)' },
    },
  },
}
