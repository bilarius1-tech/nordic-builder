# Документация по блокам

## Основные документы

- [docs/core/BLOCKS_FOUNDATION.md](core/BLOCKS_FOUNDATION.md) — быстрый фундамент по блокам (10 минут на вкат).
- [docs/blocks/BLOCKS_PLAYBOOK.md](blocks/BLOCKS_PLAYBOOK.md) — как делать блоки: структура, data/schema, экспорт, интерактивы.
- [docs/guides/BLOCKS_AND_CATEGORIES.md](guides/BLOCKS_AND_CATEGORIES.md) — как добавлять блоки и категории в UI.
- [docs/architecture/BLOCK_ARCHITECTURE.md](architecture/BLOCK_ARCHITECTURE.md) — архитектурные принципы.
- [docs/architecture/UNIVERSAL_BLOCK_STRUCTURE.md](architecture/UNIVERSAL_BLOCK_STRUCTURE.md) — унифицированная структура блоков.

## Дизайн-блоки

- [docs/blocks/design-block-01.md](blocks/design-block-01.md) — устройство и экспорт design-block-01.
- [docs/blocks/sliders.md](blocks/sliders.md) — 6 слайдер-блоков (editorial/deck/coverflow/scroll/filmstrip/splitreveal), интерактив в редакторе и в экспорте.

## Библиотека блоков

- [blocks-library/hero-classic/README.md](../blocks-library/hero-classic/README.md) — пример документации блока из библиотеки.

## Как добавлять новую доку по блоку

1. Создать файл `docs/blocks/<block-type>.md`.
2. Добавить ссылку сюда и (при необходимости) в [docs/README.md](README.md).
3. Внутри описать: data-модель, schema/settings, рендер, экспорт, ограничения и частые ошибки.
