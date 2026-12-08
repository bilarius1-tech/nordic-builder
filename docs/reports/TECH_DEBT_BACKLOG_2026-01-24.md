# Nordic Builder — техдолг/бэклог улучшений (2026‑01‑24)

Шкала сложности (для 1 разработчика, без "внезапных" требований):

- **XS**: 0.5–1 день
- **S**: 1–2 дня
- **M**: 3–5 дней
- **L**: 1–2 недели
- **XL**: 3+ недели

Шкала эффекта:

- **Impact**: High / Medium / Low
- **Risk** (если не сделать): High / Medium / Low

---

## Топ‑12 (рекомендовано в ближайшие 2–4 недели)

| # | Инициатива | Что делаем | Почему / эффект | Сложность | Impact | Risk | Зависимости / заметки |
|---:|---|---|---|---|---|---|---|
| 1 | Согласовать реальный backend | Привести описание и деплой к одному варианту: либо фиксируем PHP как backend для auth/admin, либо действительно вводим Node backend и переносим эндпоинты | Сейчас документация и фактическая реализация расходятся → онбординг/поддержка страдают, выше шанс ошибок в проде | S–M | High | High | README сейчас обещает Node, по факту активны PHP: [__auth_api.php](__auth_api.php), [__admin_api.php](__admin_api.php), [server/auth](server/auth) |
| 2 | Автопроверка runtime при экспорте | Встроить проверку генерации `site.js` (как минимум `node --check` или эквивалент) в экспортный процесс и/или команду `export:site` | Один SyntaxError ломает весь экспорт (меню/аккордеоны и т.п.) — это критический класс багов | S | High | High | Экспорт: [frontend/src/utils/siteZipExport.ts](../frontend/src/utils/siteZipExport.ts), runtime: [frontend/src/runtime/siteRuntime.ts](../frontend/src/runtime/siteRuntime.ts), гайд: [docs/guides/EXPORT.md](../guides/EXPORT.md) |
| 3 | Разрезать `editorStore` на “слайсы” | Выделить модули: persistence/migrations/history/pages/blocks/assets/admin‑overrides и т.д., сохранить публичный API (или минимально мигрировать вызовы) | Уменьшает регрессии, ускоряет разработку, упрощает тестирование/рефакторинг | L | High | Medium | Сейчас огромный файл: [frontend/src/store/editorStore.ts](../frontend/src/store/editorStore.ts) |
| 4 | Генерация `BlockRegistry` | Автогенерировать список `BLOCK_LOADERS` из `frontend/src/blocks/*/index.ts` (скрипт + “format”), либо хотя бы “sync registry” команда | Большой ручной список конфликтует в PR и тормозит рост до сотен блоков | M | High | Medium | Реестр: [frontend/src/core/BlockRegistry.ts](../frontend/src/core/BlockRegistry.ts) |
| 5 | Тонкая проверка блоков в CI/скрипте | Расширить [scripts/validate-blocks.mjs](../../scripts/validate-blocks.mjs): проверка обязательных полей meta, корректность preview пути, запрет `javascript:` в ссылках (где применимо), sanity‑check SSR | Качество библиотеки блоков при росте; ловим “сломанные” блоки до релиза | S–M | Medium | Medium | Валидатор уже есть и приносит пользу |
| 6 | Единый контракт ссылок | Вынести нормализацию/санитайзинг ссылок (internal/external/phone/email/file) в общий util и использовать в блоках | Убирает дублирование и снижает риск XSS/сломанных ссылок в экспорте | S–M | Medium | High | В deps уже есть `xss`, но важнее единый contract |
| 7 | Политика “что хранится в проекте” | Зафиксировать: что сериализуем в `.nordic` (data/layout/designOverrides/assets), что вычисляется (preview, runtime‑data) | Упрощает миграции и совместимость проектов | S | Medium | Medium | Сделано: контракт [docs/core/PROJECT_SERIALIZATION_POLICY.md](../core/PROJECT_SERIALIZATION_POLICY.md) + санитайзер [frontend/src/utils/projectSerialization.ts](../../frontend/src/utils/projectSerialization.ts) |
| 8 | “Schema‑driven” MVP на 1–2 блоках | Сделать генерацию панели настроек из schema для одного простого блока (Text/Advantages) без переписывания всей системы | Доказательство подхода, ускорение добавления блоков и уменьшение ручного UI | L | High | Medium | Сделано: schema-driven панель [frontend/src/components/SchemaBasedSettings.tsx](../../frontend/src/components/SchemaBasedSettings.tsx) + рендереры полей [frontend/src/components/SchemaFields](../../frontend/src/components/SchemaFields). Примеры блоков: Text [frontend/src/blocks/text-magazine-01/schema.ts](../../frontend/src/blocks/text-magazine-01/schema.ts), Advantages [frontend/src/blocks/advantages-magazine-01/schema.ts](../../frontend/src/blocks/advantages-magazine-01/schema.ts). Концепт/идеология: [docs/architecture/SCHEMA_DRIVEN_ARCHITECTURE.md](../architecture/SCHEMA_DRIVEN_ARCHITECTURE.md) |
| 9 | Отдельный пакет/папка для runtime | Изолировать runtime‑код и его тест/линт (хотя бы отдельный build step) | Снижает риск “невидимой” поломки runtime строкой, улучшает DX | M | Medium | High | Сделано: единый runtime‑источник [scripts/export-runtime/site.js](../../scripts/export-runtime/site.js); ZIP‑экспорт берёт его через raw‑import [frontend/src/runtime/siteRuntime.ts](../../frontend/src/runtime/siteRuntime.ts); добавлен отдельный check step `npm run runtime:check` ([scripts/check-runtime.mjs](../../scripts/check-runtime.mjs)) и он включён в `build:check` |
| 10 | Чистка артефактов деплоя на сервере | Отделить repo от webroot артефактов или унифицировать deploy (чтобы `node_modules/`, `dist/` не жили в корне webroot) | Операционные риски: размер, скорость бэкапов, шанс утечек | M–L | Medium | Medium | `.gitignore` это игнорит, но на сервере оно всё равно есть |
| 11 | Минимальные unit‑тесты утилит экспорта | Добавить тесты на: `stripScripts`, normalizers, slug sanitize, id sanitize, link normalize | Экспорт — критичный контур; тесты дадут уверенность при рефакторинге | M | Medium | Medium | Если тестового фреймворка нет — начать с простых node‑скриптов |
| 12 | Док‑реестр “источник правды” | В [docs/core/PROJECT_OVERVIEW.md](../core/PROJECT_OVERVIEW.md) добавить 1 страницу: “архитектурные инварианты” (registry как единственный список блоков, экспорт без React и т.п.) | Удерживает архитектуру в рамках при росте команды/фич | XS–S | Medium | Low | Докбаза уже хорошая — это усиление |

---

## Дополнительно (по мере роста)

| Инициатива | Суть | Сложность | Impact |
|---|---|---|---|
| Версионирование блоков и миграции per‑block | Версия в BlockDefinition + миграторы данных конкретных блоков | L | High |
| Аналитика “использование блоков” (локально) | Счётчики и подсказки: что чаще добавляют/удаляют | M | Medium |
| Performance‑профиль Sidebar превью | Параллельная очередь, cancelation, лимиты, warm cache | S–M | Medium |
| Глобальная тема/токены как контракт | Полный список design tokens и правила overrides | M | Medium |

---

## Предложение по этапам (если без уточнения целей)

### Этап A — надёжность экспорта (1–2 недели)
- #2 runtime check
- #6 единый контракт ссылок
- #11 тесты утилит экспорта

### Этап B — масштабирование библиотеки блоков (2–4 недели)
- #4 автогенерация BlockRegistry
- #5 расширение validate‑blocks
- #8 schema‑driven MVP на 1–2 блоках

### Этап C — поддерживаемость редактора (2–4 недели)
- #3 разрезать editorStore
- #7 политика сериализации проекта

