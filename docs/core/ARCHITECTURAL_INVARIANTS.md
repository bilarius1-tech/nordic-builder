# Архитектурные инварианты (источник правды)

Этот документ фиксирует правила, которые должны оставаться истинными при добавлении фич и блоков. Если что‑то начинает их нарушать — это повод остановиться и перепроектировать.

## 1) Реестр блоков — единственный список блоков

- Единственный источник списка блоков — `BlockRegistry`.
- Любые галереи/категории/поиск/превью должны опираться на `BlockRegistry.loadAllBlocks()`.

См.: [frontend/src/core/BlockRegistry.ts](../../frontend/src/core/BlockRegistry.ts)

## 2) Экспортированный сайт не зависит от React

- Экспорт (ZIP/серверный) выдаёт **статические HTML/CSS/JS**.
- На экспортированном сайте нет React‑кода и нет состояния редактора.
- Любая интерактивность должна работать через контракт `data-nb-*` + runtime `site.js`.

Шаблон контракта интерактивов: [docs/architecture/INTERACTIVE_BLOCK_CONTRACT.md](../architecture/INTERACTIVE_BLOCK_CONTRACT.md)

См. гайд: [docs/guides/EXPORT.md](../guides/EXPORT.md)

## 3) Runtime экспортированного сайта — один источник правды

- Исходник runtime для экспортированного сайта: [scripts/export-runtime/site.js](../../scripts/export-runtime/site.js)
- Проверка синтаксиса/наличия ключевых инициализаторов: `npm run runtime:check` ([scripts/check-runtime.mjs](../../scripts/check-runtime.mjs))

## 4) Контракт ссылок единый

- Нормализация ссылок (internal/external/phone/email) делается централизованно.
- Блоки не должны изобретать собственные правила ссылок.

См.: [frontend/src/utils/linkContract.ts](../../frontend/src/utils/linkContract.ts)

## 5) Контракт проекта (.nordic) хранит только сериализуемое

- В `.nordic` хранится только то, что нужно для восстановления проекта.
- Вычисляемые/временные поля не сериализуются и вычищаются санитайзером.

См.: [docs/core/PROJECT_SERIALIZATION_POLICY.md](PROJECT_SERIALIZATION_POLICY.md), [frontend/src/utils/projectSerialization.ts](../../frontend/src/utils/projectSerialization.ts)

## 6) Overrides: elementKey — стабильный идентификатор; role — семантика (Phase 3)

- Desktop overrides: `data.overrides.elements[elementKey]`.
- Mobile overrides layer: `data.overrides.elementsMobile[elementKey]`.
  - В mobile viewMode эффективные overrides считаются как **overlay**: `effective = merge(desktop, mobile)`.
  - Это позволяет править стили отдельно для desktop/mobile без дублирования.
- `elementKey` — **стабильный ключ роли элемента внутри блока** (например: `title`, `subtitle`, `primaryButton`).
	- Этот ключ используется для on-canvas popover и сайдбара overrides.
	- Ключи не должны зависеть от CSS-классов, структуры DOM или текста.

Практический хелпер для блоков (Editor/Render):
- `getElementOverridesMapByView(data.overrides, props.viewMode)`

- `role` в registry overrides — **опциональная семантическая роль** для будущих Style Slots (Фаза 3).
	- `role` **не влияет** на текущую работу overrides.
	- `role` может повторяться у разных `elementKey` (например, `title` в разных блоках → `heading`).
	- Если `role` не задан — это валидно и означает «пока не размечено».

Минимальный словарь ролей (первый проход):
- `heading`
- `subheading`
- `body`
- `caption`
- `buttonPrimary`
- `buttonSecondary`

См.: [frontend/src/overrides/blockOverridesRegistry.ts](../../frontend/src/overrides/blockOverridesRegistry.ts)
