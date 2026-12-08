# Safe Block Workflow

Цель: исключить смешанные diff при создании/правке блоков и сделать commit предсказуемым.

## 0) Почему иногда кажется, что «ничего не сохранилось»

В этом проекте почти всегда виновата одна из трёх причин:

1) **Файлы были `untracked` (`??`) и были удалены git-командой**
   - Новые блоки/скрипты/доки, которые вы создали, пока они не добавлены в git — это `??`.
   - Любая команда вроде `git clean -fd`, `git reset --hard`, `git switch/checkout` может **физически удалить** такие файлы.
   - Поэтому правило простое: если появились `??` — либо `git add` + commit, либо хотя бы `npm run wip:checkpoint`.

2) **Вы правили auto-generated файлы, а сборка их перезаписала**
   Некоторые файлы в репозитории генерируются скриптами и *должны* меняться при `build/validate`.
   Если править их руками — следующая сборка “откатит” ваши правки.

   Чаще всего перезаписываются:
   - `frontend/src/core/generatedBlockLoaders.ts` и `frontend/src/core/generatedBlockMeta.ts` (генератор: `npm run gen:block-registry`, вызывается в `prebuild`).
   - `frontend/src/core/generatedOverridesManifest.json` (генератор: `npm run gen:overrides-manifest`, вызывается внутри `npm run validate-blocks`).
   - `fotos/assets/nb-admin-state.json` (генератор: `scripts/sync-admin-state.mjs`, вызывается в `prebuild`).

   Правило: **эти файлы не редактируем руками** — меняем исходники (скрипты/данные), затем перегенерируем.

3) **Вы смотрите не в тот `worktree` / папку**
   Git-worktree — это отдельная папка с тем же репо, но *своими* файлами и своим состоянием.
   Если открыть в VS Code другую папку worktree — “вчерашние” правки будут выглядеть пропавшими.
   Быстрая проверка:
   - `git worktree list`
   - `git branch --show-current`
   - `git status --short`

## 1) Pre-flight

Перед стартом задачи:

1. Проверить, что index пуст:
   - `git diff --cached --name-only`
2. Проверить статус дерева:
   - `git status --short`

Если есть посторонние изменения — зафиксировать их отдельно или убрать в stash.

### Мини-правило на каждый час

Если работа ещё не готова к commit — делайте чекпоинт:

- `npm run wip:checkpoint -- --label wip`

Это сохраняет diff + staged + (опционально) архив `untracked`, чтобы ничего не потерять.

## 2) Безопасная генерация блока

Используйте:

- `npm run gen:block:safe -- --non-interactive --blockId=<blockId> --blockName="<blockName>" --category=<category> --template=<template>`

Что делает:
- Проверяет чистоту git-дерева перед запуском `gen:block`.
- Останавливает запуск при смешанном WIP.

Override (осознанно):
- `--allow-dirty`
- или `NB_ALLOW_DIRTY_BLOCK_GEN=1`

### Media pools (дефолтные локальные изображения)

Генератор автоматически назначает `mediaImage`/`mediaImageAlt` из локальных пулов:

- content (рандом): `/fotos/1.jpg` … `/fotos/10.jpg`
- team: `/fotos/our-team-01.jpg` … `/fotos/our-team-06.jpg`
- logos: `/fotos/placement-logos-01.svg` … `/fotos/placement-logos-05.svg`
- persona: `/human1.png` … `/human5.png`
- abstract: `/fotos/covers/cover-01.png` … `/fotos/covers/cover-05.png`

Правило:
- для `content` используется случайный выбор при генерации;
- для остальных пулов выбор стабилен относительно `blockId` (чтобы демо не «скакало» между перегенерациями).

## 3) Scoped staging по blockId

Проверка:
- `npm run block:scope:stage -- --id <blockId> --check`

Стадия только блока:
- `npm run block:scope:stage -- --id <blockId> --block-only`

Стадия блока + связанных реестров:
- `npm run block:scope:stage -- --id <blockId>`

## 4) Проверки DoD

Минимум для block/UI:

1. `npm run validate-blocks -- --only <blockId> --strict`
2. `npm run build:check`
3. `npm run smoke:previews -- --ids <blockId>`

## 5) Рекомендуемая схема коммитов

1. Commit #1: только `frontend/src/blocks/<blockId>/*`
2. Commit #2: только generated/registry файлы (если изменились)

Это упрощает review, rollback и снижает риск случайного захвата чужих изменений.
