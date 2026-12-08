# ADR-0001: Entity Contract v1 (overrides + on-canvas quick edits)

Дата: 2026-02-27
Статус: accepted

## Контекст

- В библиотеке блоков много вариаций, и без контракта “сущностей” быстрые правки расползаются: одинаковые элементы получают разные override keys/поля и ведут себя непредсказуемо.
- Нужно, чтобы Global Design (“Роли”) и on-canvas overrides работали одинаково во всех блоках.
- Требование: строгая валидация новых блоков (canonical keys, единые kinds и поля) + поддержка desktop/mobile overrides.

## Решение

- Зафиксировать контракт сущностей в [ENTITY_CONTRACT.md](../../ENTITY_CONTRACT.md).
- Поддерживаемые kinds: `text | button | surface`.
- Канонические override keys и legacy aliases — в `scripts/canonical-override-keys.json`.
- Desktop/mobile overrides живут в `data.overrides.elements` и `data.overrides.elementsMobile`, применяются через общий резолвер `getElementOverridesMapByView(...)`.
- Сброс полей/элементов на mobile выполняется через `null` (reset semantics).

## Альтернативы

- “Каждый блок сам по себе” (без контракта)
  - Почему нет: быстрые правки становятся непредсказуемыми, валидатор не может обеспечить качество библиотеки.
- Ввести много новых kinds (`icon`, `media`, …) сразу
  - Почему нет: резко усложняет UI/валидатор/резолверы без доказанной необходимости.

## Последствия

Плюсы:
- Единые ожидания по quick edits для текстов/кнопок/поверхностей.
- Упрощение разработки новых блоков и рефакторинга старых.
- Возможность строгих quality gates для новых блоков.

Минусы / риски:
- Требует дисциплины: новые keys должны добавляться через canonical-конфиг и документ.
- Миграции старых блоков займут время (нужно постепенно убирать legacy).

Как проверить (DoD):
- `npm run validate-blocks -- --only <blockId> --strict`
- `npm run build:check`

Связанные материалы:
- [ENTITY_CONTRACT.md](../../ENTITY_CONTRACT.md)
- `scripts/canonical-override-keys.json`
- `frontend/src/overrides/blockOverridesRegistry.ts`
- `frontend/src/blocks/_shared/elementOverrideStyles.ts`
- `frontend/src/components/Overrides/InlineElementOverridesPopover.tsx`
