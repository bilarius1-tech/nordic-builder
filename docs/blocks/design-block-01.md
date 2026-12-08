# design-block-01 — описание и технология

Design block — это "свободная" компоновка с абсолютным позиционированием элементов (текст/кнопка/изображение/иконка/фигура) и отдельными настройками для desktop/mobile.

## Где в коде

- frontend/src/blocks/design-block-01/Editor.tsx — основной рендер + логика редактора + static export.
- frontend/src/blocks/design-block-01/data.ts — типы и модель данных.
- frontend/src/blocks/design-block-01/schema.ts — schema для панели настроек.
- frontend/src/blocks/design-block-01/DesignBlock01PropertiesPanel.tsx — UI настроек блока.
- frontend/src/blocks/design-block-01/uiStore.ts — локальное состояние UI для блока.

См. также:

- [docs/guides/EXPORT.md](../guides/EXPORT.md) — контекст по экспорту.
- [docs/guides/COMMON_MISTAKES.md](../guides/COMMON_MISTAKES.md) — ошибки, которые уже ловили.

## Модель данных (high level)

- `elements[]`: список элементов.
- Каждый элемент имеет:
  - `id` — используется в CSS-классах (`.el-<id>`).
  - `type`: `text | image | button | shape | icon`.
  - `zIndex`, `hidden`.
  - `desktop`: базовые `box` (x/y/w/h) и `props`.
  - `mobile` (опционально): патч, который переопределяет часть `box/props` только для mobile.
- Breakpoints:
  - desktop: ширина сцены 1200px
  - mobile: ширина сцены 390px

Идея: desktop — "истина", mobile — дифф (patch), чтобы не дублировать всё.

## Рендер и стили

- Контейнер блока — `#<blockId>`.
- Внутри есть сцена `.nb-design-stage` и элементы `.nb-design-el`.
- Для каждого элемента генерируется селектор вида:
  - `#<blockId> .el-<elementId> { left/top/width/height/z-index ... }`

CSS генерируется функцией `exportCss(blockId, data)`.

## CSS-only стили и эффекты (экспортируемые)

Ключевое правило: всё, что должно работать в static export, должно сериализоваться в data и превращаться в CSS.

### Градиенты

- Кнопка (base): `ButtonElementProps.backgroundCss` — строка CSS для `background` (например `linear-gradient(...)`).
- Кнопка (states):
  - `ButtonElementProps.hoverBackgroundCss` — фон на `:hover` (если задан, имеет приоритет над `hoverBackgroundColor`).
  - `ButtonElementProps.activeBackgroundCss` — фон на `:active` (если задан, имеет приоритет над `activeBackgroundColor`).
- Фигура: `ShapeElementProps.fillCss` — строка CSS для `background` (например `linear-gradient(...)`).

Все эти поля применяются и в редакторе, и в export (через `exportCss()`), т.е. не требуют JS в статике.

### Состояния кнопки

- Текст/фон по состояниям по-прежнему поддерживаются через `hoverTextColor/hoverBackgroundColor`, `activeTextColor/activeBackgroundColor`, `disabled*`.
- В редакторе базовые стили кнопки задаются inline, поэтому для визуального `:hover/:active` используется отдельная editor-only CSS-надстройка с `!important`.

## Static export (важно)

В режиме статического экспорта блок не должен зависеть от React-рантайма/редактора.

Механика:

- На время генерации HTML включается флаг `window.__NB_STATIC_EXPORT__`.
- В `Editor.tsx` это определяется как `isStaticExport`.
- Если `isStaticExport === true`, блок рендерит статическую разметку и добавляет inline `<style>` со стилями из `exportCss()`.

Практическое правило:

- всё, что нужно для внешнего вида блока в экспорте, должно быть в HTML + inline CSS (или в общих стилях экспорта)
- интерактив (если появится) — либо чисто CSS, либо через runtime по data-атрибутам

### Почему нужен безопасный id

`exportCss()` использует селекторы вида `#${blockId} ...`.

Если `blockId` начинается с цифры, CSS селектор `#123...` становится невалидным без экранирования — в результате стили блока могут полностью не примениться.

Поэтому для статического экспорта используется нормализация id (см. `sanitizeHtmlId()` в `Editor.tsx`):

- чистим недопустимые символы
- при необходимости добавляем префикс `nb_`, чтобы id начинался с буквы или `_`

Правило: любые id, которые используются в CSS как `#id`, должны быть валидными CSS-селекторами без escape.

Дополнение:

- `elementId` используется как часть класса `.el-<id>`, поэтому тоже желательно держать в безопасном наборе символов.
- если появятся селекторы по атрибутам или data-*, тоже следить за экранированием.

## Ссылки и безопасность

Для кнопок/ссылок используется нормализация ссылок:

- запрещается `javascript:` (фолбэк на `#`)
- поддерживаются типы: internal/external/scroll/phone/email/file

Это важно для экспорта: сайт должен быть безопасным и предсказуемым в статике.

## Ассеты

Внутри блока используется резолвер ассетов (например `nb-asset://...`), чтобы картинки корректно работали и в редакторе, и в экспорте.

## Как расширять блок

Если добавляешь новый тип элемента или новое свойство:

1. Обнови типы в `data.ts`.
2. Добавь генерацию CSS в `exportCss()` (desktop + mobile).
3. Обнови рендер элемента.
4. Пропиши schema и UI в панели настроек.
5. Проверь в двух режимах: редактор и browser ZIP export.

## Как блок попадает в категории

Категория — это строка `category` у `BlockDefinition`. Её использует Sidebar при построении фильтров.

Гайд: [docs/guides/BLOCKS_AND_CATEGORIES.md](../guides/BLOCKS_AND_CATEGORIES.md)

## Проверки, которые стоит делать перед релизом

- Static export: блок выглядит идентично редактору по основным стилям.
- `blockId` и `elementId` не ломают CSS селекторы.
- Ссылки не допускают `javascript:`.
- На mobile применяются только нужные патчи, desktop не деградирует.
