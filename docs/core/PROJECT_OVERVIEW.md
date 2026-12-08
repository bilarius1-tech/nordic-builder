# Nordic Builder — описание проекта (core)

Этот документ — короткое и актуальное описание того, **что такое Nordic Builder**, как он устроен и где лежит ключевой код.

## Что делает продукт

Nordic Builder — редактор-конструктор сайтов:

- пользователь собирает страницы из блоков
- редактирует контент и настройки
- экспортирует готовый сайт в статические файлы (HTML/CSS/JS), которые работают автономно

## Главные сущности

- **Project** — проект сайта (страницы, блоки, настройки, ассеты).
- **Page** — страница проекта.
- **Block** — секция страницы. Блок выбирается по `type` (например, `hero-magazine-12`).
- **BlockDefinition** — модуль блока в коде (метаданные, Editor/View, schema, defaults).
- **BlockRegistry** — единственный источник списка блоков: `frontend/src/core/BlockRegistry.ts`.

## Где что лежит

- Редактор (React): `frontend/`
- Реестр блоков: `frontend/src/core/BlockRegistry.ts`
- UI галереи/категорий блоков: `frontend/src/components/Sidebar/Sidebar.tsx`
- Экспорт: см. [docs/guides/EXPORT.md](../guides/EXPORT.md)
- Дизайн-блок: см. [docs/blocks/design-block-01.md](../blocks/design-block-01.md)

## Как блоки попадают в UI

1. Блок добавляется в `BLOCK_LOADERS` в `frontend/src/core/BlockRegistry.ts`.
2. У блока должен быть `id`, `name`, `category`, `description`.
3. UI (Sidebar/галерея) делает `loadAllBlocks()` и группирует по `category`.

## Принцип “один источник правды”

Чтобы не путаться:

- список блоков считается **только** из `BLOCK_LOADERS`
- любые списки/галереи/превью должны опираться на `BlockRegistry.loadAllBlocks()`

Полный список “инвариантов” (что нельзя ломать при развитии): [docs/core/ARCHITECTURAL_INVARIANTS.md](ARCHITECTURAL_INVARIANTS.md)

## Документация (куда смотреть)

- Практика по блокам и категориям: [docs/guides/BLOCKS_AND_CATEGORIES.md](../guides/BLOCKS_AND_CATEGORIES.md)
- Экспорт и runtime: [docs/guides/EXPORT.md](../guides/EXPORT.md)
- Контракт проекта (.nordic): [docs/core/PROJECT_SERIALIZATION_POLICY.md](PROJECT_SERIALIZATION_POLICY.md)
- Частые ошибки: [docs/guides/COMMON_MISTAKES.md](../guides/COMMON_MISTAKES.md)
- Design block 01: [docs/blocks/design-block-01.md](../blocks/design-block-01.md)
