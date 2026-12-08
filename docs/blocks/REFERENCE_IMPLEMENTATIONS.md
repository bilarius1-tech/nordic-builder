# Reference implementations

Цель этого файла — дать один-единственный «эталон», на который можно равняться при создании/ревью новых блоков.

## 1) Эталонный hero/text editor

- `frontend/src/blocks/hero-reference-01/Editor.tsx`
  - показывает базовый паттерн: layout из `props.layout`, on-canvas overrides, роли (Style Slots), `stopNavInEditor`, CTA с `primaryButton/secondaryButton`.

## 2) Эталон генератора (source of truth для новых блоков)

- `frontend/scripts/create-block/templates/Editor.tsx.hbs`
- `frontend/scripts/create-block/templates/schema.ts.hbs`
- `frontend/scripts/create-block/templates/data.ts.hbs`

Если сомневаетесь «как правильно назвать override key / где читать overrides link / как делать CTA» — сначала смотрите сюда.

## 3) Контракт ключей

- `ENTITY_CONTRACT.md`
- `scripts/canonical-override-keys.json`

## 4) Инструменты

- Inventory: `npm run overrides:inventory` (генерирует docs/override-keys-inventory.md)
- Golden test генератора: `npm run test:gen:block`
