# Nordic Builder — Settings Manifest v1 (Spec)

Дата: 2026-03-04  
Статус: Draft

## 0) Назначение

Этот документ фиксирует **нормативный контракт** настроек в Nordic Builder:

- какие настройки существуют и на каких слоях (Site/Page/Block/Element);
- где они живут в данных (источники правды);
- как они попадают в UI (schema-driven sidebar, `Block.layout`, on-canvas overrides);
- правила приоритетов (что “побеждает” при конфликте);
- минимальный DoD для “совместимости с настройками”.

Документ предназначен как основа для:
- генератора блоков и чеклистов;
- строгой валидации (`validate-blocks --strict`);
- миграции блоков батчами по роадмапу.

Архитектурное описание (как это устроено в коде):
- [docs/architecture/SETTINGS_ARCHITECTURE.md](../architecture/SETTINGS_ARCHITECTURE.md)

## 1) Термины и слои

Нормативно выделяем 4 слоя:

1) Site / Canvas (проект)
   - `project.globalDesign` — design tokens, роли (style slots), эффекты.
   - `project.settings` — SEO/analytics/code/export/overlays/forms.

2) Page (страница)
   - `page.seo`, `page.html`.

3) Block (секция)
   - `block.data` — schema-driven контент/настройки блока.
   - `block.layout` — геометрия секции.
   - системные поля блока: `visible`, `anchor`, (опционально) `seo`.

4) Element (элементы блока)
   - inline editing (например `EditableText` для текста);
   - `data.overrides` — element overrides (desktop + mobile) по контракту сущностей.

Связанные нормативные документы:
- Стандарт сайдбара: [docs/specs/SIDEBAR_STANDARD_SPEC.md](SIDEBAR_STANDARD_SPEC.md)
- Roadmap настроек: [docs/plans/SETTINGS_UX_ROADMAP.md](../plans/SETTINGS_UX_ROADMAP.md)
- Контракт сущностей редактора: [docs/architecture/EDITOR_ENTITY_CONTRACT.md](../architecture/EDITOR_ENTITY_CONTRACT.md)
- Overrides + on-canvas: [ENTITY_CONTRACT.md](../../ENTITY_CONTRACT.md)

## 2) Источники правды (data model)

### 2.1 Site / Canvas

- `project.globalDesign`
  - tokens: colors, typography, spacing, radii;
  - roles/style slots;
  - эффекты: reveal-on-scroll, speed, surface transitions, shadows.

- `project.settings`
  - базовые: siteTitle/siteUrl/language/exportMode;
  - SEO: site defaults + page defaults;
  - analytics + verification;
  - code injection: head/body, deferScripts;
  - overlays registry;
  - forms (глобальные настройки и реестр).

### 2.2 Page

- `page.seo`: title/description/keywords/noindex/nofollow
- `page.html`: head/body

### 2.3 Block

- `block.visible`: если `false` — блок скрыт в рендере и в экспорте.
- `block.anchor`: применяется как `id` на корневом контейнере секции.
- `block.layout`: геометрия секции (padding, contentWidth, minHeight, mobile overrides).
- `block.data`: данные конкретного блока (по schema).

### 2.4 Element overrides (внутри `block.data`)

Нормативный контейнер: `block.data.overrides`.

Структура (desktop + mobile delta):
- `overrides.elements`: desktop overrides
- `overrides.elementsMobile`: mobile overrides (delta поверх desktop, reset через `null`)

Подробный контракт полей/kinds и правила merge/reset: [ENTITY_CONTRACT.md](../../ENTITY_CONTRACT.md)

## 3) Что куда должно попадать (UI контракт)

Нормативно есть три “канала” настроек:

### 3.1 Schema-driven sidebar (`block.data`)

- Используется для **контента** и **части дизайна блока**, если это модельно принадлежит блоку.
- Все schema поля обязаны быть размечены:
  - `tab: 'content' | 'layout'`
  - `section: 'background' | 'content' | 'media' | 'links' | 'other'`
  - `group: string`
  - `order: number`
  - (опционально) `advanced: true`

Источник стандарта: [docs/specs/SIDEBAR_STANDARD_SPEC.md](SIDEBAR_STANDARD_SPEC.md)

### 3.2 Block Layout (`block.layout`)

- Только **геометрия секции**: padding/minHeight/contentWidth/contentAlign + mobile overrides.
- Layout не должен менять смысловой контент (тексты/ссылки/списки).

### 3.3 On-canvas element overrides (`block.data.overrides`)

- Локальные стили отдельных элементов (типографика/цвет/радиус/паддинги/ссылка у кнопки).
- Доступ к overrides должен быть:
  - либо через панель overrides;
  - либо через on-canvas popover;
  - либо через оба (в зависимости от сценария).

## 4) Правила приоритетов (cascade)

Нормативная цель: настройки должны “складываться” предсказуемо.

### 4.1 Текст (значение)

- Источник текста = `block.data` (schema) с возможностью редактирования через `EditableText`.
- Если `EditableText` включён в блоке, он **обязан** иметь `onCommit`, иначе правки не являются частью модели данных.

### 4.2 Текст (стиль)

Приоритет стилей (снизу вверх):

1) Global Design (tokens/roles) — базовая визуальная система.
2) Block skin / schema “layout” поля (если блок их использует) — базовый стиль конкретного блока.
3) Element overrides (`overrides.elements` / `elementsMobile`) — локальные правки “на холсте”.
4) Inline rich-text стили (внутри самого HTML контента) — только те, что разрешены allowlist’ом, и должны быть максимально ограничены.

### 4.3 Кнопки и ссылки

Норматив:
- Если у элемента есть on-canvas override для ссылки (например `primaryButton.link`), он имеет приоритет над schema link.
- Если override link временно “пустой” по href, UI не должен сбрасывать выбранный `kind` (внешняя/внутренняя/файл).

### 4.4 Responsive

- `viewMode`: продуктовый режим редактора — `desktop | mobile`.
- Mobile overrides:
  - для layout: отдельные mobile поля (или CSS overrides при экспорте);
  - для element overrides: `elementsMobile` как delta поверх desktop.

## 5) Минимальный контракт “совместимый блок”

Блок считается совместимым с фундаментом настроек, если:

### 5.1 Schema / sidebar

- Все поля schema размечены по стандарту (`tab/section/group/order`, `advanced` где нужно).
- Canonical sections используются строго: `background/content/media/links/other`.

### 5.2 Layout

- Блок уважает `props.layout` (как минимум padding/contentWidth/minHeight).
- Блок не “зажимает” ширину дополнительно `max-w-*` поверх `layout.contentWidth`.

### 5.3 On-canvas / entities

- Ключевые элементы имеют стабильные override keys (`data-nb-override-key` или `dataNbOverrideKey`).
- Overrides читаются через `getElementOverridesMapByView(d.overrides, viewMode)`.

Canonical keys и правила именования: [ENTITY_CONTRACT.md](../../ENTITY_CONTRACT.md)

### 5.4 EditableText

- Любой редактируемый текст обязан использовать `EditableText` и иметь `miniToolbar`.
- Для rich-text должен быть включён sanitization (через общий util), а allowlist — единый.

## 6) Definition of Done (DoD)

Для изменений в блоках (любой блок в library):
- (рекомендуется) `npm run audit:blocks:ci -- --only <blockId>` (миграционный guardrail: section skin/alt/typography/surface preset)
- `npm run validate-blocks -- --only <blockId> --strict`
- `npm run build:check`
- `npm run smoke:previews -- --ids <blockId>` (если меняли рендер/Editor/UI)

Для изменений только в документации:
- DoD: отсутствуют битые ссылки на внутренние файлы; смысловые утверждения должны ссылаться на источники правды (код/спеки).

## 7) Связанный документ: As-is инвентарь

Фактическое состояние на текущий момент описано в:
- [docs/specs/SETTINGS_MANIFEST_AS_IS.md](SETTINGS_MANIFEST_AS_IS.md)
