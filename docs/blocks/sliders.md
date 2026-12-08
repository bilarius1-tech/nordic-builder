# Слайдеры (категория `sliders`)

В проекте слайдеры сделаны так, чтобы:

- **В редакторе** работали нативно (React state: стрелки/точки/клавиши/свайп/колесо/автопрокрутка).
- **В экспорте (ZIP/file://)** работали без React — интерактивность реализует [scripts/export-runtime/site.js](../../scripts/export-runtime/site.js) по `data-nb-*` контракту.

## Общий контракт экспорта (важно)

Все слайдеры в HTML-экспорте должны иметь:

- контейнер: `data-nb-slider="1"`
- тип: `data-nb-slider-kind` (`editorial` | `deck` | `coverflow` | `scroll` | `filmstrip` | `splitreveal` | `kenburns` | `linked` | `timeline`)
- элементы: `data-nb-slide="1"` и `data-nb-slide-index`
- управление:
  - `data-nb-slider-prev="1"`, `data-nb-slider-next="1"`
  - `data-nb-slider-goto="<index>"`
  - для coverflow: `data-nb-slider-track="1"`
  - рекомендовано: `data-nb-slider-stage="1"` — контейнер слайдов (нужно для анимаций и стабильной высоты)

### Дизайн-система (скругления/типографика/кнопки)

  Для визуальной консистентности редактор и экспорт стараются опираться на дизайн-систему:

  - Скругления медиа/кадров: используем `.nb-media` (внутри — `overflow:hidden` + радиус из `--media-radius`).
  - Заголовки/подзаголовки: `.nb-h1` и `.nb-h2`.
  - CTA-кнопки: используем `.global-button` (а также `.nb-cta` как маркер для стилей/аналитики).

Доп. флаги (и в редакторе, и в экспорте):

- `data-nb-slider-keyboard="1|0"` — стрелки ←/→
- `data-nb-slider-swipe="1|0"` — свайп (editorial/deck)
- `data-nb-slider-wheel="1|0"` — колесо (editorial/deck: листать; coverflow: вертикальное колесо → горизонтальный скролл)
- `data-nb-slider-autoplay="1|0"` — автопрокрутка
- `data-nb-slider-autoplay-ms="<ms>"` — интервал
- `data-nb-slider-pause-hover="1|0"` — пауза при наведении

UX/анимация:

- `data-nb-slider-counter="1|0"` — показывать счётчик `1 / N`
- `data-nb-slider-progress="1|0"` — показывать прогресс автопрокрутки (если `autoplay=1`)
- `data-nb-slider-nav="dots|thumbs"` — стиль навигации (для editorial/deck)
- `data-nb-slider-transition-ms="<ms>"` — длительность перехода
- `data-nb-slider-transition-easing="<css-easing>"` — easing (например `ease-out`)

Scroll-driven дополнительно:

- `data-nb-slider-scroll="1"` — пометка “управляется скроллом страницы”

Split reveal дополнительно:

- `data-nb-slider-reveal-dir="left|right|top|bottom"` — направление “шторки”

Coverflow дополнительно:

- `data-nb-slider-infinite="1|0"` — wrap без «длинного» перелистывания
- `data-nb-slider-drag="1|0"` — drag мышью по треку
- `data-nb-slider-inertia="1|0"` — инерция после drag
- `data-nb-slider-snap="1|0"` — snap к ближайшему слайду после drag

Пауза при фокусе:

- В редакторе и в runtime автопрокрутка ставится на паузу при фокусе на `contenteditable`/`input`/`textarea`/`select`.

## Памятка: анимации в экспорте (filmstrip/scroll)

Если в ZIP/file:// экспорте **не срабатывает анимация** у `slider-filmstrip-01` и `slider-scroll-01`, а у `slider-splitreveal-01` всё ок — это почти всегда один из этих случаев:

1) **Слайды переключаются через `display:none`**.

- CSS-переходы по `opacity/transform` не анимируются, если элемент просто скрывается/показывается `display:none`.
- `splitreveal` «работал», потому что у него переход реализован отдельно через `clip-path`, а не через `display`.

Решение: для fade-переходов держим все слайды в DOM и переключаем **`opacity` + `pointer-events` + `z-index`**.

2) **Не выставлены transition-параметры**.

- Для fade нужны `data-nb-slider-transition-ms` и `data-nb-slider-transition-easing` (или дефолт на стороне runtime).

### Рекомендуемый контракт для fade

В HTML-экспорте:

- на корневом контейнере слайдера ставим `data-nb-slider-fade="1"`
- задаём `data-nb-slider-transition-ms="<ms>"` и `data-nb-slider-transition-easing="<easing>"`
- используем `data-nb-slider-stage="1"` как контейнер «сцены»
- каждый слайд: `data-nb-slide="1" data-nb-slide-index="..."` и **стековая разметка**:
  - слайды `position:absolute; inset:0;`
  - активный: `opacity:1; pointer-events:auto; z-index:2;`
  - неактивные: `opacity:0; pointer-events:none; z-index:1;`

В runtime (экспорт):

- Логика находится в [scripts/export-runtime/site.js](../../scripts/export-runtime/site.js) (`initSliders()`), fade-режим включается по `data-nb-slider-fade="1"`.

### Важно про `aspect-*` и высоту сцены

Для стековой разметки (absolute-слайды) сцена должна иметь **ненулевую высоту**.

- У `filmstrip`/`scroll` высота задаётся через `aspect-*`.
- Если `aspect-*` формируется динамически (например, `aspectClass(d.aspect)`), Tailwind может не сгенерировать CSS.
- Поэтому нужно safelist'ить используемые классы в [tailwind.config.js](../../tailwind.config.js) (например `aspect-[16/9]`, `aspect-[4/3]`, `aspect-square`, `aspect-[3/4]`).

### Примечание про file:// и картинки

Если в экспорте используются root-relative пути (`src="/something.jpg"`), то в `file://` они могут не открываться.

- Runtime делает портируемым `<a href="/...">` и также может переписывать `img/src` и `srcset` относительно корня экспорта.
- При генерации HTML лучше стараться использовать корректные пути (или полагаться на runtime-перенормализацию).

## Блок: slider-editorial-01

Файлы:
- React: [frontend/src/blocks/slider-editorial-01/Editor.tsx](../../frontend/src/blocks/slider-editorial-01/Editor.tsx)
- Schema: [frontend/src/blocks/slider-editorial-01/schema.ts](../../frontend/src/blocks/slider-editorial-01/schema.ts)
- Defaults: [frontend/src/blocks/slider-editorial-01/data.ts](../../frontend/src/blocks/slider-editorial-01/data.ts)
- CLI export: [scripts/export/blocks/sliders.mjs](../../scripts/export/blocks/sliders.mjs)

Настройки:
- Контент: `kicker`, `title`, `subtitle`
- Слайды: `image`, `meta`, `title`, `subtitle`
- Layout: `aspect`
- Controls: `showArrows`, `showDots`, `navStyle`, `showCounter`, `showAutoplayProgress`, `loop`, `keyboard`, `swipe`, `wheel`, `autoplay`, `autoplayMs`, `pauseOnHover`, `transitionMs`, `transitionEasing`

Inline-редактирование:
- Тексты редактируются через `EditableText` при выделенном блоке.

## Блок: slider-deck-01

Файлы:
- React: [frontend/src/blocks/slider-deck-01/Editor.tsx](../../frontend/src/blocks/slider-deck-01/Editor.tsx)
- Schema: [frontend/src/blocks/slider-deck-01/schema.ts](../../frontend/src/blocks/slider-deck-01/schema.ts)
- Defaults: [frontend/src/blocks/slider-deck-01/data.ts](../../frontend/src/blocks/slider-deck-01/data.ts)

Настройки:
- Контент: `kicker`, `title`, `subtitle`
- Карточки: `image`, `badge`, `title`, `subtitle`
- Layout: `depth` (1..5)
- Controls: `showArrows`, `showDots`, `navStyle`, `showCounter`, `showAutoplayProgress`, `loop`, `keyboard`, `swipe`, `wheel`, `autoplay`, `autoplayMs`, `pauseOnHover`, `transitionMs`, `transitionEasing`

## Блок: slider-coverflow-01

Файлы:
- React: [frontend/src/blocks/slider-coverflow-01/Editor.tsx](../../frontend/src/blocks/slider-coverflow-01/Editor.tsx)
- Schema: [frontend/src/blocks/slider-coverflow-01/schema.ts](../../frontend/src/blocks/slider-coverflow-01/schema.ts)
- Defaults: [frontend/src/blocks/slider-coverflow-01/data.ts](../../frontend/src/blocks/slider-coverflow-01/data.ts)

Особенности:
- Навигация основана на `scroll-snap` + вычислении ближайшего слайда по центру трека.
- В runtime применяются 3D-трансформы (эффект coverflow).

Настройки:
- Контент: `kicker`, `title`, `subtitle`
- Обложки: `image`, `meta`, `title`, `subtitle`
- Layout: `cardWidth`
- Controls: `showArrows`, `showDots`, `showCounter`, `showAutoplayProgress`, `loop`, `infinite`, `keyboard`, `wheel`, `drag`, `inertia`, `snapAfterDrag`, `autoplay`, `autoplayMs`, `pauseOnHover`, `transitionMs`, `transitionEasing`

## Блок: slider-scroll-01

Файлы:
- React: [frontend/src/blocks/slider-scroll-01/Editor.tsx](../../frontend/src/blocks/slider-scroll-01/Editor.tsx)
- Schema: [frontend/src/blocks/slider-scroll-01/schema.ts](../../frontend/src/blocks/slider-scroll-01/schema.ts)
- Defaults: [frontend/src/blocks/slider-scroll-01/data.ts](../../frontend/src/blocks/slider-scroll-01/data.ts)
- CLI export: [scripts/export/blocks/sliders.mjs](../../scripts/export/blocks/sliders.mjs)

Особенности:
- Активный слайд определяется по прокрутке страницы внутри секции.
- Кнопки `data-nb-slider-goto` плавно скроллят к нужной «главе».

Настройки:
- Контент: `kicker`, `title`, `subtitle`
- Слайды: `image`, `chapter`, `title`, `subtitle`, `showButton`, `buttonText`, `buttonLink`
- Layout: `aspect`
- Scroll: `perSlideVh`, `stickyVh`, `showScrollProgress`
- Controls/UX: `showDots`, `showCounter`

Экспортный контракт:
- `data-nb-slider-kind="scroll"` + `data-nb-slider-scroll="1"`
- Рекомендуется выставлять `data-nb-slider-wheel="0"`, `data-nb-slider-swipe="0"`, `data-nb-slider-keyboard="0"`

## Блок: slider-filmstrip-01

Файлы:
- React: [frontend/src/blocks/slider-filmstrip-01/Editor.tsx](../../frontend/src/blocks/slider-filmstrip-01/Editor.tsx)
- Schema: [frontend/src/blocks/slider-filmstrip-01/schema.ts](../../frontend/src/blocks/slider-filmstrip-01/schema.ts)
- Defaults: [frontend/src/blocks/slider-filmstrip-01/data.ts](../../frontend/src/blocks/slider-filmstrip-01/data.ts)
- CLI export: [scripts/export/blocks/sliders.mjs](../../scripts/export/blocks/sliders.mjs)

Особенности:
- “Плёнка” миниатюр снизу (`navStyle=thumbs`) — переход по кадрам.
- Подпись/заметка с “маркером” анимируется на активном кадре.

Настройки:
- Контент: `kicker`, `title`, `subtitle`
- Слайды: `image`, `title`, `note`, `showButton`, `buttonText`, `buttonLink`
- Layout: `aspect`
- Controls: `showArrows`, `showCounter`, `showAutoplayProgress`, `loop`, `keyboard`, `swipe`, `autoplay`, `autoplayMs`, `pauseOnHover`, `transitionMs`, `transitionEasing`

Подсветка заметки ("цвет под текстом"):

- `noteHighlightStyle`: `marker | underline | none`
- `noteHighlightColor`: hex (`#FDE68A` и т.п.)
- `noteHighlightAlpha`: 0..1

Контракт:

- Для анимации подсветки используется `data-nb-film-note="1"`.
- Высота подсветки задаётся CSS-переменной `--nb-film-note-h` (например `1.15em` для marker и `0.35em` для underline).
- Если `noteHighlightStyle="none"`, атрибут `data-nb-film-note` не ставится, и runtime не пытается анимировать подсветку.

Экспортный контракт:
- `data-nb-slider-kind="filmstrip"` + `data-nb-slider-nav="thumbs"`
- Для заметки используется `data-nb-film-note="1"` (runtime анимирует `background-size`, уважая `--nb-film-note-h`).

## Блок: slider-splitreveal-01

Файлы:
- React: [frontend/src/blocks/slider-splitreveal-01/Editor.tsx](../../frontend/src/blocks/slider-splitreveal-01/Editor.tsx)
- Schema: [frontend/src/blocks/slider-splitreveal-01/schema.ts](../../frontend/src/blocks/slider-splitreveal-01/schema.ts)
- Defaults: [frontend/src/blocks/slider-splitreveal-01/data.ts](../../frontend/src/blocks/slider-splitreveal-01/data.ts)
- CLI export: [scripts/export/blocks/sliders.mjs](../../scripts/export/blocks/sliders.mjs)

Особенности:
- Переход “шторкой” реализован в runtime через `clip-path`.

Настройки:
- Контент: `kicker`, `title`, `subtitle`
- Слайды: `image`, `bgType`, `title`, `subtitle`, `showButton`, `buttonText`, `buttonLink`
- Layout: `aspect`
- Reveal: `revealDir`
- Controls: `showArrows`, `showDots`, `navStyle`, `showCounter`, `showAutoplayProgress`, `loop`, `keyboard`, `swipe`, `autoplay`, `autoplayMs`, `pauseOnHover`, `transitionMs`, `transitionEasing`

Экспортный контракт:
- `data-nb-slider-kind="splitreveal"`
- `data-nb-slider-reveal-dir="left|right|top|bottom"`

## Блок: slider-kenburns-01

Файлы:
- React: [frontend/src/blocks/slider-kenburns-01/Editor.tsx](../../frontend/src/blocks/slider-kenburns-01/Editor.tsx)
- Schema: [frontend/src/blocks/slider-kenburns-01/schema.ts](../../frontend/src/blocks/slider-kenburns-01/schema.ts)
- Defaults: [frontend/src/blocks/slider-kenburns-01/data.ts](../../frontend/src/blocks/slider-kenburns-01/data.ts)
- CLI export: [scripts/export/blocks/sliders.mjs](../../scripts/export/blocks/sliders.mjs)

Особенности:
- Ken Burns (медленный pan/zoom) по фото.
- Текст поверх фото по «журнальной» сетке 12×6 (настраивается на уровне слайда).
- В ZIP/file:// экспорт работает через runtime; анимация Ken Burns ставится на паузу у неактивных слайдов.

Настройки:
- Контент: `kicker`, `title`, `subtitle`
- Слайды: `image`, `title`, `subtitle`, `textTone`, `textAlign`, `textColStart`, `textColSpan`, `textRowStart`, `textRowSpan`, `kbDurationMs`, `kbZoomFrom`, `kbZoomTo`, `kbPanXFrom`, `kbPanXTo`, `kbPanYFrom`, `kbPanYTo`, `showButton`, `buttonText`, `buttonLink`
- Layout: `aspect`
- Controls: `showArrows`, `showDots`, `showCounter`, `loop`, `keyboard`, `swipe`, `wheel`, `autoplay`, `autoplayMs`, `pauseOnHover`, `transitionMs`, `transitionEasing`

Экспортный контракт:
- `data-nb-slider-kind="kenburns"`
- Для изображения Ken Burns: `data-nb-kb-img="1"` (runtime управляет `animation-play-state`).

## Блок: slider-linked-01

Файлы:
- React: [frontend/src/blocks/slider-linked-01/Editor.tsx](../../frontend/src/blocks/slider-linked-01/Editor.tsx)
- Schema: [frontend/src/blocks/slider-linked-01/schema.ts](../../frontend/src/blocks/slider-linked-01/schema.ts)
- Defaults: [frontend/src/blocks/slider-linked-01/data.ts](../../frontend/src/blocks/slider-linked-01/data.ts)
- CLI export: [scripts/export/blocks/sliders.mjs](../../scripts/export/blocks/sliders.mjs)

Особенности:
- Слева список «глав» (кнопки), справа сцена с кадром.
- Синхронизация двусторонняя: клики по главам меняют кадр, а стрелки/свайп меняют активную главу.

Настройки:
- Контент: `kicker`, `title`, `subtitle`
- Слайды: `chapter`, `text`, `image`, `caption`, `showButton`, `buttonText`, `buttonLink`
- Layout: `aspect`
- Controls: `showArrows`, `showCounter`, `loop`, `keyboard`, `swipe`, `wheel`, `autoplay`, `autoplayMs`, `pauseOnHover`, `transitionMs`, `transitionEasing`

Экспортный контракт:
- `data-nb-slider-kind="linked"`

## Блок: slider-timeline-01

Файлы:
- React: [frontend/src/blocks/slider-timeline-01/Editor.tsx](../../frontend/src/blocks/slider-timeline-01/Editor.tsx)
- Schema: [frontend/src/blocks/slider-timeline-01/schema.ts](../../frontend/src/blocks/slider-timeline-01/schema.ts)
- Defaults: [frontend/src/blocks/slider-timeline-01/data.ts](../../frontend/src/blocks/slider-timeline-01/data.ts)
- CLI export: [scripts/export/blocks/sliders.mjs](../../scripts/export/blocks/sliders.mjs)

Особенности:
- Таймлайн снизу с точками/годами и draggable handle со snap по точкам (в runtime).
- Клики по точкам используют общий `data-nb-slider-goto` контракт.

Настройки:
- Контент: `kicker`, `title`, `subtitle`
- Слайды: `year`, `title`, `subtitle`, `image`, `showButton`, `buttonText`, `buttonLink`
- Layout: `aspect`
- Controls: `showArrows`, `showCounter`, `loop`, `keyboard`, `swipe`, `wheel`, `autoplay`, `autoplayMs`, `pauseOnHover`, `transitionMs`, `transitionEasing`

Экспортный контракт:
- `data-nb-slider-kind="timeline"`
- Таймлайн-элементы: `data-nb-timeline-track="1"` и `data-nb-timeline-handle="1"` (runtime вешает drag).

## CTA на уровне слайда (важно)

Для `slider-scroll-01`, `slider-filmstrip-01`, `slider-splitreveal-01`, `slider-kenburns-01`, `slider-linked-01`, `slider-timeline-01` CTA хранится в данных **каждого слайда**:

- `slides[].showButton`
- `slides[].buttonText`
- `slides[].buttonLink`

Совместимость:

- Если в старых проектах CTA был на уровне блока (`showButton/buttonText/buttonLink`), редактор/экспорт используют это как fallback.
- В редакторе предусмотрена одноразовая миграция: если у слайдов нет CTA, а у блока есть — оно копируется в слайды.
