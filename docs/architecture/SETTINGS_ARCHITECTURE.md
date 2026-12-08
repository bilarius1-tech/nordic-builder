# Архитектура настроек (Settings) — Nordic Builder

Дата: 2026-03-04  
Статус: Draft

## 0) Зачем этот документ

Это архитектурное описание того, **как** работают настройки в Nordic Builder:

- слои настроек (Site/Page/Block/Element);
- где лежат данные и какие есть “источники правды”;
- как настройки попадают в UI;
- приоритеты (каскад) и типовые конфликты;
- какие автоматические проверки защищают контракт.

Нормативные документы:
- Manifest (as-is): [docs/specs/SETTINGS_MANIFEST_AS_IS.md](../specs/SETTINGS_MANIFEST_AS_IS.md)
- Manifest v1 (spec): [docs/specs/SETTINGS_MANIFEST_V1_SPEC.md](../specs/SETTINGS_MANIFEST_V1_SPEC.md)
- Sidebar standard: [docs/specs/SIDEBAR_STANDARD_SPEC.md](../specs/SIDEBAR_STANDARD_SPEC.md)
- Entity contract (overrides): [ENTITY_CONTRACT.md](../../ENTITY_CONTRACT.md)

## 1) Слои настроек и данные

В Nordic Builder есть 4 слоя, и они **намеренно разделены**:

### 1.1 Site / Canvas

- `project.globalDesign`
  - tokens (цвета/типографика/spacing/radii)
  - роли (style slots)
  - эффекты (reveal/скорость/поверхности/тени)

- `project.settings`
  - site meta (title/url/lang/exportMode)
  - SEO defaults, analytics, verification
  - code injection (head/body)
  - overlays, forms

### 1.2 Page

- `page.seo` — SEO только для страницы
- `page.html` — head/body вставки только для страницы

### 1.3 Block

- `block.data` — schema-driven контент и часть дизайна (вкладки `content/layout`)
- `block.layout` — геометрия секции (padding/contentWidth/minHeight + mobile overrides)
- системные поля:
  - `block.visible`
  - `block.anchor`

### 1.4 Element

- inline editing (например `EditableText`) — редактирует значения из `block.data`
- element overrides — локальные стили в `block.data.overrides` (desktop + mobile)

## 2) Каналы настроек (UI)

В UI это проявляется как 3 канала:

1) Schema-driven сайдбар (строится из `schema.ts` конкретного блока)
2) Layout панель (из `block.layout`)
3) On-canvas overrides (popover/панель overrides; данные в `overrides.elements/elementsMobile`)

Ключевой принцип: **сайдбар не должен подменять on-canvas**, и наоборот.

- “Контент” и “смысл” блока — это schema (`block.data`).
- “Геометрия секции” — это `block.layout`.
- “Локальные стили конкретного элемента” — это element overrides.

## 3) Каскад (приоритеты) и конфликты

### 3.1 Приоритет стилей (общий)

Снизу вверх:

1) Global Design (tokens/roles)
2) Block skin / schema-layout (если блок использует)
3) Element overrides (desktop/mobile)
4) Inline rich-text стили (ограниченные allowlist’ом)

### 3.2 Типовые конфликты и правила

- Conflict: schema link vs override link
  - правило: override link имеет приоритет, если задан
  - UX правило: выбранный `kind` ссылки не должен сбрасываться при временно пустом href

- Conflict: desktop vs mobile overrides
  - правило: `elementsMobile` — delta поверх desktop
  - reset конкретного поля: `null`

- Conflict: layout mobile vs runtime
  - правило: для экспорта могут генерироваться CSS overrides для small viewport

## 4) Экспорт (почему это важно)

Экспорт и prerender должны быть детерминированными:

- `block.visible === false` → блок не рендерится
- `block.anchor` → превращается в `id="..."` корневой секции
- mobile layout overrides → должны быть применимы без JS (через CSS)

## 5) Автоматические guardrails (меньше ошибок)

### 5.1 Валидация блоков

Команда:
- `npm run validate-blocks -- --only <blockId> --strict`

Что защищает (в частности):
- schema metadata (tab/section/order)
- guardrails по design system
- editable-foundation (miniToolbar, override key, запрет raw contentEditable)
- критичный кейс: `EditableText enabled=...` без `onCommit/onCommitHtml`

### 5.2 Аудиты (опционально, для миграции)

- `npm run audit:blocks:ci -- --only <blockId>`
  - section skin, alt, typography desktop/mobile, surface preset

## 6) Где смотреть в коде

- Schema-driven UI: [frontend/src/components/SchemaBasedSettings.tsx](../../frontend/src/components/SchemaBasedSettings.tsx)
- Overrides UI:
  - [frontend/src/components/Overrides/InlineElementOverridesPopover.tsx](../../frontend/src/components/Overrides/InlineElementOverridesPopover.tsx)
  - [frontend/src/components/Overrides/ElementOverridesPanel.tsx](../../frontend/src/components/Overrides/ElementOverridesPanel.tsx)
- Overrides apply/merge: [frontend/src/blocks/_shared/elementOverrideStyles.ts](../../frontend/src/blocks/_shared/elementOverrideStyles.ts)
- GlobalDesign apply: [frontend/src/utils/useGlobalDesign.ts](../../frontend/src/utils/useGlobalDesign.ts)
- Static HTML render/export: [frontend/src/utils/renderPageStaticHtml.tsx](../../frontend/src/utils/renderPageStaticHtml.tsx)
