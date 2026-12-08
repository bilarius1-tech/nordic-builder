# План рефакторинга export-site.mjs

## Проблема
Файл `scripts/export-site.mjs` содержит **6364 строки** кода с:
- Монолитным switch-case для ~55 типов блоков
- Повторяющейся логикой layout/styling
- Ручным добавлением case для каждого нового блока

## Решение: Модульная архитектура ✅ РЕАЛИЗОВАНО

### Структура папки `/scripts/export/`

```
scripts/export/
├── index.mjs           # Главный вход, реэкспорт ✅
├── registry.mjs        # Реестр экспортёров (singleton) ✅
├── utils.mjs           # Общие утилиты ✅
├── MIGRATION_PLAN.md   # Этот файл
└── blocks/
    ├── hero.mjs        # hero-magazine-01..09 ✅ (9 блоков)
    ├── advantages.mjs  # advantages-magazine-01..06 ✅ (6 блоков)
    ├── steps.mjs       # steps-magazine-01..06 ✅ (6 блоков)
    ├── faq.mjs         # faq-magazine-01..06 ✅ (6 блоков)
    ├── text.mjs        # text-magazine, text-rich, text-accent ✅ (12 блоков)
    ├── gallery.mjs     # gallery-magazine-01..04 ✅ (4 блока)
    ├── products.mjs    # product-card, products-catalog ✅ (6 блоков)
    ├── pricing.mjs     # pricing-cards, pricing-table, calculator ✅ (7 блоков)
    └── misc.mjs        # heading-magazine ✅ (1 блок, 10 вариантов)
```

## 📊 Прогресс миграции: 57 блоков в реестре

```
✅ Hero       →  9 блоков (hero-magazine-01..09)
✅ Advantages →  6 блоков (advantages-magazine-01..06)
✅ Steps      →  6 блоков (steps-magazine-01..06)  
✅ FAQ        →  6 блоков (faq-magazine-01..06) — с аккордеонами
✅ Text       → 12 блоков (magazine, rich, accent)
✅ Gallery    →  4 блока (gallery-magazine-01..04) — с lightbox
✅ Products   →  6 блоков (product-card-01..05, products-catalog-01) — с фильтрами
✅ Pricing    →  7 блоков (cards, table, simple-table, calculator) — с переключателем периодов
✅ Misc       →  1 блок (heading-magazine) — 10 вариантов
━━━━━━━━━━━━━━━━━━━━━━━━
   ИТОГО:      57 блоков
```

---

## 🏗️ Фундамент для разработки новых блоков

### Базовые утилиты (utils.mjs)

```javascript
import { 
  escapeHtml,           // XSS-безопасный вывод текста
  styleObjToString,     // { color: '#fff' } → "color:#fff"
  normalizeLink,        // Обработка ссылок (href, target, rel)
  validateHeadingTag,   // Проверка h1-h6
  hexIsDark,            // Определение тёмный/светлый цвет
  computeTextBlockSkin, // Автоматический tone на основе фона
  ensureRichTextHtml,   // Конвертация plain text → HTML параграфы
  sanitizeRichTextHtml, // XSS санитизация rich text
} from '../utils.mjs'
```

### Layout утилиты (hero.mjs)

```javascript
import { getLayoutValues, iconHtml } from './hero.mjs'

// getLayoutValues(layout) возвращает:
// { contentWidth, paddingTop, paddingRight, paddingBottom, paddingLeft, minHeight }
```

### Регистрация блока

```javascript
import { registerExporter } from '../registry.mjs'

registerExporter('my-block-01', (block) => {
  const d = block.data || {}
  const layout = block.layout || {}
  const { contentWidth, paddingTop, paddingBottom } = getLayoutValues(layout)
  const skin = computeTextBlockSkin(d)
  
  return `
<section style="padding:${paddingTop}px 20px ${paddingBottom}px;background:${skin.background}">
  <div class="mx-auto" style="max-width:${contentWidth}">
    <h2 class="${skin.toneTitleClass}">${escapeHtml(d.title)}</h2>
  </div>
</section>`
})
```

---

## 🎨 Система скинов (skin)

`computeTextBlockSkin(d)` возвращает объект со стилями на основе настроек блока:

```javascript
{
  background: '#FFFFFF',           // Цвет фона секции
  tone: 'dark',                    // 'dark' или 'light'
  
  // CSS классы для текста
  toneTitleClass: 'text-night',    // Заголовки
  toneMutedClass: 'text-slate',    // Приглушённый текст
  
  // Inline стили (если useCustomTextColors)
  titleStyle: { color: '#0B1220' },
  mutedStyle: { color: '#64748B' },
  titleStyleStr: ';color:#0B1220',  // Для конкатенации в style=""
  mutedStyleStr: ';color:#64748B',
  mutedStyleAttr: ' style="color:#64748B"',
}
```

---

## 🔌 Интерактивные элементы

### 1. FAQ Аккордеоны (CSS-only)

Используют `<input type="radio">` + CSS для переключения без JS:

```html
<input type="radio" name="faq-group-xxx" id="faq-item-0" class="peer sr-only" checked>
<label for="faq-item-0" class="cursor-pointer ...">Вопрос</label>
<div class="hidden peer-checked:block">Ответ</div>
```

### 2. Lightbox для галерей ✅

Data-атрибуты для JS обработчика в runtime:

```html
<button 
  data-nb-lightbox-tile="1"
  data-nb-lightbox-group="gallery-xxx"
  data-nb-lightbox-index="0"
  data-nb-lightbox-src="/photo.jpg"
  data-nb-lightbox-caption="Название"
  data-nb-lightbox-subcaption="Описание"
>
  <img src="/photo.jpg" alt="...">
</button>
```

**Важно:** JS обработчик находится в `siteRuntimeJs()` в `siteZipExport.ts`

### 3. Фильтры каталога товаров ✅ (products.mjs)

Каталог `products-catalog-01` имеет встроенный inline `<script type="module">` для:

**Data-атрибуты секции:**
```html
<section data-nb-catalog="1" 
         data-mode="format|badge" 
         data-nb-catalog-id="catalog-xxx"
         data-nb-catalog-pagination="1"
         data-nb-catalog-page-size="9"
         data-nb-catalog-initial="6">
```

**Chip-фильтры (по формату/бейджу):**
```html
<button data-chip="1" 
        data-value="__all__|book|course|..."
        data-cls-on="... active classes ..."
        data-cls-off="... inactive classes ..."
        aria-pressed="true|false">
  Label
</button>
```

**Панель управления:**
```html
<input data-nb-catalog-search="1" placeholder="Поиск...">
<input data-nb-catalog-price-min="1" type="number">
<input data-nb-catalog-price-max="1" type="number">
<button data-nb-catalog-badge="1" data-value="new|popular|sale">Новинки</button>
<select data-nb-catalog-sort="1" data-nb-catalog-sort-default="none">
  <option value="priceAsc">Сначала дешёвые</option>
  ...
</select>
<button data-nb-catalog-reset="1">Сбросить</button>
```

**Карточки товаров (data-attributes для фильтрации):**
```html
<article data-product-card="1" 
         data-format="book" 
         data-badge="new|sale|popular|none"
         data-title="..." 
         data-subtitle="..."
         data-price="1990" 
         data-price-text="1 990 ₽"
         data-old-price="2490"
         data-old-price-text="2 490 ₽">
```

**Пагинация:**
```html
<button data-nb-catalog-more="1">Показать ещё</button>
<span data-nb-catalog-count-value="1">12</span>
<span data-nb-catalog-shown-value="1">6</span>
```

**URL состояние:** Фильтры сохраняются в URL через `nbc_<catalogId>_<param>`:
- `nbc_catalog_chip=book`
- `nbc_catalog_q=search`
- `nbc_catalog_min=1000`
- `nbc_catalog_sort=priceAsc`

### 4. Aria-controls аккордеоны

Для pricing table и других:

```html
<button aria-controls="panel-1" aria-expanded="false">Toggle</button>
<div id="panel-1" class="hidden">Content</div>
```

JS в `site.js` обрабатывает клики и переключает `hidden` класс.

---

## 📁 Runtime файлы

| Файл | Назначение |
|------|------------|
| `scripts/export-runtime/site.js` | Статический runtime (FAQ, pricing, lightbox) |
| `frontend/src/utils/siteZipExport.ts` | Frontend экспорт с `siteRuntimeJs()` |

**⚠️ Изменения нужно делать в обоих местах** если они должны работать и через CLI и через UI экспорт.

### Исправленные баги

1. **CORS при file://** — удалены `<link rel="modulepreload">` 
2. **Tailwind селекторы** — экранирование `\\\\:` в template literals для `.md:hidden`

---
│                            # - FAQ аккордионы (aria-controls)
│                            # - Pricing table mobile
└── export-site.mjs          # Inline module scripts
                             # - buildProductsCatalogFiltersModuleScript()
                             # - Фильтры, сортировка, пагинация

frontend/src/utils/
└── siteZipExport.ts         # Frontend экспорт
                             # - initLightbox() — галереи
                             # - initReveal() — анимации появления
```

### Как добавить интерактивность в новый блок

1. **Простой JS** (FAQ, toggle) → `scripts/export-runtime/site.js`
2. **Сложный JS** (фильтры) → Inline `<script type="module">` в рендере блока
3. **Lightbox** → Добавить data-атрибуты `data-nb-lightbox-*`

---

## Система импорта проекта (TODO)

### Текущее состояние
- ❌ Полноценного импорта проекта пока нет
- ✅ Есть `import-block-previews-zip.mjs` для превью блоков

### Планируемые возможности
1. Импорт .nordic файлов (JSON внутри ZIP)
2. Импорт из экспортированного HTML (парсинг)
3. Импорт отдельных страниц/блоков

---

## Прогресс миграции

### Фаза 1: Инфраструктура ✅
- [x] Создать `/scripts/export/` структуру
- [x] utils.mjs — общие утилиты
- [x] registry.mjs — реестр экспортёров
- [x] index.mjs — точка входа

### Фаза 2: Hero категория ✅ 
- [x] Перенести hero-magazine-01..09 (9 блоков)
- [x] Интегрировать в export-site.mjs
- [x] Удалить legacy case из switch
- [x] Протестировать экспорт

### Фаза 3: Advantages категория ✅
- [x] Перенести advantages-magazine-01..06 (6 блоков)
- [x] Интегрировать в export-site.mjs
- [x] Удалить legacy case из switch
- [x] Протестировать рендеринг

### Фаза 4: Остальные категории (TODO)
- [ ] advantages-magazine-01..06 (6 блоков)
- [ ] text-magazine, text-rich, text-accent (12+ блоков)
- [ ] steps-magazine-01..06 (6 блоков)
- [ ] faq-magazine-01..06 (6 блоков) — с аккордионами!
- [ ] products (2 блока) — с фильтрами!
- [ ] gallery блоки — с lightbox!
- [ ] pricing блоки — с аккордионами!
- [ ] misc (heading, footer и др.)

### Фаза 4: Финализация
- [ ] Вынести runtime scripts в отдельные модули
- [ ] Уменьшить export-site.mjs до ~1500 строк
- [ ] Документация API

```bash
node -e "import('./scripts/export/index.mjs').then(m => m.printRegistryInfo())"
```

## Временное решение (без полного рефакторинга)

Если нет времени на полную миграцию, можно сделать **обёртку**:

```javascript
// В конце export-site.mjs добавить:
import { registerMultiple } from './export/index.mjs'

registerMultiple({
  'hero-magazine-01': renderHero01,
  'hero-magazine-02': renderHero02,
  // ...все существующие функции
})

// Заменить switch на:
function renderBlock(block) {
  if (block?.visible === false) return ''
  return registry.render(block)
}
```

Это даёт преимущества реестра без переписывания всех функций.
