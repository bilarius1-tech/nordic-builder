# Документация Nordic Builder

Этот каталог — точка входа в документацию проекта.

## Core (актуально)

Если цель — не запутаться, начинайте отсюда:

- [AGENTS.md](../AGENTS.md) — логистика работы с агентом (как ставить задачи, шаблоны промптов, DoD).
- [docs/core/PROJECT_OVERVIEW.md](core/PROJECT_OVERVIEW.md) — что такое проект и где ключевой код.
- [docs/core/BLOCKS_FOUNDATION.md](core/BLOCKS_FOUNDATION.md) — быстрый фундамент по блокам (как создавать/валидировать/не ломать пресеты).
- [docs/guides/BLOCKS_AND_CATEGORIES.md](guides/BLOCKS_AND_CATEGORIES.md) — как добавлять блоки и категории.
- [docs/guides/NEW_BLOCK_PROMPT.md](guides/NEW_BLOCK_PROMPT.md) — copy‑paste промт для создания новых блоков по правилам.
- [docs/guides/HTML_TO_BLOCK_TZ.md](guides/HTML_TO_BLOCK_TZ.md) — единое ТЗ для конвертации HTML → Block (разметка editable/repeat/media/link/typo).
- [docs/guides/BLOCK_FOUNDATION_STANDARD.md](guides/BLOCK_FOUNDATION_STANDARD.md) — единый стандарт блоков: EditableText + on‑canvas + дизайн‑система (что обязательно/что нельзя).
- [docs/guides/BLOCK_CLASSES_AND_INTERACTIVITY.md](guides/BLOCK_CLASSES_AND_INTERACTIVITY.md) — классы блоков (static/runtime-widget/embed-app) для таблиц/калькуляторов/мини‑сервисов.
- [docs/guides/SAFE_BLOCK_WORKFLOW.md](guides/SAFE_BLOCK_WORKFLOW.md) — безопасный workflow: `gen:block:safe`, scoped staging по `blockId`, минимизация смешанных diff.
- [docs/guides/AGENT_GLOSSARY.md](guides/AGENT_GLOSSARY.md) — словарь терминов для общения с агентом: “сохранить проект”, “деплой”, overrides, экспорт и т.д.
- [docs/guides/PROTO_BLOCKS_WORKFLOW.md](guides/PROTO_BLOCKS_WORKFLOW.md) — PROTO‑витрина `/__proto`: 3 варианта → выбор → promote.
- [docs/templates/PROTO_HANDOFF_TEMPLATE.md](templates/PROTO_HANDOFF_TEMPLATE.md) — шаблон передачи между двумя агентами (дизайн → promote).
- [docs/handoffs/README.md](handoffs/README.md) — где хранить заполненные handoff‑контракты по protoId.
- [docs/blocks/BLOCKS_PLAYBOOK.md](blocks/BLOCKS_PLAYBOOK.md) — правила блоков, включая on-canvas overrides popover (раздел 2.9.1).
- [docs/guides/EXPORT.md](guides/EXPORT.md) — как устроен экспорт (включая ZIP export).
- [docs/guides/PERFORMANCE.md](guides/PERFORMANCE.md) — оптимизация скорости загрузки (ленивая аналитика, отложенные кастомные скрипты).
- [docs/guides/TYPOGRAPHY_FONTS.md](guides/TYPOGRAPHY_FONTS.md) — типографика, офлайн‑шрифты и опциональные онлайн‑шрифты (внешний источник).
- [docs/guides/ICONS.md](guides/ICONS.md) — система иконок (Lucide + SVG бренды), legacy совместимость.
- [docs/guides/COMMON_MISTAKES.md](guides/COMMON_MISTAKES.md) — частые ошибки и их причины.
- [docs/blocks/design-block-01.md](blocks/design-block-01.md) — дизайн-блок и его экспорт.

## Быстрый старт

- [README.md](../README.md) — запуск, команды, структура.
- [CHANGELOG.md](../CHANGELOG.md) — журнал изменений (что менялось и почему).

## Админка / интеграции

- [docs/admin/README.md](admin/README.md)
- [docs/admin/ADMIN_PANEL.md](admin/ADMIN_PANEL.md)
- Telegram лиды:
	- [docs/admin/telegram/TELEGRAM_FORMS_SETUP.md](admin/telegram/TELEGRAM_FORMS_SETUP.md)
	- [docs/admin/telegram/TELEGRAM_LEADS_FULL_MANUAL.md](admin/telegram/TELEGRAM_LEADS_FULL_MANUAL.md)

## Архитектура

- [docs/architecture/README.md](architecture/README.md) — индекс архитектуры (точка входа).
- [docs/architecture/SETTINGS_ARCHITECTURE.md](architecture/SETTINGS_ARCHITECTURE.md) — как устроены настройки: schema/layout/overrides/globalDesign.
- [docs/specs/SETTINGS_MANIFEST_AS_IS.md](specs/SETTINGS_MANIFEST_AS_IS.md) — инвентарь “что поддержано сейчас”.
- [docs/specs/SETTINGS_MANIFEST_V1_SPEC.md](specs/SETTINGS_MANIFEST_V1_SPEC.md) — нормативный контракт v1.
- [docs/specs/KEYS_MANIFEST_V1.md](specs/KEYS_MANIFEST_V1.md) — машиночитаемый контракт ключей (schema + canonical override keys).
- [docs/architecture/BLOCK_ARCHITECTURE.md](architecture/BLOCK_ARCHITECTURE.md) — общая архитектура блоков.
- [docs/architecture/UNIVERSAL_BLOCK_STRUCTURE.md](architecture/UNIVERSAL_BLOCK_STRUCTURE.md) — унифицированная структура блоков.
- [docs/architecture/SCHEMA_DRIVEN_ARCHITECTURE.md](architecture/SCHEMA_DRIVEN_ARCHITECTURE.md) — схема-ориентированная архитектура (schema-driven settings).
- [docs/architecture/OVERLAYS.md](architecture/OVERLAYS.md) — архитектура оверлеев (cookie-bar, popups, sticky CTA).
- [docs/architecture/TZ_UNIFIED_BLOCK_FOUNDATION.md](architecture/TZ_UNIFIED_BLOCK_FOUNDATION.md) — фундамент/ТЗ по унификации.
- [docs/EXPORT_IMPORT_ARCHITECTURE.md](EXPORT_IMPORT_ARCHITECTURE.md) — экспорт/импорт.

## Блоки

- [docs/BLOCKS.md](BLOCKS.md) — навигация по документации блоков.
- [docs/blocks/BLOCKS_PLAYBOOK.md](blocks/BLOCKS_PLAYBOOK.md) — правила создания/интеграции блоков.
- [docs/architecture/ZERO_BLOCK_DOCS.md](architecture/ZERO_BLOCK_DOCS.md) — заметки по "нулевому" блоку/базе.

## UX / состояние / заметки

- [docs/AUTO_SAVE_HISTORY.md](AUTO_SAVE_HISTORY.md)
- [docs/LOCALSTORAGE_FIX.md](LOCALSTORAGE_FIX.md)
- [docs/BUTTON_SYSTEM_UPDATE.md](BUTTON_SYSTEM_UPDATE.md)
- [docs/DESIGN_SYSTEM_IDEAS.md](DESIGN_SYSTEM_IDEAS.md)
- [docs/SESSION_2026-01-11.md](SESSION_2026-01-11.md)
- [docs/SESSION_2026-02-11.md](SESSION_2026-02-11.md)

## Планы

- [docs/plans/EDITOR_SETTINGS_UNIFICATION_PLAN.md](plans/EDITOR_SETTINGS_UNIFICATION_PLAN.md) — план унификации настроек редактора и перехода к PRO‑блокам.
- [docs/plans/BLOCKS_300_ROADMAP.md](plans/BLOCKS_300_ROADMAP.md) — стратегия/этапы: 300+ блоков без деградации + бесплатные шаблоны (marketplace).
- [docs/plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) — план улучшений по аудиту (P0–P3) + статусы.

## Отчёты

- [docs/reports/NORDIC_BUILDER_AUDIT_AND_ROADMAP_2026-03-02.md](reports/NORDIC_BUILDER_AUDIT_AND_ROADMAP_2026-03-02.md) — единый документ: срез архитектуры + UX + риски + roadmap 3 горизонта.
- [docs/reports/NORDIC_BUILDER_STATUS_BOARD_2026-03-02.md](reports/NORDIC_BUILDER_STATUS_BOARD_2026-03-02.md) — статус‑доска инициатив (🟥/🟦/🟩) + DoD.
- [docs/reports/BLOCKS_EDITABLE_FOUNDATION_AUDIT_2026-03-02.md](reports/BLOCKS_EDITABLE_FOUNDATION_AUDIT_2026-03-02.md) — автоотчёт по 46 блокам: EditableText/miniToolbar/якоря overrides (быстрая эвристика).

## Архив

Планы/отчёты/аналитика/релизы перенесены в архив, чтобы Core-доки оставались компактными:

- [docs/archive/README.md](archive/README.md)

Отдельно: исторические root-level .md (дубликаты) сложены в:

- [docs/archive/root-md/](archive/root-md/)

## Чеклисты

- [docs/checklists/ACCESSIBILITY_CHECKLIST.md](checklists/ACCESSIBILITY_CHECKLIST.md)
- [docs/checklists/NEW_BLOCK_CHECKLIST.md](checklists/NEW_BLOCK_CHECKLIST.md)
