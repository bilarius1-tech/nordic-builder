# Nordic Builder — аудит + roadmap (2026‑03‑02)

Цель документа: зафиксировать **фактический срез архитектуры**, **UX‑проблемы**, **риски/долги** и **roadmap на 3 горизонта** (включая стратегию templates и структуру развития библиотеки блоков) без переписывания кода.

Дата: 2026‑03‑02

Связанные документы:
- План улучшений из исходного аудита (P0–P3): [docs/plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md)
- Roadmap унификации настроек: [docs/plans/SETTINGS_UX_ROADMAP.md](../plans/SETTINGS_UX_ROADMAP.md)
- 90‑дневный план операционной стабилизации: [docs/plans/EXECUTION_PLAN_90D_2026-03-02.md](../plans/EXECUTION_PLAN_90D_2026-03-02.md)
- Триаж библиотеки блоков: [docs/plans/BLOCKS_TRIAGE.md](../plans/BLOCKS_TRIAGE.md)
- Список блоков по категориям: [docs/plans/BLOCKS_BY_CATEGORY.md](../plans/BLOCKS_BY_CATEGORY.md)
- Техдолг (исторически): [docs/reports/TECH_DEBT_BACKLOG_2026-01-24.md](TECH_DEBT_BACKLOG_2026-01-24.md)

---

## 1) Executive summary (что важно прямо сейчас)

1) **Фундамент правильный и масштабируемый**: единый реестр блоков + lazy‑load, schema‑driven сайдбар, контракт overrides и строгая валидация.
2) **Самый дорогой долг — “ручной слой” overrides**: большой монолитный реестр overrides и связанный генератор manifest через AST.
3) **Второй долг — дублирование layout‑логики** (contentWidth/paddings/minHeight) по блокам и хрупкий экспортный контракт mobile overrides.
4) **Экспортный контур уже сильный** (ZIP‑пайплайн, санитайз, responsive images, единый runtime), но требует “страховок” (инварианты + checks).
5) **Продуктовый gap vs Tilda/Webflow**: templates как продукт (галерея/инициализация проекта), реюз секций/символов, коллаборация/версии.
6) **Стратегия роста**: не “80+ блоков любой ценой”, а (а) золотой набор эталонов, (б) оси вариативности, (в) батч‑миграции на единый фундамент.

---

## 2) Архитектурный срез (по коду)

### 2.1 Блоки и реестр

Инварианты:
- Библиотека блоков подключается через generated loaders/meta; `BlockRegistry` — точка входа.
- Поддерживается fast‑path по метаданным для больших библиотек.

Код:
- Реестр блоков и загрузчики: `frontend/src/core/BlockRegistry.ts`
- Generated loaders/meta (источник списка блоков): `frontend/src/core/generatedBlockLoaders.ts` (generated)

Практический вывод:
- Для масштабирования до 300+ блоков важно держать `meta` (категории/теги/превью) качественным и валидируемым.

### 2.2 Schema‑driven sidebar settings

Инварианты:
- Сайдбар формируется из `schema.ts` блока.
- Канонические секции: `background / content / media / links / other`.

Код:
- UI панели: `frontend/src/components/SchemaBasedSettings.tsx`
- Арх‑описание: [docs/architecture/SCHEMA_DRIVEN_ARCHITECTURE.md](../architecture/SCHEMA_DRIVEN_ARCHITECTURE.md)

Практический вывод:
- Это сильная основа для “Templates” и для стандартизации блоков: если schema стабильна, панель предсказуема.

### 2.3 Overrides + on‑canvas редактирование

Инварианты:
- Overrides опираются на **стабильные ключи элементов** (`data-nb-override-key`) и `kind` (`text|button|surface`).
- Поддерживаются desktop/mobile overrides.

Код/контракт:
- Контракт: [ENTITY_CONTRACT.md](../../ENTITY_CONTRACT.md)
- Ручной реестр overrides: `frontend/src/overrides/blockOverridesRegistry.ts`
- Валидация/guardrails: `scripts/validate-blocks.mjs`
- Генерация manifest: `scripts/generate-overrides-manifest.mjs`

Практический вывод:
- Контракт хороший, но реализация реестра overrides сейчас “не масштабируется организационно” (конфликты, хрупкость, стоимость добавления/поддержки).

### 2.4 Design Tokens + Style Slots (роли)

Инварианты:
- Дизайн‑система выражается через CSS vars tokens.
- Роли (`heading/body/buttonPrimary/...`) — слой “глобального дизайна”, поверх которого могут накладываться element overrides.

Код:
- Tokens: `frontend/src/utils/designTokens.ts`
- Style slots: `frontend/src/utils/styleSlots.ts`
- Сведение роли + overrides: `frontend/src/blocks/_shared/resolveRoleElementStyle.ts`

Практический вывод:
- Это лучший путь к “темам” и “templates”: сначала стабилизировать роли на эталонных блоках, потом масштабировать.

### 2.5 Layout (editor + export)

Факт:
- Layout применяется в редакторе и отдельно в static export.
- В редакторе есть нормализация `vw → %` для корректного превью (из‑за панелей).
- В экспорте mobile overrides применяются CSS‑правилом к первому дочернему элементу блока.

Код:
- Editor canvas/layout: `frontend/src/components/Editor/Canvas.tsx`
- Export layout css overrides: `frontend/src/utils/renderPageStaticHtml.tsx`

Риск:
- Контракт `:first-child` ломается при добавлении лишних wrapper’ов.
- Дублирование вычислений layout внутри блоков увеличивает шанс регрессий.

### 2.6 Экспорт (ZIP + runtime)

Факт:
- Экспорт строится как статический HTML + единый runtime `site.js`.
- Есть санитайз и оптимизация изображений (webp/avif, srcset/picture).

Код:
- ZIP экспорт: `frontend/src/utils/siteZipExport.ts`
- Runtime hook: `frontend/src/runtime/siteRuntime.ts`
- Runtime source: `scripts/export-runtime/site.js`

Практический вывод:
- Экспортный контур — конкурентное преимущество; он должен быть “самопроверяемым” и максимально детерминированным.

### 2.7 Хранение проекта (persistence)

Факт:
- Базовое хранение — localStorage с миграциями.

Код:
- Persistence/migrations: `frontend/src/store/editor/persistence.ts`

Риск:
- Для “шаблонов” это плюс (быстро сделать presets), но для командной работы/версий/паблишинга нужен следующий уровень.

---

## 3) UX‑аудит (редактор и флоу)

### 3.1 Основные пользовательские сценарии

1) Выбрать блок → добавить на страницу
2) Быстро поправить текст/кнопку “на холсте”
3) Открыть сайдбар → докрутить фон/отступы/медиа/ссылки
4) Сохранить/экспортировать сайт

### 3.2 Что уже выправлено / движется системно

Источник: [docs/plans/SETTINGS_UX_ROADMAP.md](../plans/SETTINGS_UX_ROADMAP.md)
- Канонические секции в сайдбаре + сортировка + advanced.
- On‑canvas popover и якорение элементов (включая menu/footer).

### 3.3 Главные UX боли (приоритетно)

1) **Разный “порядок настроек” между блоками** (решается schema discipline + triage эталонов).
2) **Слишком много почти‑одинаковых блоков** → сложно выбрать; пользователь не понимает “правильный”.
3) **Нет templates как флоу первого дня**: пользователь начинает с пустого холста.
4) **Нет реюза секций** (Symbols/Reusable sections): копипаст блоков вместо повторного использования.

---

## 4) Риски и техдолг (что может тормозить рост)

### 4.1 Риск: overrides registry как монолит

Симптомы:
- Ручной реестр растёт и конфликтует.
- Manifest генерируется AST‑парсером исходника → хрупкость.

Где:
- `frontend/src/overrides/blockOverridesRegistry.ts`
- `scripts/generate-overrides-manifest.mjs`

Цена:
- Замедление добавления блоков и on‑canvas правок.

### 4.2 Риск: дублирование layout‑логики

Симптомы:
- Повторные вычисления `contentWidth/paddings/minHeight` по блокам.

Где:
- Блоки (множество), плюс `Canvas.tsx`, плюс `renderPageStaticHtml.tsx`.

Цена:
- Регрессии и “дорогие” изменения базовых правил.

### 4.3 Риск: richText foundation

Факт:
- Базовый inline editor использует подходы браузерного richText.

Цена:
- Технологический риск (не обязательно срочно), но нужен план “коридора миграции”, если цель — полноценный редактор текста.

### 4.4 Риск: single‑device storage

Факт:
- LocalStorage — быстрый старт.

Цена:
- Для B2B/командной работы нужен серверный слой (минимум: синк/бэкапы/версии).

---

## 5) Продуктовые gaps vs Tilda/Webflow (конкретно)

| Область | Сейчас | Gap | Что делать (по горизонту) |
|---|---|---|---|
| Templates | Есть много блоков, есть triage | Нет “выбрал шаблон → получил проект” | A/B: Templates MVP как project preset + каталог |
| Reuse | Копирование блоков | Нет Symbols/Reusable sections | C: reusable sections + версионирование |
| Breakpoints | Desktop/Mobile | Нет tablet | B: tablet breakpoint (если реально нужно рынку) |
| Collab/History | Локально | Нет командной работы | C: server storage + версия/история |
| CMS/Collections | В основном статично | Нет collections | Позже, отдельный трек |

---

## 6) Roadmap: 3 горизонта

### Горизонт A (0–4 недели): стабилизация + управляемость

Цель: убрать факторы, которые делают систему “хрупкой” при росте.

Инициативы (высокий ROI):
- Сократить и закрепить “золотой набор” блоков + triage как источник правды.
- Снизить ручной слой overrides (организационно и технически) без смены контракта.
- Зафиксировать и защитить layout/export инварианты.

DoD горизонта:
- `npm run build:check`
- `npm run validate-blocks:ci`

### Горизонт B (1–3 месяца): templates MVP + style‑slots как продукт

Цель: дать пользователю “быстрый старт” и усилить дизайн‑систему.

Инициативы:
- 3–5 стартовых templates как project presets (минимальный UI выбора).
- 1–2 эталонных блока полностью довести по style‑slots и on‑canvas.
- Tablet breakpoint — только если подтвердится спрос и не ломает экспорт.

DoD горизонта:
- `npm run build:check`
- `npm run smoke:previews -- --ids <targetBlockIds>` (список эталонов)

### Горизонт C (3–6 месяцев): рост до “платформы”

Цель: конкурировать с Tilda/Webflow по ключевым платформенным возможностям.

Инициативы:
- Reusable sections/Symbols.
- Server storage API (пилот) + версия/история.
- Template catalog / marketplace (если есть бизнес‑цель).

---

## 7) Стратегия templates system (минимум, который реально взлетит)

Рекомендованный baseline:
- **Template = Project preset** (шаблон — это сериализованный проект).

Почему это хорошо ложится на текущую архитектуру:
- Уже есть persistence + миграции: `frontend/src/store/editor/persistence.ts`.
- Блоки уже self‑contained: `schema.ts` + `getDefaultData()` + `Editor.tsx`.

MVP формат (идея, без фиксации API):
- `templateId`, `title`, `category/tags`, `preview`, `projectSnapshot`.

Правило совместимости:
- Templates используют тот же механизм миграций, что и обычные проекты.

---

## 8) Структура развития блоков (чтобы не раздувать зоопарк)

Ключевая идея: не плодить “похожие блоки”, а фиксировать **оси вариативности** внутри эталонов.

Опора:
- Список по категориям: [docs/plans/BLOCKS_BY_CATEGORY.md](../plans/BLOCKS_BY_CATEGORY.md)
- Триаж: [docs/plans/BLOCKS_TRIAGE.md](../plans/BLOCKS_TRIAGE.md)

Правила:
1) На категорию держим 1–3 эталона (KEEP/MIGRATE), остальное ARCHIVE/DELETE.
2) Новые блоки добавляем только если они открывают новый сценарий (а не “ещё один вариант сетки”).
3) Для новых блоков — строгий фундамент: schema секции, EditableText, link‑contract, roles/style‑slots.

---

## 9) Приложение: “что считать успехом” (KPI)

Операционные:
- 0 инцидентов потери WIP (следуем дисциплине checkpoint/safe git).
- 100% релизов с DoD: validate + build + smoke.

Продуктовые:
- Time‑to‑first‑page: шаблон → готовая страница < 10 минут.
- Снижение “времени выбора блока” (через triage + эталоны).

Технические:
- Снижение предупреждений `validate-blocks` на целевом наборе блоков.
- Стабильность экспортного runtime (нет поломок при релизах).
