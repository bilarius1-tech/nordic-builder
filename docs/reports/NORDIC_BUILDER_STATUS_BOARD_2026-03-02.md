# Nordic Builder — статус‑доска (2026‑03‑02)

Назначение: единая “доска” статусов по инициативам (планы, работы, сделано) со ссылками на источники и Definition of Done.

Легенда:
- 🟥 запланировано
- 🟦 в работе
- 🟩 сделано

Сводка (на дату документа):
- 🟩 сделано: 5
- 🟦 в работе: 2
- 🟥 запланировано: 17

Связанные документы:
- Аудит + roadmap: [docs/reports/NORDIC_BUILDER_AUDIT_AND_ROADMAP_2026-03-02.md](NORDIC_BUILDER_AUDIT_AND_ROADMAP_2026-03-02.md)
- План улучшений (P0–P3): [docs/plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md)
- Roadmap по UX настроек: [docs/plans/SETTINGS_UX_ROADMAP.md](../plans/SETTINGS_UX_ROADMAP.md)
- План выполнения на 90 дней: [docs/plans/EXECUTION_PLAN_90D_2026-03-02.md](../plans/EXECUTION_PLAN_90D_2026-03-02.md)
- Триаж блоков: [docs/plans/BLOCKS_TRIAGE.md](../plans/BLOCKS_TRIAGE.md)
- Аудит 46 блоков на Editable foundation (эвристика): [docs/reports/BLOCKS_EDITABLE_FOUNDATION_AUDIT_2026-03-02.md](BLOCKS_EDITABLE_FOUNDATION_AUDIT_2026-03-02.md)

---

## DoD (общий для block/UI задач)

Минимум:
- `npm run validate-blocks -- --only <blockId> --strict`
- `npm run build:check`
- `npm run smoke:previews -- --ids <blockId>`

Для “пакетных” инициатив:
- `npm run validate-blocks:ci`
- `npm run build:check`

---

## 1) Статусы по трекам

| Трек | Инициатива | По‑простому | Статус | Цель/окно | Источник | DoD |
|---|---|---|---|---|---|---|
| Docs/Strategy | Аудит + roadmap оформлен | Появился единый “план игры”: что важнее и в каком порядке делать. | 🟩 | 2026‑03‑02 | [NORDIC_BUILDER_AUDIT_AND_ROADMAP_2026-03-02.md](NORDIC_BUILDER_AUDIT_AND_ROADMAP_2026-03-02.md) | — |
| Ops | 90‑дневная дисциплина (checkpoint/safe git/smoke) | Чтобы ничего не терялось и релизы были предсказуемыми. | 🟩 | март‑май | [EXECUTION_PLAN_90D_2026-03-02.md](../plans/EXECUTION_PLAN_90D_2026-03-02.md) | build:check + validate-blocks:ci |
| Blocks | Триаж библиотеки (итерация 1) | Оставили нужные блоки, лишнее перестали тянуть и поддерживать. | 🟩 | 2026‑03‑02 | [BLOCKS_TRIAGE.md](../plans/BLOCKS_TRIAGE.md) | build:check + validate-blocks:ci |
| Sidebar UX | Канон секций/порядок/advanced | Настройки везде в одинаковом порядке, меньше хаоса. | 🟩 | фев‑март | [SETTINGS_UX_ROADMAP.md](../plans/SETTINGS_UX_ROADMAP.md) | build:check |
| Editor UX | On‑canvas popover + якорение элементов | Текст и кнопки правятся прямо на макете, не “ищем в настройках”. | 🟩 | фев‑март | [SETTINGS_UX_ROADMAP.md](../plans/SETTINGS_UX_ROADMAP.md) | smoke:previews |
| Blocks Foundation | `<BlockContainer>` HOC (убрать дубли layout) | Один общий “контейнер блока”, чтобы ширина/отступы всегда работали одинаково. | 🟦 | P0 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | build:check + validate-blocks:ci |
| Overrides | Auto‑discovery overrides из schema (снижение ручного реестра) | Быстрые правки подключаются автоматически, без ручного списка “что где редактируется”. | 🟦 | P0 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | validate-blocks:ci |
| Editor UX | Drag‑and‑drop блоков (dnd-kit) | Блоки можно перетаскивать мышкой вверх/вниз. | 🟥 | P0 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | smoke:previews |
| Blocks | +5 критичных блоков (features/text/testimonials) | Добавить базовые секции, чтобы собирать типовые страницы без костылей. | 🟥 | P0 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | validate-blocks --only + build:check |
| Export | Минификация runtime | Экспортированный сайт будет загружаться быстрее. | 🟥 | P0 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | build:check |
| Templates | 3–5 стартовых page templates (JSON + UI) | “Старт с шаблона”: выбрал вариант — сразу получил готовую страницу для правок. | 🟥 | P1 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | build:check + smoke templates |
| Export | React SSR для экспорта (пилот) | Экспорт станет более предсказуемым для сложных блоков (меньше сюрпризов). | 🟥 | P1 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | экспорт + smoke |
| Editor UX | TipTap интеграция в EditableText | Редактирование текста станет удобнее и стабильнее (как в редакторе статей). | 🟥 | P1 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | validate-blocks:ci + smoke |
| Responsive | Tablet breakpoint | Отдельный вид/поведение под планшеты, чтобы не “ломалось между”. | 🟥 | P1 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | export + visual smoke |
| Templates | Template catalog UI | Витрина шаблонов с превью и быстрым выбором. | 🟥 | P2 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | build:check |
| Storage | Server‑side storage API (пилот) | Проекты будут храниться на сервере, а не только в браузере на одном компьютере. | 🟥 | P2 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | integration smoke |
| Blocks | Довести блоки до 80+ | Расширить набор готовых секций для разных ниш и задач. | 🟥 | P2 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | validate-blocks:ci |
| Ops | CI/CD (GitHub Actions) | Автопроверки и сборка, чтобы релизы меньше зависели от ручных шагов. | 🟥 | P2 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | pipeline green |
| Export | Split export-site.mjs | Экспорт станет проще поддерживать и развивать (без “монолита”). | 🟥 | P2 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | export smoke |
| Templates | Template marketplace | Площадка, где шаблоны можно будет распространять/продавать. | 🟥 | P3 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | KPI/ROI |
| Platform | White‑label mode | Режим “под чужой бренд”: логотипы/названия/ссылки не Nordic. | 🟥 | P3 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | QA |
| Platform | Plugin architecture (BlockPlugin API) | Возможность подключать новые блоки/фичи без правки ядра. | 🟥 | P3 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | devex |
| Platform | AI‑assisted page generation | AI будет помогать собирать страницу и тексты из запроса. | 🟥 | P3 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | KPI |
| Platform | Collaborative editing | Несколько людей смогут править один проект без конфликтов. | 🟥 | P3 | [NORDIC_BUILDER_AUDIT_ACTION_PLAN.md](../plans/NORDIC_BUILDER_AUDIT_ACTION_PLAN.md) | storage+conflicts |

---

## 2) Фокус на ближайшие 2 недели (рекомендация)

Если нужен “один узкий фокус”, который максимизирует скорость разработки:

- 🟥 `<BlockContainer>` HOC (layout дедупликация) — снижает регрессы и ускоряет миграции блоков.
- 🟥 Auto‑discovery overrides из schema — главный мультипликатор скорости для on‑canvas.
- 🟥 DnD блоков — самое заметное улучшение UX редактора.

---

## 3) Правило обновления

- Любая закрытая задача должна иметь ссылку на PR/коммит или конкретный checklist‑пруф.
- Статус меняем здесь (эта доска), а детали живут в профильных планах.
