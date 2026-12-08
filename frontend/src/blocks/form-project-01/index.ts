import type { BlockDefinition } from '@/types'
import { formProject01Default } from './data'
import { formProject01Schema } from './schema'
import { FormProject01Editor } from './Editor'

export const FormProject01: BlockDefinition = {
  id: 'form-project-01',
  name: 'Форма (из проекта) — 01',
  category: 'form',
  icon: 'fa-clipboard-list',
  preview: '/screenshots/form-project-01.jpg',
  description: 'Блок формы на странице. Поля берутся из «Формы» проекта, заявки уходят в Telegram по formKey.',
  version: '1.0.0',
  tags: ['form', 'telegram', 'leads'],
  schema: formProject01Schema,
  getDefaultData: () => ({ ...formProject01Default }),
  Editor: FormProject01Editor,
}
