# Instant Builder Status

## Общий статус

**Instant Builder** — нативный компонент InstantCMS: конструктор шаблонов для того же сайта, где он установлен. Пользователь собирает макеты страниц с блоками, в блоки выводятся данные типов контента этой установки (новости, статьи, каталог и т.д.), сохранённый макет становится шаблоном для InstantCMS.

Компонент:
- даёт единый контракт данных для конструктора (типы контента этого сайта);
- работает в режимах `demo` (без реальных данных) и `instant_json_api` (данные с этой же установки);
- хранит и отдаёт шаблоны, слоты и виджеты как нативную схему CMS.

## Статусы этапов

Легенда статусов:
- <span style="color:#dc2626;"><strong>planned</strong></span> - запланировано
- <span style="color:#2563eb;"><strong>in_progress</strong></span> - в работе
- <span style="color:#16a34a;"><strong>done</strong></span> - готово

| Направление | Статус | Что сделано / что осталось |
| --- | --- | --- |
| Базовый frontend builder foundation | <span style="color:#16a34a;"><strong>done</strong></span> | В builder добавлены content binding, runtime resolution, schema-driven settings, pilot blocks и dev API layer. |
| Native component skeleton для InstantCMS | <span style="color:#16a34a;"><strong>done</strong></span> | Собран пакет `instant_builder` с manifest, controller, model, backend, actions, language files и demo data. |
| Registry и unified source layer | <span style="color:#16a34a;"><strong>done</strong></span> | Добавлены `registry.json`, `definitions`, `content_types`, `categories`, `query`, widget/schema payload. |
| Demo provider | <span style="color:#16a34a;"><strong>done</strong></span> | Компонент умеет работать без живого сайта через встроенный demo registry/data. |
| InstantCMS JSON API provider | <span style="color:#16a34a;"><strong>done</strong></span> | Интеграция с exact method names, JSON override для произвольных content types, диагностика. |
| Exact API method mapping | <span style="color:#16a34a;"><strong>done</strong></span> | Точная схема `contentTypeId -> content.get_items.{ctype}` / `content.get_categories.{ctype}`; override через form options и JSON custom methods. |
| Backend API diagnostics | <span style="color:#16a34a;"><strong>done</strong></span> | Есть JSON test action и human-friendly dashboard с таблицей статусов, methods, ошибок и сводкой по source-ам. |
| Component widgets | <span style="color:#16a34a;"><strong>done</strong></span> | Добавлены `source` и `template_slot`, а также отдельные installable widget packages. |
| Widget/schema contract | <span style="color:#16a34a;"><strong>done</strong></span> | Есть `widget-definitions.json`, `template-schema.json` и endpoint `instant_builder.widget_schema`. |
| Template schema persistence | <span style="color:#16a34a;"><strong>done</strong></span> | Добавлены `template_layouts`, `template_layout_save`, storage JSON и runtime-чтение slot configs в `template_slot`. |
| Builder template embedding в CMS | <span style="color:#16a34a;"><strong>done</strong></span> | Builder сохраняет страницу в native `template_layouts`, экспортирует `schema_block` slot items и читает их обратно в runtime `template_slot`. |
| Composable schema blocks runtime | <span style="color:#16a34a;"><strong>done</strong></span> | `template_slot` больше не привязан к 4 pilot block types: появился универсальный preset-based `schema_block` contract с back-compat для `builder_block`. |
| News preset block library | <span style="color:#16a34a;"><strong>done</strong></span> | Добавлены news-блоки `featured`, `timeline`, `compact`, которые публикуются как composable schema presets. |
| Production normalization расширенных сущностей | <span style="color:#dc2626;"><strong>planned</strong></span> | Следующие сущности: `users`, `reviews`, `cases`, `live_feed`, кастомные content types. |
| Backend editor UX для template schemas | <span style="color:#16a34a;"><strong>done</strong></span> | В backend добавлен native editor для `template_layouts`: редактирование slots/components, `schema_block`, `source`, JSON settings, live validation, component preview, slot-level/template-level preview, page chrome preview, page composer interactions (`select`, `jump`, `add component`, `duplicate/remove slot`, `slot reorder`, `component move/duplicate`, `slot item presets`, drag-and-drop reorder) и authoring-команды `create slot`, `edit slot meta`, `duplicate active area`. |
| Schema DSL composer foundation | <span style="color:#16a34a;"><strong>done</strong></span> | `schema_block` расширен до authoring-слоя с `schemaContract`, `DSL JSON` и `schema sections`, custom slot metadata теперь сохраняются в layout storage, slot/template preview получил schema validators, а runtime умеет рендерить generic DSL contracts alongside preset-based blocks. |
| Native schema authoring flow foundation | <span style="color:#16a34a;"><strong>done</strong></span> | В backend появился authoring snapshot для будущего builder handoff/import, а schema sections и slot meta уже проходят полный контур `editor -> preview -> runtime -> storage`. |
| Visual section composer foundation | <span style="color:#16a34a;"><strong>done</strong></span> | В backend editor добавлен UI поверх `Sections JSON`: sections/blocks tree, section presets, nested block actions и синхронизация с hidden JSON, preview и authoring snapshot. |
| Section library + snapshot handoff foundation | <span style="color:#16a34a;"><strong>done</strong></span> | Добавлены reusable section templates, richer nested contracts (`variant`, `wrapper`, `children`), section-level validators и import/export foundation для authoring snapshot между backend и будущим visual builder. |
| Builder canonical snapshot roundtrip | <span style="color:#16a34a;"><strong>done</strong></span> | Visual builder теперь понимает canonical snapshot format: умеет импортировать native InstantCMS schema в builder blocks с сохранением slot/schema metadata и публиковать страницу обратно в `template_layouts` без ручных промежуточных правок JSON. |
| Builder schema composer foundation | <span style="color:#16a34a;"><strong>done</strong></span> | В builder modal появился visual schema composer: slot order/meta/semantics, `add/remove slot`, component move between slots, `add/remove section`, section presets, block/nested `children` editing для `schema_block`, а manual/hybrid blocks теперь могут идти через `builder_block` roundtrip вместо простого skip. |
| Builder live schema preview | <span style="color:#16a34a;"><strong>done</strong></span> | В builder composer добавлен live data-aware preview рядом с authoring-деревом: preview активного slot-а обновляется от текущего snapshot на лету, тянет реальные данные через InstantCMS `query` для `source/schema_block`, показывает fallback при ошибке и содержит встроенный русский mini-manual для новичков. |
| Whole-page data-aware preview | <span style="color:#16a34a;"><strong>done</strong></span> | Preview показывает сразу все slot-ы template как почти настоящую страницу с реальными InstantCMS данными; клик по зоне фокусирует её в authoring без потери контекста; data fetch расширен на все slot-ы. |

## Что уже готово

- Нативный пакет `instantcms-packages/instant_builder`
- Installable widget packages:
  - `instant_builder_source_widget`
  - `instant_builder_template_slot_widget`
- API actions:
  - `instant_builder.definitions`
  - `instant_builder.content_types`
  - `instant_builder.categories`
  - `instant_builder.query`
  - `instant_builder.widget_schema`
- Provider mode:
  - `demo`
  - `instant_json_api`
- Базовые source сущности:
  - `news`
  - `articles`
  - `catalog`
  - `team`

## Фокус: довести до beta

**Готово для beta (done):**

1. **InstantCMS JSON API provider** — боевой режим с exact method names, JSON override для произвольных content types.
2. **Exact API method mapping** — `contentTypeId -> content.get_items.{ctype}` с override через form options и custom JSON.
3. **Beta install package** — скрипт `npm run instant:build-package` собирает `dist/instant_builder_beta.zip` для установки через панель InstantCMS.

**Запланировано после beta (planned), расширение позже:**

1. Production normalization расширенных сущностей: `users`, `reviews`, `cases`, `live_feed`, кастомные content types.
2. Переход от preset-based `schema_block` к более низкоуровневому composable schema DSL при сохранении обратной совместимости.
3. Расширенные источники и кастомные схемы маппинга.
4. Поддержка manual blocks и hybrid slot items в runtime.
5. Расширение builder import/publish на большее число schema contracts и richer layout semantics.
6. Развитие section library в полноценную reusable library с project-specific presets.
7. Доведение visual composer до полноценного backend <-> builder schema authoring flow.
