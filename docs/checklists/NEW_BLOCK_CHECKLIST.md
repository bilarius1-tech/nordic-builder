# Чеклист нового блока (Nordic Builder)

Этот чеклист — короткая «страховка от зоопарка». Он дополняет подробные правила в:
- [docs/guides/NEW_BLOCK_MASTER_GUIDE.md](../guides/NEW_BLOCK_MASTER_GUIDE.md)
- [docs/blocks/BLOCKS_PLAYBOOK.md](../blocks/BLOCKS_PLAYBOOK.md)
- [docs/guides/NEW_BLOCK_PROMPT.md](../guides/NEW_BLOCK_PROMPT.md)

## 1) Демо-данные и язык

- Русские demo-тексты (заголовки/описания/CTA).
- Реальные плейсхолдеры (не «lorem ipsum», не «test»).

## 2) Schema: секции и порядок

- Все top-level поля в `schema.ts` имеют:
  - `section` из canonical: `background | content | media | links | other`
  - `order` (число), чтобы порядок был детерминирован
- Редкие/опасные настройки помечены `advanced: true`.
- Links/CTA/телефоны/почта находятся в `links`.
- Медиа (image/file/icon) — в `media`.

## 3) Inline editing (на холсте)

- Любой пользовательский текст в визуальных блоках выводится через `EditableText`.
- Все заголовочные уровни (роли `h0–h4`) — обязательно `EditableText` + `miniToolbar` + стабильный override key.
  - Для заголовков обычно включаем `richText`, чтобы работал единый UX форматирования.
- Текст на CTA-кнопках/кнопках в карточках тоже редактируется через `EditableText` (лейбл), если это не конфликтует с интерактивом.
- Для элементов, которые должны открывать on-canvas overrides-popover:
  - есть стабильный ключ (`data-nb-override-key` через `dataNbOverrideKey` или вручную)
  - ключи отражают смысл (`title`, `subtitle`, `navLink`, `footerTitle`, и т.п.), а не CSS-классы.
  - ключи 1:1 совпадают с `elements` в `frontend/src/overrides/blockOverridesRegistry.ts`.
  - важные поля помечены `quickOnCanvas: true`, чтобы поповер показывал именно их (иначе fallback: первые 4 поля элемента).

## 3.0) Канон override keys (обязательно для новых блоков)

- Канонический список и миграции лежат в `scripts/canonical-override-keys.json`.
- Не вводить новые legacy-алиасы (`contentCard`, `ctaCard`, `submitButtonText`, и т.п.).
- Имена типа `*Card` для контейнеров не использовать; вместо этого:
  - контейнер секции: `panel`
  - контейнер медиа: `mediaSurface`
  - контейнер элемента repeater: `itemSurface`
- Для кнопок: только `primaryButton` / `secondaryButton`.

## 3.0.1) Приоритет стилей (2.2) — в коде

- При применении element overrides к стилям используем единый резолвер:
  - `resolveElementStyle(elements, elementKey, kind, baseStyle, opts)` из `frontend/src/blocks/_shared/elementOverrideStyles.ts`
  - правило: `baseStyle` (блок/schema/global через CSS vars) → затем overrides элемента (поверх всего).

- Для корректной адаптивности (desktop/mobile) считываем карту overrides как effective-map:
  - `elements = getElementOverridesMapByView(data.overrides, props.viewMode)`

## 3.1) Кнопки и ссылки (on-canvas)

- Если в блоке есть CTA-кнопки, то в element overrides для кнопки должен быть `link`:
  - `type: 'link'` (контракт `LinkValue`)
  - `quickOnCanvas: true`, чтобы ссылку можно было задать сразу на холсте.
- В рендере кнопки/ссылки применяем правило:
  - `effectiveLink = overrideLink (если normalizeLink(...).href есть) иначе dataLink`
  - это позволяет «настроить стиль и тут же задать ссылку» через поповер.

## 4) Links и безопасность навигации в редакторе

- Для всех `<a>` и кликабельных ссылок в editor режиме вызывается `stopNavInEditor`.
- Для `target="_blank"` задан `rel="noopener noreferrer"`.

## 5) Медиа

- У картинок корректный `alt` (особенно для «контентных» изображений).
- URL для ассетов проходит через `useAssetUrlResolver`.
- Статичные картинки/видео/иконки кликабельны на холсте (click-to-pick):
  - на элементе (или контейнере) есть `data-nb-media-kind="image|file|icon"`
  - и есть `data-nb-media-path="..."` (путь в `data`)
  - исключение: интерактивные блоки по id-префиксу `slider-*`.

## 6) Дизайн-система (tokens-first)

- Используются примитивы дизайн-системы:
  - `nb-surface / nb-card / nb-media`
  - `global-button` / `nb-cta` (для CTA)
  - только `shadow-nordic / shadow-nordic-lg`
- На светлых поверхностях (`nb-surface` / `nb-card`) по умолчанию ставим тёмный текст (`text-night`) и вторичный (`text-slate`).
- Не использовать произвольные тени/радиусы (`shadow-sm`, `rounded-xl`, и т.п.) для новых блоков.
- Не использовать `style.backgroundColor` для фона секции — только `style.background`.

## 7) Адаптивность (layout.mobile)

- Геометрия секции берётся из `props.layout` (padding/width/minHeight) — без хардкода.
- «Универсальная высота» блока: корневой контейнер обязан использовать `props.layout.minHeight` в `style.minHeight`.
  - это нужно, чтобы работал resize высоты на холсте и чтобы фон/медиа тянулись корректно
  - эталон: `frontend/src/blocks/hero-video-01/Editor.tsx`
- Корневой элемент блока — один контейнер (обычно `section`), без Fragment на верхнем уровне.
- Padding секции применяется на корневом контейнере из `props.layout.paddingTop/Right/Bottom/Left`.
- Мобильные значения задаются в UI через `layout.mobile.*` и должны корректно работать в экспорте (на ширине `<= 1024px`).
- Эталонный пример: `frontend/src/blocks/hero-reference-01/Editor.tsx` (и шаблон генератора: `frontend/scripts/create-block/templates/Editor.tsx.hbs`).

## 8) Проверки перед PR

- `npm run validate-blocks -- --only <blockId> --strict --guardrails-strict`
- `npx tsc --noEmit`
- (для правок генератора/шаблонов) `npm run test:gen:block`
- (опционально, для общей регрессии экспорта) `npm run smoke:export`

## 9) Скриншот (реальный)

- В `fotos/screenshots/<blockId>.jpg` (или `.png/.webp`) должен быть реальный рендер блока (не SVG-заглушка).
- Генерация командой: `npm run screenshots:auto -- --ids <blockId>`

