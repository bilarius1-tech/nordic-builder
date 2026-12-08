# CHANGELOG

Формат: Keep a Changelog (адаптировано), SemVer по возможности.

## [Unreleased]

### Added
- Единый контракт типографики Desktop/Mobile для блоков (schema preset + runtime resolver) — чтобы Mobile Preview был предсказуемым.
- Единый контракт alt-текстов для изображений: добавлены поля `*Alt` в schema и резолвер для рендера `resolveImageAlt(data, key, fallback)`.
- Global Design: тумблер `effects.enableSurfaceTransitions` — включает/выключает лёгкие transitions для поверхностей/плашек (`.nb-card/.nb-surface/.nb-media/.nb-chip`) без влияния на анимации кнопок.
- Настройки сайта: тумблер `customHtml.deferScripts` — отложенное выполнение скриптов из вставок в head/body (после `load` + idle) для улучшения speed-чеков.

### Changed
- Блоки и shared-редакторы приводятся к стандарту: `makeSectionSkinSchema()` в schema и `computeBlockSkin()` в рендере.
- Улучшены fallback alt-строки в местах, где `*Alt` часто остаётся пустым (например, слайдеры/галерея/пикеры).

### Fixed
- Убраны случаи “картинка есть, а alt не протянут” в редакторских рендерах и превью.
- Фон секции в режиме “Фото/Видео” теперь стабильно обновляется для личных загрузок (`nb-asset://...`) даже при in-place изменениях данных (резолв/мемоизация в editor).
- Редактор: hover-анимации `.global-button` больше не зависят от DOM-скоупа канваса — `data-button-animation` дублируется на `document.documentElement`.
- Редактор: блоки `text-accent-03` и `hero-magazine-10` больше не “залипают” в blur на холсте (reveal blur отключён только в editor canvas).
- Аналитика: Google Analytics (gtag) и Яндекс.Метрика загружаются лениво (после `load` + idle) на публичном сайте и в ZIP-экспорте.

## [2026-02-02]

### Added
- `frontend/src/utils/resolveImageAlt.ts` — общий резолвер alt-текста по ключу поля изображения.

### Changed
- Протянута типографика desktop/mobile и Mobile Preview-поведение (через `forceMobile`) по всем блокам.
- Во все изображения в schema добавлены `*Alt` поля и протяжка в `<img alt>`.
- Стандартизирован фон/тон секций через `makeSectionSkinSchema()`.

