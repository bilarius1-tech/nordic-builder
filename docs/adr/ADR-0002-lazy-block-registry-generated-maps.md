# ADR-0002: Lazy import for generated block meta/loaders (scaling to 300+ blocks)

Дата: 2026-02-27
Статус: accepted

## Контекст

- При росте библиотеки блоков до сотен блоков автосгенерённые реестры (`generatedBlockMeta.ts`, `generatedBlockLoaders.ts`) становятся заметным вкладом в стартовый JS.
- UI списка блоков чаще всего нуждается только в метаданных, а не в импорте самих блоков.

## Решение

- Сделать ленивую загрузку автосгенерённых карт в `frontend/src/core/BlockRegistry.ts`:
  - loaders и meta подтягиваются через `import()` по требованию
  - результаты кэшируются
  - `loadAllBlockMetas()` становится meta-first (получает список из meta, не тянет loaders)

## Альтернативы

- Оставить eager imports
  - Почему нет: ухудшает масштабирование (больше блоков → больше стартовый чанк).
- Отдельно генерировать “тонкий” индекс
  - Почему нет: больше усложнение генератора; lazy import решает проблему проще.

## Последствия

Плюсы:
- Улучшение time-to-interactive при большом количестве блоков.
- UI, которому нужны только метаданные, не платит за loaders.

Минусы / риски:
- Чуть более сложная логика `BlockRegistry` (асинхронные accessors, кэш).

Как проверить (DoD):
- `npm run build:check`
- Smoke: открыть галерею блоков и убедиться, что список грузится быстро и без ошибок.

Связанные материалы:
- `frontend/src/core/BlockRegistry.ts`
- `frontend/src/core/generated/generatedBlockMeta.ts`
- `frontend/src/core/generated/generatedBlockLoaders.ts`
