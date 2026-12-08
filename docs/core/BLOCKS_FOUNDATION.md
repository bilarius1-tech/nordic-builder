# Blocks foundation (для агента/разработчика)

Цель: за 10 минут понять, **как правильно строить блоки** в Nordic Builder и куда смотреть, чтобы не сломать реестр/экспорт/пресеты.

## 1) Канонический workflow

### Создать новый блок

- Генератор (единственный правильный entrypoint):
  - `npm run gen:block -- --blockId=<id> --blockName="<Name>" --category=<category> --template=<hero|cards|text>`

Для агента/CI (без вопросов в терминале):
- `npm run gen:block -- --non-interactive --blockId=<id> --blockName="<Name>" --category=<category> --template=<hero|cards|text>`
- (опционально) можно зафиксировать состав контента: `--elements=title,subtitle,body,media,items,cta`

Что делает генератор:
- создаёт папку `frontend/src/blocks/<block-id>/` и базовые файлы;
- подставляет валидные `tab/section` в schema;
- делает CTA с базовым классом `global-button`;
- при необходимости обновляет реестр блоков.

Если запускали генератор с `--no-regenRegistry`, вручную:
- `npm run gen:block-registry`

### Обязательные проверки

- Один блок:
  - `npm run validate-blocks -- --only <block-id> --strict`
- Полная сборка (защита от случайных регрессий):
  - `npm run build:check`

## 2) Структура блока (минимум)

Папка блока: `frontend/src/blocks/<block-id>/`

- `index.ts` — `BlockDefinition` (id/name/category/schema/getDefaultData/Editor)
- `data.ts` — дефолтные данные (должны выглядеть как “готовая демо‑секция”)
- `schema.ts` — настройки для панели свойств
- `Editor.tsx` — рендер в редакторе (и база для экспорта)

Общий фундамент (переиспользуемые кирпичи):
- `frontend/src/blocks/_shared/`

## 3) Schema contract (самое важное)

Это жёсткие ограничения, потому что UI настроек опирается на них.

- `tab` допустим только:
  - `content` (все пользовательские настройки)
  - `layout` (геометрия секции: ширина/паддинги/высота и т.п.)

- `section` допустим только:
  - `background | content | media | links | other`

Критично:
- `links` — это **section**, а не tab.
  - Пример ошибки: `tab: 'links'` (ломает strict‑валидацию)

## 4) Макет/ширина: как не убить пресеты

Вкладка «Макет» задаёт ширину контента через `props.layout` (`contentWidth`, `contentWidthUnit`, padding…). Это общесистемный контракт.

Правило:
- Не добавляйте внутри блока дополнительный clamp по ширине через Tailwind `max-w-*` (например `max-w-3xl/max-w-5xl`) поверх контейнера, который уже учитывает `layout.contentWidth`.
- Допускается один контейнер вида `mx-auto` + `style={{ maxWidth: contentWidth }}` и дальше контент должен быть `w-full`.

## 5) Кнопки/CTA: единый стиль

Правило:
- CTA‑кнопки всегда используют дизайн‑систему:
  - базовый класс `global-button`
  - опционально `global-button--secondary`

Запрещено:
- вручную задавать кнопкам цвета/радиусы/шрифты внутри блоков (это ломает консистентность).

## 6) Экспорт‑совместимость (минимум для автора блока)

- Избегайте логики, которая зависит от реального viewport (в редакторе mobile preview — это `props.viewMode`, а не ширина окна).
- Если интерактив/анимации требуют JS, должны быть:
  - безопасный статичный fallback,
  - и уважение `prefers-reduced-motion`.
- При необходимости можно ориентироваться на флаг статического экспорта `window.__NB_STATIC_EXPORT__` (он ставится на время генерации ZIP).

## 7) Куда смотреть в коде (быстрые ссылки)

- Генератор блоков: `frontend/scripts/create-block/index.mjs`
- Реестр загрузчиков: `frontend/src/core/generatedBlockLoaders.ts` (авто)
- Валидатор: `scripts/validate-blocks.mjs`
- Модалка экспорта ZIP: `frontend/src/components/ExportSiteWizard/ExportSiteWizard.tsx`
- ZIP экспорт‑движок: `frontend/src/utils/siteZipExport.ts`
