import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'
import { makeCardSurfaceSchema, makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const formProject01Schema: BlockSchema = {
  ...makeSectionSkinSchema({ backgroundSection: 'background', contentSection: 'content', includeTextColorOverrides: true }),

  ...makeCardSurfaceSchema({ section: 'background', defaultBackgroundColor: 'var(--color-surface)' }),

  ...makeTypographyDesktopMobileSchema({
    section: 'other',
    titleLabel: 'Заголовок',
    subtitleLabel: 'Подзаголовок',
    includeSubtitle: true,
    titleDesktopDefault: 30,
    titleMobileDefault: 24,
    subtitleDesktopDefault: 18,
    subtitleMobileDefault: 16,
  }),

  // Для прозрачного фона тон критичен, поэтому показываем его всегда.
  // (В базовом makeSectionSkinSchema тон показывается только при autoTone=false или для градиента.)
  tone: {
    type: 'select',
    label: 'Тон (для прозрачного фона / если авто-контраст выключен)',
    default: 'dark',
    section: 'background',
    order: 50,
    options: [
      { label: 'Тёмный текст', value: 'dark' },
      { label: 'Светлый текст', value: 'light' },
    ],
    showIf: (d) => (d as any)?.autoTone === false
      || String((d as any)?.backgroundPreset || '') === 'gradient'
      || String((d as any)?.backgroundPreset || '') === 'transparent',
  },

  formId: {
    type: 'projectForm',
    label: 'Форма (из проекта)',
    section: 'content',
    order: 10,
    description: 'Выберите форму из списка «Формы». formKey берётся из выбранной формы.',
  },

  submitUrl: {
    type: 'text',
    label: 'URL обработчика (приём заявок)',
    section: 'other',
    order: 10,
    placeholder: 'https://nordic-builder.ru/__auth_api.php?action=formSubmit',
    description: 'Куда отправлять заявки. Не кладите сюда токены/секреты.',
  },

  title: { type: 'text', label: 'Заголовок', section: 'content', order: 20 },
  text: { type: 'textarea', label: 'Текст', section: 'content', order: 30, rows: 3 },
  buttonLabel: { type: 'text', label: 'Кнопка: текст', section: 'content', order: 40 },

  showSuccess: { type: 'boolean', label: 'Показывать экран успеха', section: 'other', order: 20 },
  successTitle: { type: 'text', label: 'После отправки: заголовок', section: 'other', order: 30 },
  successText: { type: 'textarea', label: 'После отправки: текст', section: 'other', order: 40, rows: 3 },

  maxWidth: {
    type: 'select',
    label: 'Ширина формы',
    section: 'other',
    order: 50,
    options: [
      { label: '560px (узкая)', value: '560' },
      { label: '720px (средняя)', value: '720' },
      { label: '860px (широкая)', value: '860' },
    ],
  },
  accentColor: { type: 'color', label: 'Акцент (кнопка)', section: 'content', order: 50, default: 'var(--color-primary)' },
}
