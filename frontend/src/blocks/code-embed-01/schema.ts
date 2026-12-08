import type { BlockSchema } from '@/types'
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'

export const codeEmbed01Schema: BlockSchema = {
  ...makeSectionSkinSchema(),

  mode: {
    type: 'select',
    label: 'Режим кода',
    section: 'content',
    default: 'split',
    options: [
      { label: 'HTML + CSS + JS отдельно', value: 'split' },
      { label: 'Весь код одним куском', value: 'full' },
    ],
    description: 'Для новичков: “Отдельно” — самый понятный режим (HTML/CSS/JS раздельно). “Одним куском” — когда у вас уже есть готовая вставка/шаблон (иногда целая HTML-страница).',
  },

  renderMode: {
    type: 'select',
    label: 'Как вставлять на страницу',
    section: 'security',
    default: 'iframe',
    options: [
      { label: 'В sandbox iframe (безопаснее)', value: 'iframe' },
      { label: 'Inline (внутрь страницы — мощнее, но рискованно)', value: 'inline' },
    ],
    description: 'Рекомендуется: iframe. Inline вставляет код прямо на страницу (может конфликтовать со стилями/скриптами сайта и сломать верстку).',
  },

  sandbox: {
    type: 'boolean',
    label: 'Sandbox для iframe',
    section: 'security',
    default: true,
    showIf: (d) => String(d?.renderMode || 'iframe') === 'iframe',
    description: 'Sandbox ограничивает права кода внутри iframe. Обычно оставляйте включенным. Выключение повышает риск и почти никогда не нужно.',
  },

  runJs: {
    type: 'boolean',
    label: 'Выполнять JS',
    section: 'security',
    default: true,
    description: 'Если выключить — JS не будет выполняться (и в iframe, и inline). Полезно, если вы вставляете только HTML/CSS.',
  },

  html: {
    type: 'textarea',
    label: 'HTML',
    section: 'content',
    default: '',
    rows: 10,
    showIf: (d) => String(d?.mode || 'split') === 'split',
    description: 'HTML-разметка. Подсказка: удобнее редактировать код внутри блока (вкладка “Код”), особенно если включены 2–3 слота.',
    placeholder: '<div>…</div>',
  },
  css: {
    type: 'textarea',
    label: 'CSS',
    section: 'content',
    default: '',
    rows: 10,
    showIf: (d) => String(d?.mode || 'split') === 'split',
    description: 'CSS-стили. Совет: старайтесь писать более “локальные” селекторы (например, оборачивать в контейнер), чтобы не переопределить стили сайта.',
    placeholder: '/* .my-widget { … } */',
  },
  js: {
    type: 'textarea',
    label: 'JS',
    section: 'content',
    default: '',
    rows: 10,
    showIf: (d) => String(d?.mode || 'split') === 'split',
    description: 'JavaScript. Важно: при включенном выполнении JS вы запускаете код на странице (или в iframe) — вставляйте только то, чему доверяете.',
    placeholder: "console.log('hello')",
  },

  externalCssUrls: {
    type: 'textarea',
    label: 'Внешние CSS (URL, по одному в строке)',
    section: 'assets',
    default: '',
    rows: 4,
    description: 'Подключение внешних CSS-файлов. По одному URL на строку. Примеры: https://cdn.example.com/widget.css или /assets/widget.css',
    placeholder: 'https://cdn.example.com/widget.css\n/assets/widget.css',
  },
  externalJsUrls: {
    type: 'textarea',
    label: 'Внешние JS (URL, по одному в строке)',
    section: 'assets',
    default: '',
    rows: 4,
    description: 'Подключение внешних JS-файлов. По одному URL на строку. Важно: это будет выполнено (если “Выполнять JS” включено).',
    placeholder: 'https://cdn.example.com/widget.js',
  },

  fullCode: {
    type: 'textarea',
    label: 'Полный код',
    section: 'content',
    default: '',
    rows: 14,
    showIf: (d) => String(d?.mode || 'split') === 'full',
    description: 'Можно вставить фрагмент HTML или целую HTML-страницу. Важно: в режиме inline <script> из HTML будет переисполнен runtime-ом. Если используете 2–3 слота — редактировать удобнее внутри блока (вкладка “Код”).',
    placeholder: '<div>…</div>\n<style>…</style>\n<script>…</script>',
  },

  widthMode: {
    type: 'select',
    label: 'Ширина',
    section: 'layout',
    default: 'auto',
    options: [
      { label: 'Авто (как у секции)', value: 'auto' },
      { label: 'Ограничить вручную', value: 'custom' },
    ],
    description: 'Обычно оставляют “Авто”. “Ограничить вручную” полезно для виджетов фиксированной ширины.',
  },
  maxWidth: {
    type: 'number',
    label: 'Макс. ширина',
    section: 'layout',
    default: 1140,
    min: 240,
    max: 2400,
    step: 10,
    unit: 'px',
    showIf: (d) => String(d?.widthMode || 'auto') === 'custom',
    description: 'Ширина контейнера блока (не обязательно ширина самого виджета внутри).',
  },
  maxWidthUnit: {
    type: 'select',
    label: 'Ед. измерения',
    section: 'layout',
    default: 'px',
    options: [
      { label: 'px', value: 'px' },
      { label: '%', value: '%' },
      { label: 'vw', value: 'vw' },
    ],
    showIf: (d) => String(d?.widthMode || 'auto') === 'custom',
    description: 'Если не уверены — используйте px.',
  },
  align: {
    type: 'select',
    label: 'Выравнивание',
    section: 'layout',
    default: 'center',
    options: [
      { label: 'Слева', value: 'left' },
      { label: 'По центру', value: 'center' },
      { label: 'Справа', value: 'right' },
    ],
    description: 'Выравнивание контейнера блока по горизонтали.',
  },

  heightPx: {
    type: 'number',
    label: 'Высота iframe (fallback)',
    section: 'layout',
    default: 320,
    min: 80,
    max: 2400,
    step: 10,
    unit: 'px',
    showIf: (d) => String(d?.renderMode || 'iframe') === 'iframe',
    description: 'Используется как fallback (и как min-height), если “Высота iframe (CSS)” пустая.',
  },

  heightCss: {
    type: 'text',
    label: 'Высота iframe (CSS)',
    section: 'layout',
    default: '',
    showIf: (d) => String(d?.renderMode || 'iframe') === 'iframe',
    description: 'Например: 320px, 60vh, 100%. Если пусто — используется “Высота iframe (fallback)”. Важно: 100% работает только если у родителя задана высота. Для “почти на весь экран” обычно удобнее 60vh–90vh.',
  },

  inlineHeightMode: {
    type: 'select',
    label: 'Высота (inline)',
    section: 'layout',
    default: 'auto',
    showIf: (d) => String(d?.renderMode || 'iframe') === 'inline',
    options: [
      { label: 'Авто (по контенту)', value: 'auto' },
      { label: '100% (растянуть по контейнеру)', value: 'full' },
      { label: 'Задать вручную (CSS)', value: 'custom' },
    ],
    description: 'В режиме inline обычно выбирают “Авто (по контенту)”. 100% и проценты работают только если у родителя задана высота.',
  },

  inlineHeightCss: {
    type: 'text',
    label: 'Высота inline (CSS)',
    section: 'layout',
    default: '',
    showIf: (d) => String(d?.renderMode || 'iframe') === 'inline' && String((d as any)?.inlineHeightMode || 'auto') === 'custom',
    description: 'Например: 400px, 60vh, 100%. Если виджет “вылезает” — попробуйте задать 60vh и добавить внутреннюю прокрутку уже в CSS виджета.',
  },

  editorColumns: {
    type: 'select',
    label: 'Слоты кода в блоке',
    section: 'editor',
    default: 1,
    options: [
      { label: '1 слот', value: 1 },
      { label: '2 слота', value: 2 },
      { label: '3 слота', value: 3 },
    ],
    description: 'Если у вас несколько виджетов (карта/отзывы/чат) — включайте 2–3 слота. На странице код будет склеен в порядке 1 → 2 → 3. Совет: избегайте одинаковых глобальных CSS-селекторов в разных слотах.',
  },

  editorSlotsView: {
    type: 'select',
    label: 'Редактор слотов: вид',
    section: 'editor',
    default: 'tabs',
    options: [
      { label: 'Вкладки (по одному слоту)', value: 'tabs' },
      { label: 'Сетка (видно несколько слотов)', value: 'grid' },
    ],
    showIf: (d) => Number(d?.editorColumns || 1) > 1,
    description: '“Вкладки” удобнее на маленьких экранах. “Сетка” — когда хотите видеть несколько виджетов одновременно.',
  },

  editorSlotsGridColumns: {
    type: 'select',
    label: 'Колонки в редакторе слотов',
    section: 'editor',
    default: 2,
    options: [
      { label: '1 колонка', value: 1 },
      { label: '2 колонки', value: 2 },
      { label: '3 колонки', value: 3 },
    ],
    showIf: (d) => Number(d?.editorColumns || 1) > 1 && String(d?.editorSlotsView || 'tabs') === 'grid',
    description: 'Сколько колонок показывать в редакторе (это не влияет на сайт, только на удобство редактирования).',
  },

  showPreviewInEditor: {
    type: 'boolean',
    label: 'Показывать превью в редакторе',
    section: 'editor',
    default: true,
    description: 'Если превью тормозит — выключите. Превью запускает ваш код в iframe и может быть тяжелым.',
  },
}
