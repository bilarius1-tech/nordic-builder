# NEW BLOCK — Master Guide (Nordic Builder)

Этот документ — **короткая точка сборки**: канон процесса создания нового блока + ссылки на конкретные спеки/чеклисты.

Если нужен copy‑paste промт для ассистента: `docs/guides/NEW_BLOCK_PROMPT.md`.

---

## 1) Канонический путь (одна команда)

**Единственный правильный генератор:**

- Интерактивно: `npm run gen:block`
- Неинтерактивно (CI/скрипт):
  - `npm run gen:block -- --blockId=<blockId> --blockName="<blockName>" --category=<category> --template=<hero|cards|text>`

Опции:
- `--template=hero|cards|text` — задаёт **дефолтный набор элементов** (чекбоксы) и стартовую структуру.
- `--elements=title,subtitle,body,items,cta,media,kicker` — явный список элементов (перебивает template).
- `--no-regenRegistry` — не трогать автогенерацию реестра (если включили — потом прогоните `npm run gen:block-registry`).
- `--allow-new-category` или `NB_ALLOW_NEW_CATEGORY=1` — разрешить создание новой категории (патчит `blockCategories.ts` и `types/index.ts`).

Почему важно:
- Никаких `create-block`, `new:block` и ручной копипасты — это источник “зоопарка”.

---

## 2) Что создаёт генератор

Генератор создаёт папку блока в `frontend/src/blocks/<blockId>/` и базовые файлы:
- `index.ts` — `BlockDefinition` (id/category/name/description/tags/preview)
- `data.ts` — дефолтные данные
- `schema.ts` — schema-driven настройки
- `Editor.tsx` — рендер для редактора (inline-edit + media markers)
- `demo.ts` — быстрый демо-конфиг

Также создаётся placeholder превью:
- `fotos/screenshots/<blockId>.svg`

---

## 3) Sidebar Standard (обязательный контракт)

- Спека: `docs/specs/SIDEBAR_STANDARD_SPEC.md`
- Чеклист: `docs/checklists/NEW_BLOCK_CHECKLIST.md`

Минимум:
- Canonical секции в `schema.ts`: `background / content / media / links / other`
- Медиа (image/file/icon) — только в `media`
- Links/CTA/телефоны/почта — в `links`

---

## 4) Контракты редактора (коротко)

### Inline редактирование
- Используйте `EditableText` для коротких текстов.
- Inline-edit допускается только когда блок выделен.

### On-canvas overrides (popover)
- Ставьте `data-nb-override-key="<elementKey>"` на кликабельные элементы.
- Ключи должны совпадать 1:1 с `frontend/src/overrides/blockOverridesRegistry.ts`.

### Media picking (медиагалерея по клику)
- Ставьте `data-nb-media-kind` + `data-nb-media-path` на элемент-обёртку.
- Для массивов (repeater) путь должен включать индекс (например: `items.${idx}.icon`).

---

## 5) Проверки качества (Definition of Done)

Минимум перед PR/деплоем:
- `npm run validate-blocks -- --only <blockId> --strict --guardrails-strict`
- `npm run build:check`

Скриншоты:
- Реальный скрин: `npm run screenshots:auto -- --ids <blockId>`

---

## 6) Референсы (не изобретать заново)

- Эталонный блок (sidebar standard + медиа + overrides): `frontend/src/blocks/hero-reference-01/`
- Шаблоны генератора: `frontend/scripts/create-block/templates/*.hbs`
