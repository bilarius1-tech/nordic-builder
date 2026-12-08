# CURRENT_CONTEXT

Короткий «срез» проекта, чтобы быстро восстановить контекст перед новой задачей.

## Сейчас (2026-03-06)

- Help Center (публичная справка для пользователей):
  - Разнесли тему «Экспорт и SEO» на 2 статьи: «Экспорт» и «SEO + prerender», а `/help/export-seo` оставили как переходник (не ломаем старые ссылки).
  - Добавили категорию/страницу «Быстрый старт» (максимально простой язык для нетехнических пользователей), со ссылками только на внутренние help-страницы.
  - Prerender help-страниц генерирует webroot-артефакты в `/help/` (не хранить в git).
  - Деплой прогоняет prerender (в последнем деплое: 28 маршрутов) и делает backup в `deploy-backups/`.

- GitHub / переносимость:
  - Актуальное состояние проекта теперь в `main` (слито из `wip/save-20260302-minitoolbar` и запушено в GitHub).
  - Добавлен тег-снимок: `snapshot-2026-03-04`.
  - Сделаны оффлайн-архивы для переноса/восстановления:
    - `project-backups/nordic-builder-git-20260304-192456.bundle` (полная история git)
    - `project-backups/nordic-builder-src-20260304-192456.tar.gz` (исходники tracked)
    - `project-backups/SHA256SUMS-20260304-192456.txt`

- Инцидент nginx 403 (прод):
  - Причина: vhost nginx использует `root .../dist`, а `dist/index.html` отсутствовал → `403 Forbidden` на `/`.
  - Фикс: восстановить сборку: `npm run build` (или `npm run deploy`).
  - Пометка добавлена в `AGENTS.md`, чтобы не повторять.

- Закрыт кейс “в некоторых блоках inline-редактирование не сохраняется”:
  - В `hero-portfolio-01` добавлены `onCommit` для всех `EditableText`, чтобы изменения уходили в `onUpdate`, а не оставались только в DOM.
    - Ключевой файл: `frontend/src/blocks/hero-portfolio-01/Editor.tsx`.
- Убрали постоянный шум guardrails про untracked папки:
  - Пререндеренные SEO-роуты и прототипы (`/karta-saita/`, `/konstruktor-saitov/`, и т.п.) — это webroot артефакты деплоя (см. `scripts/deploy.sh`) и не должны жить в git.
  - Добавлены в `.gitignore`.
- Важно помнить: `validate-blocks` (editable-foundation) проверяет `<EditableText ...>` через AST-анализ JSX.
  - Если `EditableText` включён (`enabled`), у него должен быть `onCommit` или `onCommitHtml`, иначе правки останутся только в DOM и потеряются при ререндере.

- Зафиксировали «машиночитаемый контракт ключей» как единый source-of-truth:
  - Добавлен JSON-манифест: `scripts/keys-manifest.v1.json`.
  - `validate-blocks` читает ключевые правила/пути из манифеста (allowed sections, reserved schema keys, путь к canonical override keys).
  - Спека генерируется из манифеста: `docs/specs/KEYS_MANIFEST_V1.md`.
  - Добавлены скрипты: `npm run gen:keys-manifest-docs` и `npm run check:keys-manifest-docs`.

- Проверки для уверенности:
  - `npm run check:keys-manifest-docs`
  - `npm run validate-blocks -- --only hero-portfolio-01 --strict`
  - `npm run build:check`
  - (если про блок) `npm run smoke:previews -- --ids <blockId>`

- Важно про pre-push проверки:
  - Fast-mode `check:prepush` теперь пропускает валидацию удалённых блоков (если в diff попали удаления папок блоков) — чтобы push не падал на `validate-blocks --only <deleted>`.

- Подключили MCP Figma end-to-end (Figma Plugin ↔ WebSocket ↔ MCP tools):
  - Поднят `ai-figma-mcp` с WebSocket на `3055` (важно: `FIGMA_WEBSOCKET_HOST=0.0.0.0`, иначе доступ только с localhost).
  - Успешно сделали `join_channel` (канал: `k21450ki`) и получили данные из Figma через MCP (`get_document_info`, `get_node_info`).
  - Проверочная нода: `Hero-dark` (`3006:3700`) — читается, размеры и стили доступны.

- План на завтра:
  - Сначала оформить «справку/манифест» по правилам верстки блоков из Figma в Nordic Builder: что считаем “плашкой/surface”, какие минимальные настройки у блока/медиа/кнопок, какие инварианты не нарушаем.
  - После фиксации манифеста — приступать к верстке блоков по Figma (точные отступы/размеры/стили берём через MCP).

- Экспорт сайта (ZIP) — убрали остатки платформенного prerender в body при экспорте из интерфейса:
  - Причина: в браузерном экспорте `siteZipExport.ts` подмена `#root` делалась regex’ом, который мог остановиться на первом `</div>` и оставить хвост HTML ниже.
  - Фикс: безопасная замена содержимого `#root` с балансировкой вложенных `<div>` (применено и для обычных страниц, и для `404.html`).
  - Важно: у проекта два пайплайна экспорта (node/CLI и browser/UI) — исправление нужно держать синхронным в обоих.

## Инварианты (часто ломают)

- Schema контракт:
  - `tab`: только `content | layout`
  - `section`: только `background | content | media | links | other`
- Любой текст в блоках: через `<EditableText miniToolbar />`.
- CTA-кнопки: `global-button` (и при необходимости `global-button--secondary`).
- Layout: блок уважает `props.layout`; не зажимать `max-w-*` поверх `layout.contentWidth`.
- Быстрые правки: учитывать формат `overrides` и desktop/mobile merge (см. `ENTITY_CONTRACT.md`).

## Где смотреть

- Контракт overrides/keys: `ENTITY_CONTRACT.md`
- Журнал по дням: `docs/DEVLOG.md` и monthly logs в `docs/devlog/`
- Арх-решения: `docs/adr/README.md`
