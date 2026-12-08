import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'

export const codeInline01Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  fullCode: {
    type: 'textarea',
    label: 'Код (HTML/вставка виджета)',
    section: 'content',
    default: '',
    rows: 14,
    placeholder: '<div>…</div>\n<script src="…"></script>\n<script>…</script>',
    description:
      'Код будет встроен в страницу БЕЗ iframe (inline). Важно: вставляйте только то, чему доверяете. ' +
      'В редакторе код не выполняется напрямую — превью показывается в iframe для безопасности.',
  },

  runJs: {
    type: 'boolean',
    label: 'Выполнять JS',
    section: 'security',
    default: true,
    description: 'Если выключить — <script> и JS не будут выполняться (и в превью, и на опубликованной/экспортированной странице).',
  },

  showPreviewInEditor: {
    type: 'boolean',
    label: 'Показывать превью в редакторе',
    section: 'editor',
    default: true,
    description: 'Превью может быть тяжелым (виджеты/карты). Если тормозит — выключите.',
  },
}
