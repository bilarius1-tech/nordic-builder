# Nordic Builder: Архитектура экспорта и импорта

> **Дата обновления:** 11 февраля 2026  
> **Версия:** 2.2

Этот документ описывает полную механику экспорта сайтов, импорта проектов, а также архитектуру создания новых блоков и категорий.

---

## Содержание

1. [Обзор системы экспорта](#1-обзор-системы-экспорта)
2. [Браузерный экспорт (siteZipExport)](#2-браузерный-экспорт-sitezipexport)
3. [CLI экспорт (export-site.mjs)](#3-cli-экспорт-export-sitemjs)
4. [Механика импорта проектов](#4-механика-импорта-проектов)
5. [Критическая проблема: анимации при экспорте](#5-критическая-проблема-анимации-при-экспорте)
6. [Архитектура категорий блоков](#6-архитектура-категорий-блоков)
7. [Создание новых блоков](#7-создание-новых-блоков)
8. [Глобальная система дизайна (Global Design)](#8-глобальная-система-дизайна-global-design)
9. [Чеклист для разработчика](#9-чеклист-для-разработчика)

---

## 1. Обзор системы экспорта

Nordic Builder поддерживает два способа экспорта сайтов:

| Способ | Файл | Когда использовать |
|--------|------|-------------------|
| **Браузерный** | `frontend/src/utils/siteZipExport.ts` | Кнопка "Экспорт" в редакторе |
| **CLI** | `scripts/export-site.mjs` | Серверный экспорт, автоматизация |

Оба способа генерируют **статический HTML** с CSS/JS assets, который можно открыть локально (`file://`) или разместить на любом хостинге.

### Важно для продукта

Для пользователей и для продукта **основной (эталонный) способ — браузерный экспорт через кнопку «Экспорт» в редакторе**.

CLI‑экспорт — это технический инструмент для разработчика (автоматизация, тесты, CI, массовые экспорты) и **не требуется пользователям**.

---

## 2. Браузерный экспорт (siteZipExport)

### Расположение
```
frontend/src/utils/siteZipExport.ts
```

### Ключевые функции

#### `exportSiteZipFromBrowser({ project, siteUrl, renderPageHtml, options })`
Главная функция браузерного экспорта. Возвращает `Blob` с ZIP-архивом.

```typescript
const blob = await exportSiteZipFromBrowser({
  project,
  siteUrl: 'https://example.com',
  options: {
    includeUnpublishedPages: false,
    includeAnalytics: true,
  },
  renderPageHtml: async (pageId) => {
    // Обычно прокидывается из ExportSiteWizard через renderPageBodyHtml()
    return '<div>...</div>'
  },
  onProgress: (progress) => console.log(progress.step, progress.percent),
})
```

### Этапы экспорта

1. **prepare** — Подготовка, сбор используемых asset IDs
2. **preload-assets** — Загрузка шрифтов (Google Fonts или офлайн)
3. **read-template** — Чтение dist/index.html как шаблона
4. **copy-dist-assets** — Копирование CSS/JS из /assets/
5. **copy-public-assets** — Копирование публичных файлов (favicon, изображения)
6. **copy-project-assets** — Экспорт медиа из IndexedDB (`assets/nb/`)
7. **render-pages** — Рендер HTML каждой страницы
8. **write-seo-files** — Создание sitemap.xml, robots.txt, **nordic-template.json**
9. **zip** — Сборка финального архива

### Структура экспортированного ZIP

```
my-site.zip/
├── index.html              # Главная страница
├── 404.html                # Универсальная страница «не найдено» (для хостинга)
├── README.html             # Инструкция по размещению (удобно открыть в браузере)
├── README.md               # То же самое, но в Markdown
├── about/
│   └── index.html          # Подстраница /about
├── assets/
│   ├── index-xxx.css       # Стили
│   ├── vendor-react-xxx.js # React runtime (для SPA)
│   └── nb/                 # Медиа проекта из IndexedDB
│       ├── abc123.jpg
│       └── def456.png
├── fonts/                  # Офлайн шрифты (если включены)
│   ├── fonts.css
│   └── inter-400.woff2
├── site.js                 # Легковесный runtime (lightbox, reveal)
├── nordic-template.json    # Файл проекта для обратного импорта
├── sitemap.xml
└── robots.txt
```

### Универсальная 404 (SPA + static hosting)

Проблема: на статическом хостинге «красивые» URL и прямые переходы на несуществующие страницы часто приводят к «пустому» 404 от сервера.

Решение сделано в двух слоях:

1) **В SPA (публичный сайт)** есть catch‑all роут `*`, который показывает дружелюбную страницу «404».
2) **В ZIP‑экспорте** создаётся файл `404.html`, который можно подключить настройкой веб‑сервера.

Примеры:

- **Nginx**: `error_page 404 /404.html;`
- **Apache**: `ErrorDocument 404 /404.html`

Важно: на некоторых платформах (например, GitHub Pages) настройка 404 задаётся правилами платформы.

### Оптимизация скорости загрузки (критический путь)

Цель: уменьшить влияние аналитики и сторонних вставок на **критическую цепочку запросов** (critical request chain) в Lighthouse/PSI.

#### Ленивая аналитика (YA + GA)

Если включена аналитика, счётчики подключаются **отложенно**:

- после `window.load`
- затем в `requestIdleCallback` (fallback: `setTimeout`)
- с защитой от повторной инициализации

Это снижает шанс, что запросы аналитики попадут в критический путь.

#### Пользовательские вставки кода (custom head/body)

В настройках проекта поддерживается флаг `customHtml.deferScripts`:

- если включён — `<script>` из вставок в `<head>`/перед `</body>` выполняются отложенно (после `load` + idle)
- `type="application/ld+json"` (JSON‑LD) не откладывается
- точечный opt‑out: добавьте на нужный `<script>` атрибут `data-nb-no-defer`

Это позволяет «не ломать интеграции», но при этом убирать тяжёлые виджеты/квизы из критического пути.

### 2.1 `site.js`: интерактивность экспортного HTML

Экспортируемые страницы содержат уже отрендеренный HTML (SSR), но React‑логика редактора на этих страницах не запускается.
Для «оживления» некоторых компонентов используется маленький runtime‑скрипт `site.js`.

**Зачем он нужен:**
- открыть/закрыть мобильное меню
- lightbox для изображений
- reveal-анимации (чтобы контент не остался `opacity: 0`)
- счётчики/цифры
- overlays/попапы
- поиск по сайту (см. ниже)

**Как подключается:**
- `site.js` добавляется в ZIP при экспорте
- в HTML вставляется `<script defer src=".../site.js"></script>`
- внутри `site.js` запуск выполняется после DOM ready (`DOMContentLoaded` или если документ уже готов)

#### 2.1.1 Актуальная версия runtime (самообновление без ребилда)

Проблема, которая проявлялась на практике: забандленная в фронтенд версия `site.js` могла устаревать (после правок runtime экспорт начинал брать старый скрипт, пока не будет пересобран/выложен фронтенд).

Текущее решение:

- **Единый исходник runtime:** `scripts/export-runtime/site.js`.
- **Browser ZIP export** при сборке ZIP **пытается скачать свежий runtime по same-origin URL** и только при неудаче берёт забандленную копию.
- Кандидатные URL (в порядке попыток):
  - `/scripts/export-runtime/site.js` (основной)
  - `/export-runtime/site.js` (fallback)

Чтобы эти URL работали в проде при `nginx root = .../dist`, runtime копируется в `dist/` при build и попадает на хостинг при deploy:

- `dist/scripts/export-runtime/site.js`
- `dist/export-runtime/site.js`

Проверка на проде:

```bash
curl -I https://nordic-builder.ru/scripts/export-runtime/site.js
curl -I https://nordic-builder.ru/export-runtime/site.js
```

Ожидаемое: `HTTP 200 OK` и `Content-Type: application/javascript`.

Примечание: сейчас на nginx для `.js` включён долгий cache (`immutable`). Для runtime это допустимо, потому что ZIP‑экспорт добавляет querystring `?v=${Date.now()}` и запрашивает с `cache: 'no-store'`.

#### 2.1.2 Build/Deploy контракт для runtime (prod)

Инвариант: если мы меняем интерактивность экспортируемых страниц, правим **только** исходник runtime, а затем гарантируем, что он попадёт в `dist/` и станет доступен по HTTP.

- Источник: `scripts/export-runtime/site.js`
- Build (Vite plugin) копирует в:
  - `dist/scripts/export-runtime/site.js`
  - `dist/export-runtime/site.js`
- Deploy публикует `dist/` в web root (nginx root = `.../dist`), поэтому оба URL работают без дополнительных `location/alias`.

Практическая проверка после правок runtime:

```bash
npm run runtime:check
npm run build
npm run deploy
curl -I https://nordic-builder.ru/scripts/export-runtime/site.js
curl -I https://nordic-builder.ru/export-runtime/site.js
```

Это должно быть частью стандартного цикла изменений экспорта.

#### 2.1.3 Кейс: `products-catalog-01` и кнопка «Показать ещё» в экспорте

Симптом: в экспортированном HTML каталога (`products-catalog-01`) кнопка «Показать ещё» отсутствует/скрыта, хотя пагинация включена.

Причина: в статическом экспорте React не работает, и вся логика пагинации выполняется в runtime. Если runtime при первом запуске не устанавливает лимит показанных карточек (`shown`) в `data-nb-catalog-initial`, то он «считает», что показано всё → скрывает кнопку.

Как устроено правильно:

- Блок рендерит кнопку всегда (если пагинация включена), помечая её `data-nb-catalog-more="1"`.
- В разметке секции задаются:
  - `data-nb-catalog-pagination="1"`
  - `data-nb-catalog-initial="9"` (сколько показать сначала)
  - `data-nb-catalog-page-size="9"` (шаг)
- Runtime на старте устанавливает `shown = initial` и управляет видимостью карточек и кнопки.

Это обеспечивает одинаковое поведение:
- в SPA/редакторе — через React state
- в экспортированном ZIP — через `site.js` runtime

### 2.2 Паттерн `data-nb-*`: как блоки добавляют интерактивность

Правило простое:
- **блок** рендерит обычный HTML + помечает «точки входа» через `data-nb-*` атрибуты
- **runtime** (`site.js`) сканирует DOM и навешивает обработчики

Мини‑пример (условный):

```html
<div data-nb-thing="1" data-nb-thing-variant="a"></div>
```

В runtime:

```js
document.querySelectorAll('[data-nb-thing="1"]').forEach((node) => {
  // attach handlers
})
```

Плюс такого подхода — интерактивность работает в экспортном ZIP **без React**.

### Преобразование путей

Критически важная функция `rewriteRootUrlsToRelative()` преобразует абсолютные пути в относительные:

```typescript
// До:
src="/media/photo.jpg"
data-nb-lightbox-src="/media/photo.jpg"
href="/about"

// После:
src="./media/photo.jpg"
data-nb-lightbox-src="./media/photo.jpg"
href="./about/index.html"
```

**Важно:** Без этого преобразования сайт не будет работать при открытии через `file://`.

> Практическое правило для новых интерактивных блоков:
> - избегайте `href="/…"` и `fetch('/…')` в runtime-логике
> - либо генерируйте относительные ссылки на этапе экспорта, либо нормализуйте root‑relative URL в `site.js`

### Флаг статического экспорта

При рендере страниц устанавливается глобальный флаг:

```typescript
(window as any).__NB_STATIC_EXPORT__ = true
```

**Блоки ОБЯЗАНЫ проверять этот флаг** для отключения JavaScript-зависимых функций (анимации, IntersectionObserver и т.д.).

---

## 3. CLI экспорт (export-site.mjs)

### Расположение
```
scripts/export-site.mjs
```

### Использование

```bash
# SPA экспорт (React runtime)
node scripts/export-site.mjs --project project.json --out site.zip

# Статический экспорт (чистый HTML)
node scripts/export-site.mjs --project project.json --out site.zip --static
```

### Ключевые отличия от браузерного экспорта

| Аспект | Браузерный | CLI |
|--------|------------|-----|
| Рендер блоков | React (renderToString) | Кастомные экспортеры |
| Медиа | Из IndexedDB | Скачивает по URL |
| Шрифты | Google CDN или офлайн | Всегда офлайн |
| Файл проекта | nordic-template.json | nordic-template.json |

### Экспортеры блоков (CLI)

CLI использует собственные экспортеры для каждого типа блока:

```
scripts/export/blocks/
├── gallery.mjs    # gallery-magazine-01..07
├── hero.mjs       # hero-magazine-01..12
├── faq.mjs        # faq-magazine-01..06
├── advantages.mjs # advantages-magazine-01..
└── ...
```

Каждый экспортер регистрируется через:

```javascript
import { registerExporter } from '../registry.mjs'

registerExporter('gallery-magazine-01', renderGalleryMagazine01)
```

### Функция moveRootImagesToMedia()

Перемещает изображения из корня в папку `media/`:

```javascript
// Пути в HTML:
// До:  src="/photo.jpg"
// После: src="./media/photo.jpg"

const toUrl = `./media/${m.toName}`  // ВАЖНО: ./ для относительных путей!
```

---

## 4. Механика импорта проектов

### Расположение
```
frontend/src/store/editorStore.ts → importFile()
```

### Поддерживаемые форматы

| Формат | Описание |
|--------|----------|
| `*.nordic` | Основной формат проекта |
| `*.nordic.zip` | ZIP с проектом + медиа |
| `nordic-template.json` | Из CLI экспорта |
| `site.json` | Legacy/альтернативный формат |

### Алгоритм импорта ZIP

```typescript
// 1. Ищем файл проекта в порядке приоритета:
const projectEntry =
  zip.file('project.nordic') ||
  Object.values(zip.files).find(f => f.name.endsWith('.nordic'))

const templateEntry =
  zip.file('nordic-template.json') ||
  zip.file('site.json')

// 2. Парсим JSON
const project = JSON.parse(await entry.async('string'))

// 3. Импортируем медиа (только для .nordic формата)
for (const file of manifest.files) {
  const blob = await zip.file(`assets/${file.fileName}`).async('blob')
  await putAssetRecord({ id: file.id, blob, ... })
}

// 4. Загружаем проект в редактор
set({ project: normalized })
```

### Создание файла для импорта (браузерный экспорт)

```typescript
// siteZipExport.ts
const templateJson = JSON.stringify(project, null, 2)
zip.file('nordic-template.json', templateJson)
```

Это позволяет экспортировать сайт и потом импортировать его обратно!

---

## 5. Критическая проблема: анимации при экспорте

### Проблема

Блоки с анимациями (fade-in, slide-up, parallax) используют:
- `opacity: 0` как начальное состояние
- `IntersectionObserver` для запуска анимации

При статическом экспорте IntersectionObserver **не работает**, и элементы остаются невидимыми!

### Симптомы

- Изображения в галерее не видны (но lightbox работает при клике)
- Карточки невидимы в экспортированном HTML
- При инспекции элемента — `opacity: 0`

### Решение

**Каждый блок с анимациями ОБЯЗАН проверять флаг `__NB_STATIC_EXPORT__`:**

```tsx
// ✅ Правильно
const isStaticExport = typeof window !== 'undefined' && (window as any).__NB_STATIC_EXPORT__
const animateOnScroll = !isStaticExport && d.animateOnScroll !== false
const enableParallax = !isStaticExport && d.enableParallax === true

// Хук useInView
const [isVisible, setIsVisible] = useState(!animateOnScroll) // true при экспорте!
```

### Пример из GalleryMagazineEditor.tsx

```tsx
// frontend/src/blocks/_shared/gallery/GalleryMagazineEditor.tsx

// === Анимации при скролле ===
// При статическом экспорте отключаем анимации чтобы контент был виден
const isStaticExport = typeof window !== 'undefined' && (window as any).__NB_STATIC_EXPORT__
const animateOnScroll = !isStaticExport && d.animateOnScroll !== false
const animationStyle = String(d.animationStyle || 'fade-up')
const staggerDelay = parseInt(String(d.staggerDelay || '100'), 10)
const enableParallax = !isStaticExport && d.enableParallax === true
```

### 5.4 Поиск в экспорте: `search-smart-01`

**Цель:** чтобы поиск работал в экспортированном ZIP (включая `file://`).

#### 5.4.1 Как это устроено (end-to-end)

1) Блок `search-smart-01` рендерит контейнер и элементы управления и помечает их `data-nb-search-*` атрибутами.

Типичные атрибуты:
- `data-nb-search-root="1"` — корневой контейнер
- `data-nb-search-input="1"` — input для запроса
- `data-nb-search-results="1"` — место, куда вставлять результаты
- `data-nb-search-index-url="/search-index.json"` — путь к индексу (может быть переопределён)

2) Экспорт кладёт `search-index.json` в корень ZIP.

3) `site.js` (runtime) находит все блоки поиска, загружает индекс и генерирует HTML результатов.

#### 5.4.2 Нюанс `file://` и подпапок

Проблема: root‑relative пути вида `/search-index.json` и ссылки вида `/about/index.html#anchor` в `file://` указывают на корень файловой системы, а не на папку ZIP.
Также это ломается, если страница открыта из подпапки (`/about/index.html`), а индекс лежит в корне архива.

Решение в runtime:
- `site.js` вычисляет «префикс корня сайта» по тому, как он сам подключён в HTML
- root‑relative URL (`/…`) переписываются в переносимый относительный путь

Практический итог:
- `fetch('/search-index.json')` становится `fetch('../search-index.json')` (или другой корректный префикс)
- `href="/about/index.html#x"` становится `href="../about/index.html#x"`

Если вы делаете новый интерактивный блок, который делает `fetch('/...')` или генерирует `href="/…"`, закладывайте такой же механизм: либо на этапе экспорта переписывать ссылки, либо решать это в `site.js`.

### Checklist для новых блоков с анимациями

- [ ] Проверить `__NB_STATIC_EXPORT__` в начале компонента
- [ ] Отключить `animateOnScroll` при экспорте
- [ ] Отключить `enableParallax` при экспорте
- [ ] Установить `isVisible = true` по умолчанию при экспорте
- [ ] Протестировать: сделать экспорт и открыть HTML локально

### 5.1 Критическая проблема: мобильное меню в экспорте

**Симптомы:**
- Гамбургер в `menu-magazine-01/02` не открывает меню в `file://` экспорте.
- В консоли нет ошибок, но клики «молчат». Иногда кажется, что работает «случайно».

**Причины:**
- Обработчики клика назначались до появления кнопки (DOM ещё не готов).
- Глобальный обработчик `document.click` сразу закрывал меню при открытии.
- На мобильных `touchstart` иногда не проходит для элементов без полноценного делегирования.

**Решение (в `site.js`/runtime):**
- Использовать **делегирование** на `document` для `click` и `touchstart`.
- В `handleToggle` вызывать `preventDefault` + `stopPropagation` + `stopImmediatePropagation`.
- Поддерживать селекторы `data-nb-menu-toggle` **и** `button[aria-controls^="nb-menu-"]`.

Это делает меню устойчивым независимо от скорости загрузки и порядка вставки DOM.

> Примечание: похожий подход может помочь и для счётчиков/цифр, если их триггеры появляются динамически — делегирование и безопасный запуск после `DOMContentLoaded`.

### 5.2 Анимация появления галерей при скролле (export)

**Цель:** оставить эффект появления в `file://` экспорте, не полагаясь на React‑анимации.

**Решение:**
- В галерейных блоках добавляем `data-nb-reveal="1"` при экспорте.
- В `site.js` runtime добавлен обработчик `data-nb-reveal` через IntersectionObserver.
- Анимация применяется по мере появления элементов в viewport.

### 5.3 Анимация цифр (counters) в экспорте

**Решение:**
- В `site.js` counters запускаются при входе в область видимости (IntersectionObserver).
- Для повторно добавленных DOM‑узлов используется безопасный `runOnce`.

---

## 6. Архитектура категорий блоков

### Единый источник правды

```
frontend/src/core/blockCategories.ts
```

### Структура категории

```typescript
export type BlockCategory = {
  id: string      // 'gallery', 'hero', 'faq'
  name: string    // 'Галерея', 'Обложка', 'Вопросы'
  emoji: string   // '🖼️' — для Sidebar
  faIcon: string  // 'fa-images' — для модалки добавления блоков
}
```

### Текущие категории

```typescript
export const BASE_BLOCK_CATEGORIES: BlockCategory[] = [
  { id: 'menu', name: 'Меню', emoji: '🍔', faIcon: 'fa-bars' },
  { id: 'hero', name: 'Обложка', emoji: '🎯', faIcon: 'fa-flag' },
  { id: 'advantages', name: 'Преимущества', emoji: '⭐', faIcon: 'fa-star' },
  { id: 'features', name: 'Возможности', emoji: '✨', faIcon: 'fa-wand-magic-sparkles' },
  { id: 'grids', name: 'Сетки', emoji: '🧱', faIcon: 'fa-border-all' },
  { id: 'steps', name: 'Этапы', emoji: '🧭', faIcon: 'fa-route' },
  { id: 'text', name: 'Текст', emoji: '📰', faIcon: 'fa-font' },
  { id: 'gallery', name: 'Галерея', emoji: '🖼️', faIcon: 'fa-images' },
  { id: 'pricing', name: 'Прайсы', emoji: '💳', faIcon: 'fa-tags' },
  { id: 'divider', name: 'Разделитель', emoji: '➖', faIcon: 'fa-grip-lines' },
  { id: 'form', name: 'Формы', emoji: '📝', faIcon: 'fa-file-lines' },
  { id: 'faq', name: 'Вопросы', emoji: '❓', faIcon: 'fa-circle-question' },
  { id: 'contacts', name: 'Контакты', emoji: '📞', faIcon: 'fa-phone' },
  { id: 'footer', name: 'Подвал', emoji: '🦶', faIcon: 'fa-shoe-prints' },
]
```

### Добавление новой категории

1. Добавить в `BASE_BLOCK_CATEGORIES`:
```typescript
{ id: 'testimonials', name: 'Отзывы', emoji: '💬', faIcon: 'fa-comments' },
```

2. Добавить категорию в union-тип `BlockCategory`:

```
frontend/src/types/index.ts
```

```typescript
export type BlockCategory =
  | 'hero'
  | 'menu'
  | 'testimonials'
  | 'custom'
```

> Примечание: генератор `npm run gen:block` умеет добавлять новую категорию и в `blockCategories.ts`, и в `types/index.ts` (при запуске с `--allow-new-category`).

3. Использовать в блоке:
```typescript
// frontend/src/blocks/testimonials-01/index.ts
export const Testimonials01: BlockDefinition = {
  id: 'testimonials-01',
  category: 'testimonials',  // <-- совпадает с id категории
  name: 'Отзывы — Карточки',
  ...
}
```

### Иконка категории (UI)

Поле `faIcon` исторически названо так из-за прошлой реализации, но сейчас это по сути **icon ref**, который рендерится через `NbIcon`.

Рекомендации:

- Предпочитайте `lucide:<name>` (например, `lucide:message-circle`).
- Можно оставлять legacy `fa-*` (например, `fa-comments`) — он будет нормализован и отрисован без подключения Font Awesome.
- Для брендовых логотипов используйте SVG через медиатеку (`nb-asset://...`).

Подробно: `docs/guides/ICONS.md`.

---

## 7. Создание новых блоков

### Быстрый путь (рекомендуется): генератор

```bash
npm run gen:block
```

Генератор создаёт структуру блока и (по умолчанию) автоматически:
- обновляет автогенерируемый реестр загрузчиков (`npm run gen:block-registry` → `frontend/src/core/generatedBlockLoaders.ts`)
- запускает `validate-blocks` для нового блока
А также (опционально) может патчить:
- `frontend/src/core/blockCategories.ts` (если вы создали новую категорию)
- `frontend/src/types/index.ts` (добавляет новую категорию в union `BlockCategory`)

### Структура блока

```
frontend/src/blocks/gallery-magazine-01/
├── index.ts        # Экспорт BlockDef
├── Editor.tsx      # React-компонент для редактора
├── schema.ts       # Схема настроек (поля sidebar)
└── data.ts         # Дефолтные значения
```

### Регистрация блока

```typescript
// frontend/src/core/BlockRegistry.ts
const BLOCK_LOADERS: Record<string, () => Promise<BlockDefinition>> = {
  // ...
  'gallery-magazine-01': async () => (await import('@/blocks/gallery-magazine-01')).GalleryMagazine01,
}
```

> Важно: `BLOCK_LOADERS` — «единственный источник правды» для доступных блоков в UI и для браузерного экспорта.

### Как блок попадает в экспорт (браузерный ZIP)

Браузерный экспорт рендерит страницы через SSR (React `renderToStaticMarkup`) в:

```
frontend/src/utils/renderPageStaticHtml.tsx
```

Поэтому для попадания блока в ZIP достаточно:
- блок зарегистрирован в `BlockRegistry` (иначе SSR не сможет загрузить его тип)
- компонент `Editor` безопасен для SSR (не обращается к `window`/`document` во время рендера)
- для интерактивности в экспортном HTML использовать `data-nb-*` хуки + runtime `site.js`

### CLI экспортер (только для CLI-экспорта)

```javascript
// scripts/export/blocks/gallery.mjs
import { registerExporter } from '../registry.mjs'

function renderGalleryMagazine01(block, ctx) {
  const d = block.data || {}
  const skin = computeTextBlockSkin(d)
  
  return `
    <section class="py-20 ${skin.bgClass}">
      <div class="max-w-6xl mx-auto px-5">
        <h2>${escapeHtml(d.title)}</h2>
        <!-- ... -->
      </div>
    </section>
  `
}

registerExporter('gallery-magazine-01', renderGalleryMagazine01)
```

> Примечание: CLI-экспорт — отдельный пайплайн. Для браузерного экспорта (ZIP из редактора) писать CLI-экспортёр не требуется.

### Чеклист создания блока

- [ ] Создать папку в `frontend/src/blocks/`
- [ ] Написать `index.ts`, `Editor.tsx`, `schema.ts`, `data.ts`
- [ ] Если есть изображения (`image/logo/photo/backgroundImage/...`) — добавить `*Alt` поля (включая вложенные в `repeater.fields`) и использовать в `alt` при рендере
- [ ] Добавить в `BlockRegistry.ts`
- [ ] (опционально) Добавить категорию в `blockCategories.ts` и `types/index.ts`
- [ ] (опционально) Для CLI-экспорта: добавить exporter в `scripts/export/blocks/` и зарегистрировать
- [ ] Если есть анимации — проверить `__NB_STATIC_EXPORT__`
- [ ] Протестировать в редакторе
- [ ] Протестировать экспорт (открыть HTML локально)
- [ ] Сгенерировать и опубликовать реальные скриншоты блоков: `npm run screenshots:auto -- --ids <blockId>`
  - (альтернатива) Экспорт превью в модалке → ZIP → `npm run screenshots:publish -- --zip <path/to/zip> --clean`

---

## 8. Глобальная система дизайна (Global Design)

Глобальная система дизайна позволяет задать единый стиль для всего сайта: шрифты, кнопки, карточки, отступы. Все блоки автоматически наследуют эти настройки.

### Расположение файлов

| Файл | Описание |
|------|----------|
| `frontend/src/components/GlobalDesignModal/GlobalDesignModal.tsx` | UI модалки настроек |
| `frontend/src/utils/designPresets.ts` | Пресеты стилей |
| `frontend/src/utils/useGlobalDesign.ts` | Хук для применения стилей |
| `frontend/src/store/editorStore.ts` → `updateGlobalDesign()` | Сохранение в проект |

### Структура globalDesign в проекте

```typescript
project.globalDesign = {
  typography: {
    headingFont: 'Oswald',           // Шрифт заголовков
    subheadingFont: 'Roboto',        // Шрифт подзаголовков/текста
    headingWeight: 700,              // Жирность заголовков (300-900)
    subheadingWeight: 400,           // Жирность текста
    headingLineHeight: 1.15,         // Межстрочный интервал заголовков
    textLineHeight: 1.6,             // Межстрочный интервал текста
    mobileHeadingScale: 0.8,         // Масштаб заголовков на мобильных (0.6-1.0)
    mobileSubheadingScale: 0.9,      // Масштаб текста на мобильных
  },
  buttons: {
    borderRadius: 'medium',          // none | small | medium | large | full
    size: 'medium',                  // small | medium | large
    primaryColor: '#2C5F2D',         // Основной цвет кнопок
    primaryHoverColor: '#1f4420',    // Цвет при наведении
    textColor: '#FFFFFF',            // Цвет текста кнопок
    textFont: 'Roboto',              // Шрифт текста кнопок
    animation: 'hvr-grow',           // Анимация при наведении
    mobileButtonScale: 0.95,         // Масштаб кнопок на мобильных
  },
  components: {
    mobileCardScale: 0.95,           // Масштаб карточек на мобильных
    borderRadius: 'large',           // Скругление карточек/секций
    borderWidthPx: 1,                // Толщина границ
    shadowStrength: 1,               // Интенсивность теней (0-2)
    cardColor: '#FFFFFF',            // Цвет фона карточек
    cardOpacity: 100,                // Прозрачность карточек (%)
  }
}
```

### CSS-переменные

Global Design генерирует CSS-переменные, которые блоки используют:

```css
:root {
  /* Типографика */
  --heading-font: 'Oswald', sans-serif;
  --subheading-font: 'Roboto', sans-serif;
  --heading-weight: 700;
  --subheading-weight: 400;
  --mobile-heading-scale: 0.8;
  --mobile-subheading-scale: 0.9;
  
  /* Кнопки */
  --button-radius: 8px;
  --button-color: #2C5F2D;
  --button-hover-color: #1f4420;
  --button-text-color: #FFFFFF;
  --button-text-font: 'Roboto', sans-serif;
  --mobile-button-scale: 0.95;
  --button-size-scale: 1;
  --button-bg: #2C5F2D;
  --btn-bg: #2C5F2D;
  --btn-hover-bg: #1f4420;
  
  /* Компоненты */
  --mobile-card-scale: 0.95;
  --surface-radius: 16px;
  --media-radius: 16px;
  --nb-border-width: 1px;
  --nb-shadow-scale: 1;
  --nb-shadow-alpha: 1;
  
  /* Отступы */
  --section-padding: 5rem;
  --block-gap: 2rem;
  --animation-speed: 0.3s;
}
```

### Система пресетов

#### Комбо-пресеты (один клик)

```typescript
// frontend/src/utils/designPresets.ts
export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'business',
    name: 'Бизнес',
    description: 'Строгий корпоративный стиль',
    icon: 'fas fa-briefcase',
    palette: 'corporate',      // Ссылка на палитру
    typography: 'modern',      // Ссылка на типографику
    cardStyle: 'solid',        // Ссылка на стиль карточек
    buttonRadius: 'small'
  },
  // ...
]
```

Доступные комбо-пресеты:
- **Бизнес** — строгий корпоративный
- **Креатив** — яркий и современный  
- **Журнальный** — классический редакционный
- **Минимал** — чистый и простой
- **Природа** — спокойный и естественный
- **Премиум** — роскошный и элегантный

#### Палитры цветов

```typescript
export const PALETTE_PRESETS: PalettePreset[] = [
  // Универсальные
  { id: 'forest', name: 'Nordic Forest', primary: '#2C5F2D', hover: '#1f4420', text: '#FFFFFF' },
  { id: 'night', name: 'Nordic Night', primary: '#1A1A1A', hover: '#000000', text: '#FFFFFF' },
  { id: 'ocean', name: 'Nordic Ocean', primary: '#17E6E6', hover: '#12bcbc', text: '#0E2E2E' },
  
  // Бизнес
  { id: 'corporate', name: 'Corporate', primary: '#0F172A', hover: '#1E293B', text: '#FFFFFF' },
  { id: 'trust', name: 'Trust Blue', primary: '#1E40AF', hover: '#1E3A8A', text: '#FFFFFF' },
  { id: 'gold', name: 'Premium Gold', primary: '#B8860B', hover: '#996F00', text: '#FFFFFF' },
  
  // Креатив
  { id: 'violet', name: 'Tech Violet', primary: '#7C3AED', hover: '#6D28D9', text: '#FFFFFF' },
  { id: 'rose', name: 'Soft Rose', primary: '#EC4899', hover: '#DB2777', text: '#FFFFFF' },
  // ...
]
```

#### Типографика

```typescript
export const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  { id: 'editorial', name: 'Editorial', headingFont: 'Playfair Display', subheadingFont: 'Merriweather' },
  { id: 'modern', name: 'Modern', headingFont: 'Oswald', subheadingFont: 'Inter' },
  { id: 'classic', name: 'Classic', headingFont: 'Cormorant', subheadingFont: 'Literata' },
  { id: 'minimal', name: 'Minimal', headingFont: 'Inter', subheadingFont: 'Inter' },
  { id: 'bold', name: 'Bold', headingFont: 'Oswald', subheadingFont: 'Roboto' },
]
```

#### Стили карточек

```typescript
export const CARD_STYLE_PRESETS: CardStylePreset[] = [
  { id: 'clean', name: 'Чистый', cardColor: '#FFFFFF', cardOpacity: 100, borderRadius: 'large', shadowStrength: 0.8 },
  { id: 'glass', name: 'Стекло', cardColor: '#FFFFFF', cardOpacity: 70, borderRadius: 'large', shadowStrength: 0.5 },
  { id: 'solid', name: 'Плотный', cardColor: '#F8FAFC', cardOpacity: 100, borderRadius: 'medium', shadowStrength: 0 },
  { id: 'dark', name: 'Тёмный', cardColor: '#1E293B', cardOpacity: 95, borderRadius: 'large', shadowStrength: 1.2 },
  { id: 'minimal', name: 'Минимал', cardColor: '#FFFFFF', cardOpacity: 100, borderRadius: 'small', shadowStrength: 0 },
]
```

### Офлайн шрифты

При экспорте Google Fonts можно заменить на офлайн-шрифты:

```typescript
const OFFLINE_FONTS = ['Oswald', 'Roboto', 'Inter', 'Playfair Display', 'Merriweather', 'Cormorant', 'Literata']
```

Файлы шрифтов включаются в ZIP и работают без интернета.

### Использование в блоках

```tsx
// В компоненте блока
const globalDesign = useEditorStore((s) => s.project?.globalDesign)

// Применение стилей заголовка
<h2 style={{
  fontFamily: globalDesign?.typography?.headingFont || 'Oswald',
  fontWeight: globalDesign?.typography?.headingWeight || 700,
}}>
  {title}
</h2>

// Применение стилей кнопки
<button style={{
  backgroundColor: globalDesign?.buttons?.primaryColor || '#2C5F2D',
  color: globalDesign?.buttons?.textColor || '#FFFFFF',
  borderRadius: globalDesign?.buttons?.borderRadius === 'full' ? '9999px' : '8px',
}}>
  {buttonText}
</button>
```

### Специальные CSS-классы

```css
/* Используют CSS-переменные из Global Design */
.nb-h1 {
  font-family: var(--heading-font);
  font-weight: var(--heading-weight);
}

.nb-h2 {
  font-family: var(--subheading-font);
  font-weight: var(--subheading-weight);
}

.nb-surface {
  border-radius: var(--surface-radius);
}

.nb-media {
  border-radius: var(--media-radius);
}

.global-button {
  background-color: var(--button-bg);
  color: var(--button-text-color);
  border-radius: var(--button-radius);
}
```

### Экспорт Global Design

При экспорте сайта Global Design встраивается в `<head>`:

```html
<style id="nb-global-design">
:root {
  --heading-font: 'Oswald', sans-serif;
  --subheading-font: 'Roboto', sans-serif;
  --button-radius: 8px;
  --button-color: #2C5F2D;
  /* ... все переменные */
}
</style>
```

### Добавление нового пресета

1. **Палитра** — добавить в `PALETTE_PRESETS`:
```typescript
{ id: 'my-palette', name: 'My Palette', primary: '#xxx', hover: '#xxx', text: '#xxx', category: 'niche' }
```

2. **Типографика** — добавить в `TYPOGRAPHY_PRESETS`:
```typescript
{ id: 'my-typo', name: 'My Typography', headingFont: 'Font1', subheadingFont: 'Font2' }
```

3. **Стиль карточек** — добавить в `CARD_STYLE_PRESETS`:
```typescript
{ id: 'my-cards', name: 'My Cards', cardColor: '#xxx', cardOpacity: 100, borderRadius: 'large', shadowStrength: 1 }
```

4. **Комбо-пресет** — добавить в `STYLE_PRESETS`:
```typescript
{
  id: 'my-style',
  name: 'Мой стиль',
  description: 'Описание',
  icon: 'fas fa-star',
  palette: 'my-palette',
  typography: 'my-typo',
  cardStyle: 'my-cards',
  buttonRadius: 'medium'
}
```

---

## 9. Чеклист для разработчика

### При создании нового блока

```
□ Блок рендерится в редакторе
□ Настройки в sidebar работают
□ Inline-редактирование текста работает
□ Блок экспортируется (браузерный экспорт)
□ Блок экспортируется (CLI --static)
□ Экспортированный HTML открывается локально (file://)
□ Изображения видны в экспорте
□ Анимации отключены при экспорте (если есть)
□ Lightbox работает в экспорте (если есть)
□ Ссылки относительные (./ а не /)
```

### При добавлении анимаций в существующий блок

```
□ Добавлена проверка __NB_STATIC_EXPORT__
□ animateOnScroll отключается при экспорте
□ enableParallax отключается при экспорте
□ Начальное состояние isVisible = true при экспорте
□ Протестировано: экспорт → открыть HTML → контент виден
```

### При добавлении новой категории

```
□ Добавлена в BASE_BLOCK_CATEGORIES
□ Указана emoji (для Sidebar)
□ Указана faIcon (иконка категории) — лучше `lucide:*`, либо legacy `fa-*`, либо SVG `nb-asset://...`
□ id категории используется в блоках
```

---

## Полезные команды

```bash
# Сборка фронтенда
npm run build

# Запуск dev-сервера
npm run dev

# CLI экспорт
node scripts/export-site.mjs --project file.json --out out.zip --static

# Генерация превью блоков
node scripts/screenshots-auto.mjs

# Создание нового блока (интерактивно)
npm run gen:block
```

---

## Файлы для изучения

| Файл | Описание |
|------|----------|
| `frontend/src/utils/siteZipExport.ts` | Браузерный экспорт |
| `scripts/export-site.mjs` | CLI экспорт |
| `frontend/src/store/editorStore.ts` | Импорт проектов |
| `frontend/src/core/blockCategories.ts` | Категории блоков |
| `frontend/src/core/BlockRegistry.ts` | Реестр блоков |
| `frontend/src/blocks/_shared/gallery/GalleryMagazineEditor.tsx` | Пример блока с анимациями |
| `scripts/export/blocks/gallery.mjs` | CLI экспортеры галереи |

---

## История изменений

### 11.02.2026

- ✅ Добавлена универсальная 404: catch‑all роут `*` в SPA + генерация `404.html` в ZIP‑экспорте.
- ✅ Оптимизация скорости: Яндекс.Метрика и Google Analytics (gtag) подключаются отложенно (после `load` + idle).
- ✅ Оптимизация скорости: флаг `customHtml.deferScripts` — отложенное выполнение скриптов из пользовательских вставок (с opt‑out через `data-nb-no-defer`).

### 18.01.2026

- ✅ Исправлены абсолютные пути в экспорте (`/media/` → `./media/`)
- ✅ Добавлена проверка `__NB_STATIC_EXPORT__` в галерею
- ✅ Добавлен `nordic-template.json` в браузерный экспорт
- ✅ Расширен импорт: поддержка `site.json`
- ✅ Новый дизайн модалки добавления блоков (fullscreen, sidebar)
- ✅ Исправлена иконка категории "Возможности" (`fa-wand-magic-sparkles`)
- ✅ Исправлено название категории "Разделитель" (было "Драйвер")
- ✅ Убрана верхняя кнопка "Добавить блок" на холсте
