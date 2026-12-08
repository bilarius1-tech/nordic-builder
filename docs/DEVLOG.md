# DEVLOG (журнал разработки)

Назначение: коротко фиксировать, что и зачем меняли (по дням), чтобы через месяц можно было быстро восстановить контекст.

Правила:
- Пишем 5–15 строк на день.
- Фокус на «что сделали / почему / как проверить / что дальше».
- Ссылки на файлы/папки/скрипты — приветствуются.
- Это не заменяет CHANGELOG: CHANGELOG — для релизных изменений, DEVLOG — для рабочего контекста.
- Start-of-day: перед новой задачей прочитать последние 1–2 записи DEVLOG и свежие ADR из `docs/adr/`.

---

## 2026-02-27

Сделано:
- Обновлён контракт сущностей/overrides: [ENTITY_CONTRACT.md](../ENTITY_CONTRACT.md) (термины, desktop/mobile merge, актуальные поля `bgOpacity`, `shadow`, `mediaFit`, примеры, migration guide).
- Улучшено масштабирование реестра блоков: `frontend/src/core/BlockRegistry.ts` теперь лениво импортирует автосгенерённые `generatedBlockMeta`/`generatedBlockLoaders` (уменьшает eager‑нагрузку при росте до 300+ блоков).
- Добавлен каркас документации для “контекста разработки”:
	- [docs/DEVLOG.md](DEVLOG.md)
	- [docs/adr/README.md](adr/README.md) + [docs/adr/ADR_TEMPLATE.md](adr/ADR_TEMPLATE.md)

Почему:
- Чтобы быстрые правки были предсказуемыми и одинаковыми между блоками (единые keys/kinds/поля).
- Чтобы рост библиотеки блоков не раздувал стартовый JS (meta/loaders должны загружаться по требованию).

Как проверить:
- Валидация блоков (строго) на любом новом/изменённом блоке: `npm run validate-blocks -- --only <blockId> --strict`.
- Полный пайплайн: `npm run build:check`.

Дальше:
- Если появятся новые canonical override keys — добавить в `scripts/canonical-override-keys.json` + обновить [ENTITY_CONTRACT.md](../ENTITY_CONTRACT.md).
- По мере накопления решений уровня архитектуры — оформлять ADR в `docs/adr/`.

---

## 2026-03-02

Сделано:
- Добавлен безопасный генератор блока: `scripts/gen-block-safe.mjs` + npm-скрипт `gen:block:safe`.
- Добавлен scoped staging по `blockId`: `scripts/stage-block-scope.mjs` + npm-скрипт `block:scope:stage`.
- Добавлена команда preview-smoke в scripts: `smoke:previews`.
- Зафиксирован процесс в доках:
	- [AGENTS.md](../AGENTS.md) (разделы `3.1` / `3.1.1`),
	- [docs/guides/SAFE_BLOCK_WORKFLOW.md](guides/SAFE_BLOCK_WORKFLOW.md),
	- [docs/README.md](README.md).

Почему:
- Чтобы избежать смешанных diff и случайного захвата чужих изменений при работе с блоками.
- Чтобы сделать путь `создание → staging → проверка` воспроизводимым для любого агента.

Как проверить:
- `npm run gen:block:safe -- --help`
- `npm run block:scope:stage -- --id about-team-spread-01 --check --allow-staged`
- `npm run validate-blocks -- --only about-team-spread-01 --strict`

Дальше:
- Для новых block/UI задач использовать `gen:block:safe` по умолчанию.
- Перед коммитом всегда прогонять scoped-check (`block:scope:stage --check`) и DoD-команды.

- Генератор блоков получил media foundation:
	- централизованные локальные image pools,
	- автоподбор `mediaImage`/`mediaImageAlt` по семантике `blockId/category/template`,
	- рандом только для content-пула (`/fotos/1.jpg`…`/fotos/10.jpg`),
	- стабильный выбор для team/logos/persona/abstract.

---

## 2026-03-03

Сделано:
- Починен сброс выбранного шрифта (font-family) в rich-text после F5: санитайзер больше не вырезает `font-family` из `span[style]` (остаётся вместе с `color`).
	- Файл: `frontend/src/utils/richText.ts`.
- Починен кейс: в «Типографика» токен сохраняется, но на холсте после F5 остаётся fallback на Inter (для bundled self-hosted шрифтов вроде `Unbounded`).
	- Причина: loader на канвасе пропускал семейства из built-in каталога.
	- Файл: `frontend/src/utils/useGlobalDesign.ts`.

Почему:
- При сохранении rich-text HTML `font-family` удалялся санитайзером, поэтому после перезагрузки страница возвращалась к базовому Inter, при этом “жирность” могла сохраняться через `<strong>`.
- `Unbounded` (и часть других семейств) одновременно находится в built-in списке (для UI) и в bundled manifest (self-hosted под `/assets/fonts/...`). Если не подгрузить CSS на канвасе — браузер корректно падает в fallback.

Как проверить:
- В редакторе выбрать `font-family` для rich-text (через mini-toolbar), обновить страницу (F5) и убедиться, что шрифт не откатывается на Inter.
- В «Типографика» выбрать `Unbounded`, обновить страницу (F5) и убедиться, что на холсте применяется `Unbounded`, а не fallback.
- Тех. проверки: `npm run build:check`.

Дальше:
- Если появятся новые требуемые inline-стили (например, `text-decoration`), добавлять их только с такой же строгой валидацией в санитайзере.
