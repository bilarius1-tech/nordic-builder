# Nordic Builder — Settings Manifest (as‑is)

**Статус:** draft / рабочий инвентарь

Нормативный контракт (как должно быть в v1):
- [docs/specs/SETTINGS_MANIFEST_V1_SPEC.md](SETTINGS_MANIFEST_V1_SPEC.md)

Архитектурное описание (как это устроено в коде):
- [docs/architecture/SETTINGS_ARCHITECTURE.md](../architecture/SETTINGS_ARCHITECTURE.md)

## Зачем этот документ

Цель: зафиксировать **фактическую** поддержку настроек в Nordic Builder (что реально хранится в данных, показывается в UI и влияет на экспорт), чтобы:

- перестать спорить “это есть или кажется, что есть”; 
- быстро делать gap‑анализ и планировать “Settings Manifest v1”;
- понимать, какие настройки должны быть schema‑driven, какие — `Block.layout`, какие — on‑canvas overrides.

## Слои настроек (что мы считаем “настройками”)

Условно 4 уровня (в данных они живут в разных местах):

1) **Site / Canvas (проект целиком)**
   - `project.globalDesign` (токены, стиль‑слоты, эффекты)
   - `project.settings` (SEO/аналитика/вставки кода/экспорт/оверлеи/формы)

2) **Page (страница)**
   - `page.seo` и `page.html`

3) **Block (секция страницы)**
   - `block.data` (schema‑driven контент/дизайн)
   - `block.layout` (геометрия секции)
   - системные поля блока: `visible`, `anchor`, `seo`

4) **Element (часть блока / on‑canvas)**
   - inline‑редактирование текста (`EditableText`)
   - element overrides (`block.data.overrides`, desktop + mobile)

> Важно: в UI вкладка “Дизайн” частично = `Block.layout`, частично = schema‑поля с `tab: 'layout'`.

---

## 1) Site / Canvas (проект целиком)

### 1.1 Global Design (design tokens + эффекты)

**Где хранится:** `project.globalDesign` в данных проекта.

**Где применяется:** CSS‑переменные и `data-*` атрибуты ставятся на canvas scope через хук.

Источники:
- применение токенов и эффектов: [frontend/src/utils/useGlobalDesign.ts](../../frontend/src/utils/useGlobalDesign.ts)
- типы: [frontend/src/types/index.ts](../../frontend/src/types/index.ts)

**Что фактически поддержано (as‑is):**

| Группа | Пример параметров | Статус | Комментарий |
|---|---|---:|---|
| Colors tokens | primary/secondary/accent/background/surface/text/muted/border | SUPPORTED | Используются как базовый “дефолт” для блоков/ролей и fallback для overrides. |
| Typography tokens | base/heading family, веса, scale, lineHeight, per-role sizes (desktop/mobile) | SUPPORTED | Есть модель токенов; часть блоков может не полностью “слушаться”, если не использует role/style‑slots. |
| Spacing tokens | xs/sm/md/lg/xl/section | SUPPORTED | Превращаются в CSS vars; реальная связь с блоками зависит от реализации конкретного блока. |
| Radii tokens | sm/md/lg/xl/full | SUPPORTED | Используются в совместимости и пресетах. |
| Components: button/card | button radius preset; card bg mode, opacity, border width, shadow strength | SUPPORTED | Выставляется в CSS vars и `data-nb-card-bg`. |
| Site background | backgroundMode: legacy/white/custom + backgroundColor | SUPPORTED | Применяется как `--nb-site-bg`. |
| Effects (global) | revealOnScroll (+ style/distance/duration/stagger/easing/desktopOnly), animationSpeed, enableShadows, enableSurfaceTransitions | SUPPORTED | Применяется через CSS vars/атрибуты и участвует в export HTML. |
| Online fonts runtime | allowGoogleFontsRuntime | SUPPORTED | Явный opt‑in; есть защита для offline-only сборки. |

### 1.2 Site Settings (SEO / аналитика / вставки / экспорт / оверлеи)

**UI:** модалка “Настройки сайта”.

Источники:
- UI: [frontend/src/components/SiteSettingsModal/SiteSettingsModal.tsx](../../frontend/src/components/SiteSettingsModal/SiteSettingsModal.tsx)
- типы: [frontend/src/types/index.ts](../../frontend/src/types/index.ts)

**Что фактически поддержано (as‑is):**

| Группа | Параметры | Статус | Комментарий |
|---|---|---:|---|
| Базовое | siteTitle, siteUrl, language | SUPPORTED | `siteUrl` влияет на canonical/sitemap в статическом экспорте. |
| Export mode | portable / pretty | SUPPORTED | Влияет на формат ссылок в ZIP экспорте. |
| SEO (site) | siteDescription, siteKeywords, ogImage, global noindex/nofollow | SUPPORTED | OG‑минимум поддержан. |
| SEO (page) | title/description/keywords/noindex/nofollow | SUPPORTED | Пер‑страничные поля. |
| Schema.org | Organization / LocalBusiness + поля (name/logo/phone/email/address/sameAs) | SUPPORTED | Экспортирует JSON‑LD (по контракту типов). |
| Верификации | Yandex Webmaster, Google Site Verification | SUPPORTED | Нормализация кода есть. |
| Аналитика | Yandex Metrika id, GA id | SUPPORTED | Встраивается в head/runtime (см. export pipeline). |
| Вставки кода | customHtml.head/body + deferScripts | SUPPORTED | Есть режим defer для script‑тегов. |
| Фавикон | генерация SVG по 1–2 буквам + цвета + форма | SUPPORTED | Делается в экспорте. |
| Overlays | список оверлеев (типы из registry) | SUPPORTED | Есть registry и UI редактирования. |
| Forms | глобальные формы проекта (fields, consent, masks) | PARTIAL | Типы и настройки есть; end‑to‑end использование зависит от блоков/оверлеев. |

---

## 2) Page (страница)

Источники:
- типы: [frontend/src/types/index.ts](../../frontend/src/types/index.ts)
- head/meta применение: [frontend/src/utils/useProjectHead.ts](../../frontend/src/utils/useProjectHead.ts)

| Группа | Параметры | Статус | Комментарий |
|---|---|---:|---|
| SEO | title/description/keywords/noindex/nofollow | SUPPORTED | Пер‑странично + глобальные fallback из site settings. |
| HTML вставки | page.html.head/body | SUPPORTED | Пользовательские вставки на страницу. |
| Publish | published (draft) | SUPPORTED | Используется в публикации/экспорте. |

---

## 3) Block (секция)

### 3.1 Системные настройки блока

Источники:
- типы: [frontend/src/types/index.ts](../../frontend/src/types/index.ts)
- UI: [frontend/src/components/PropertiesPanel/PropertiesPanel.tsx](../../frontend/src/components/PropertiesPanel/PropertiesPanel.tsx)
- отображение/экспорт: [frontend/src/utils/renderPageStaticHtml.tsx](../../frontend/src/utils/renderPageStaticHtml.tsx)

| Группа | Параметры | Статус | Комментарий |
|---|---|---:|---|
| Видимость | `block.visible` | SUPPORTED | Невидимые блоки фильтруются при рендере/экспорте. |
| Anchor | `block.anchor` → `id="..."` | SUPPORTED | Есть UI‑поле “Якорь” и sanitize. |
| Block SEO (локально) | `block.seo` | PARTIAL | Тип есть; UI‑подача зависит от конкретного блока/панели. |

### 3.2 Layout (геометрия секции)

**UI:** блок “Дизайн” → “Layout” часть, а также отдельный компонент настроек layout.

Что поддержано фактически:

| Параметр | Статус | Комментарий |
|---|---:|---|
| contentWidth + unit (px/vw/%) | SUPPORTED | Используется блоками, которые реально уважают `props.layout`. |
| padding (TRBL) | SUPPORTED | Desktop задаётся либо массивом `padding:[t,r,b,l]`, либо полями. |
| minHeight + heightUnit (px/vh/auto) | SUPPORTED | Есть UI пресеты + drag‑resize. |
| mobile overrides | SUPPORTED | В экспорте дополнительно генерится CSS, который переопределяет padding/minHeight на `max-width:1024px`. |
| contentAlign | PARTIAL | Параметр есть в UI/данных; эффект зависит от реализации конкретного блока. |
| background в `layout.background` | PARTIAL | Типы есть; в UI отмечено, что фон/медиа чаще живут в schema (tab layout), а не здесь. |

### 3.3 Schema‑driven настройки блока (контент + “дизайн”)

**Что это:** каждый блок может объявить `schema`, и сайдбар автоматически строит поля.

Источники:
- движок панели: [frontend/src/components/SchemaBasedSettings.tsx](../../frontend/src/components/SchemaBasedSettings.tsx)
- спецификация стандарта сайдбара: [docs/specs/SIDEBAR_STANDARD_SPEC.md](SIDEBAR_STANDARD_SPEC.md)
- архитектура: [docs/architecture/SCHEMA_DRIVEN_ARCHITECTURE.md](../architecture/SCHEMA_DRIVEN_ARCHITECTURE.md)

**Контракт UI (важное ограничение проекта):**
- `tab` допускается только `content` или `layout`
- `section` допускается только `background | content | media | links | other`

Статус: SUPPORTED (реализовано и активно используется).

---

## 4) Element (on‑canvas)

### 4.1 Inline editing текста

**Механизм:** `EditableText` поверх `contentEditable`.

Фактическая поддержка (as‑is):

| Возможность | Статус | Комментарий |
|---|---:|---|
| Plain text редактирование | SUPPORTED | Требует `onCommit`, иначе правка остаётся только в DOM. |
| Rich text | SUPPORTED | Есть sanitization и allowlist (важно для сохранения форматирования). |
| Mini toolbar | SUPPORTED | Форматирование, цвет текста, подсветка/снятие подсветки, ссылки. |

### 4.2 Element overrides (локальные стили элементов)

**Где хранится:** обычно в `block.data.overrides` (registry‑формат: `overrides.elements` + `overrides.elementsMobile`).

Источники:
- панель overrides: [frontend/src/components/Overrides/ElementOverridesPanel.tsx](../../frontend/src/components/Overrides/ElementOverridesPanel.tsx)
- on‑canvas popover: [frontend/src/components/Overrides/InlineElementOverridesPopover.tsx](../../frontend/src/components/Overrides/InlineElementOverridesPopover.tsx)
- реестр полей по блокам: [frontend/src/overrides/blockOverridesRegistry.ts](../../frontend/src/overrides/blockOverridesRegistry.ts)
- применение стилей: [frontend/src/blocks/_shared/elementOverrideStyles.ts](../../frontend/src/blocks/_shared/elementOverrideStyles.ts)
- контракт полей/keys: [ENTITY_CONTRACT.md](../../ENTITY_CONTRACT.md)

**Фактически поддержанные поля (сводно):**

| Kind | Примеры полей | Статус |
|---|---|---:|
| text | fontSizePx, align, color, weight, letterSpacing, lineHeight, paddingX/Y | SUPPORTED |
| button | bgColor/bgOpacity, textColor, radius, borderColor, paddingX/Y, link | SUPPORTED |
| surface | bgColor/bgOpacity, borderColor, radius, shadow preset, paddingX/Y | SUPPORTED |
| media surface | + mediaFit/mediaOpacity + overlay color/opacity | SUPPORTED |

**Responsive overrides:**
- desktop overrides: `overrides.elements`
- mobile overrides: `overrides.elementsMobile`
- в runtime: mobile = merge(desktop → mobile) с возможностью reset через `null`.

Статус: SUPPORTED (модель и UI есть).

---

## 5) Gap‑анализ (что “ожидаемо как у конкурентов” vs as‑is)

### 5.0 Delta vs Settings Manifest v1 (норматив)

Этот раздел — краткий “чек” расхождений между текущим as‑is и нормативом v1.

| Область | As-is | Норма v1 | Статус |
|---|---|---:|---:|
| Статусы фич | Есть локальные таблицы | Единая легенда статусов в спеках | PARTIAL |
| Формы (end-to-end) | Есть настройки/типы, интеграции зависят от блоков | Чёткий контракт: где schema vs overlays vs blocks | PARTIAL |
| Custom CSS per-block | Не стандартизировано | Не входит в v1 как обязательное | N/A |
| Breakpoints | `desktop/mobile` | `desktop/mobile` | SUPPORTED |

Ниже — список типовых ожиданий от современных билдера (Tilda/Webflow/Framer/Craftum‑класс), и текущий статус Nordic Builder.

| Ожидание (типичное) | Nordic Builder | Комментарий/где видно |
|---|---:|---|
| 3+ breakpoints (desktop/tablet/mobile) | NOT_SUPPORTED | В продуктовой модели редактора — `desktop/mobile`. Tablet встречается в proto‑страницах, но не как режим проекта. |
| Секции/символы (reusable sections) | NOT_SUPPORTED | Зафиксировано как продуктовый gap в аудит‑доке. |
| Коллаборация/история в облаке | NOT_SUPPORTED | Сейчас — local storage (есть undo/redo локально). |
| Полный Custom CSS per‑block/per‑element | PARTIAL | Есть глобальные вставки HTML/скриптов и page html; пер‑блочный CSS как стандарт не зафиксирован. |
| Визуальные interactions per‑element | PARTIAL | Есть глобальные reveal‑эффекты; полноценные interactions как в Webflow — не реализованы. |
| CMS/Collections | NOT_SUPPORTED | Отмечено как отдельный будущий трек. |

Источники для конкурентных gaps:
- [docs/reports/NORDIC_BUILDER_AUDIT_AND_ROADMAP_2026-03-02.md](../reports/NORDIC_BUILDER_AUDIT_AND_ROADMAP_2026-03-02.md)

---

## 6) Сравнение с конкурентами (только то, что уже зафиксировано в наших доках)

Сейчас в репозитории есть общий high‑level сравнение “Zero‑Block” с Webflow/Framer/Tilda (не про весь продукт и не про все настройки):
- [docs/architecture/ZERO_BLOCK_DOCS.md](../architecture/ZERO_BLOCK_DOCS.md)

Важно: это сравнение **не является** полным “Settings Manifest” конкурентов; оно годится как ориентир по направлениям.

---

## 7) Что нужно для Settings Manifest v1 (следующий шаг)

Рекомендуемая опора (уже сформулировано в проекте):
- стандарт структуры сайдбара: [docs/specs/SIDEBAR_STANDARD_SPEC.md](SIDEBAR_STANDARD_SPEC.md)
- roadmap по настройкам: [docs/plans/SETTINGS_UX_ROADMAP.md](../plans/SETTINGS_UX_ROADMAP.md)
- контракт сущностей: [docs/architecture/EDITOR_ENTITY_CONTRACT.md](../architecture/EDITOR_ENTITY_CONTRACT.md)

Минимальный итоговый “manifest v1” имеет смысл собрать как:
- **Site**: globalDesign + site settings (SEO/analytics/code/export)
- **Page**: seo + html inserts
- **Block**: layout + schema (content/layout tabs)
- **Element**: overrides + inline editing contract

Если надо — следующим патчем я сделаю отдельный документ `SETTINGS_MANIFEST_V1_SPEC.md` с формальным списком ключей, источников данных и правил приоритетов (tokens → schema → overrides).
