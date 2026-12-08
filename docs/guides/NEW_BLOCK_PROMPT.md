# Создание нового блока (стандарт Nordic Builder)

Этот документ — **copy‑paste промт** и чеклист разработки нового блока в Nordic Builder так, чтобы он:
- проходил `validate-blocks -- --strict`,
- корректно работал в редакторе,
- корректно работал в **экспорте** (ZIP `file://` и статический),
- наследовал дизайн‑систему (токены/пресеты),
- соблюдал правила inline‑редактирования и overrides.

Если нужен короткий «идеальный» вариант (индекс на TECH base + DESIGN base):
- `docs/guides/NEW_BLOCK_PROMPT_IDEAL.md`

См. также:
- Мастер‑гайд (словарь терминов + sidebar standard + адаптивность + скриншоты): `docs/guides/NEW_BLOCK_MASTER_GUIDE.md`
- PROTO‑прототипирование (3 варианта → выбор → promote в прод‑блок): `docs/guides/PROTO_BLOCKS_WORKFLOW.md`
- Правила блоков: `docs/blocks/BLOCKS_PLAYBOOK.md`
- Инварианты: `docs/core/ARCHITECTURAL_INVARIANTS.md`
- Экспорт: `docs/guides/EXPORT.md`

---

## Как пользоваться

1) Заполните входные данные (blockId/category/контент/медиа/интерактивность).
2) Скопируйте «Copy‑paste промт» ниже и вставьте ассистенту/в чат.
3) В конце требуйте «Definition of Done»: `validate-blocks --strict` + `build:check`.

---

## PROTO‑режим (рекомендуется, когда вы не уверены в результате)

Если вы хотите сначала **увидеть верстку** и выбрать из нескольких вариантов, используйте PROTO‑механику:

1) Попросите агента сделать **3 прототипа** (v1/v2/v3) в PROTO.
2) Агент обязан дать 3 ссылки на `/__proto?...` для визуальной проверки и адаптива.
3) После выбора: скажите «берём vN — promote в конструктор», и только тогда запускайте полный процесс из этого документа.

Важно: даже в PROTO нельзя «уехать» в сторонние зависимости/шрифты/иконки. Прототип должен жить в тех же ограничениях, что и будущий блок.

Подробности и контракт результата: `docs/guides/PROTO_BLOCKS_WORKFLOW.md`.

### Двухагентный режим (дизайн → promote)

Если вы работаете двумя агентами:

- Агент A (дизайн/PROTO) обязан:
  - сделать v1/v2/v3 в `/__proto` и довести выбранный вариант до состояния `status: 'ready'`;
  - оформить handoff‑контракт по шаблону `docs/templates/PROTO_HANDOFF_TEMPLATE.md`.
- Агент B (promote/блок) обязан:
  - использовать handoff как единственный источник правды;
  - перенести chosenVariant в полноценный блок и пройти `validate-blocks --strict` + `build:check`.

---

## TL;DR (8 шагов)

1) Каркас блока + реестр.
2) `schema.ts`: настройки секциями `background/content/media/links/other` (и помни: `tab` только `content|layout`; `links` — это section, не tab).
3) Skin (почти всегда tokens-first) и применение фона через `style={{ background: skin.background }}`.
4) `data.ts`: красивые дефолты, всё сериализуемо.
5) Render+Editor: `<section>`, `props.layout` (desktop+mobile), inline-edit только при выделении.
6) Element overrides: включить в Editor и зарегистрировать в `frontend/src/overrides/blockOverridesRegistry.ts`.
7) Качество: `npm run validate-blocks -- --only <blockId> --strict` + `npm run build:check`.
8) Превью + деплой: сгенерировать реальный скриншот блока (JPG/PNG, не SVG) командой `npm run screenshots:auto -- --ids <blockId>` и выполнить `npm run deploy`.

---

## Мини-дерево решений: какую skin-схему выбрать

- Нужен только «фон секции (токен)» + тон текста → `makeSectionSkinTokensSchema()`.
- Нужен «фундамент фона» (токен/цвет/градиент/картинка/видео + затемнение) → `makeSectionBackgroundFoundationTokensSchema()` + `computeBlockSkinTokens(data)`.
  - Цвет/градиент в фундаменте — это выбор пользователя через `color` (данные блока), не “хардкод”.
  - Применять фон: `style={{ background: skin.background }}` (не `backgroundColor`).
  - Если в фоне/постере возможен `nb-asset://...`, в React-рендере используйте `useBlockSkinAuto(data)`.
  - Если включён `backgroundMode: 'video'`, блок обязан реально рендерить `<video>` слоем.
    - Постер (`sectionBgVideoPoster`) используется как CSS-фоллбек в `skin.background`.
    - Источник видео (`sectionBgVideoSrc`) тоже может быть `nb-asset://...`, поэтому в React‑рендере его нужно резолвить через `useAssetUrlResolver()`.

Legacy/hybrid (`makeSectionSkinSchema()` + `computeBlockSkin()`) используйте только если блок уже legacy/hybrid и это осознанный выбор.

---

## Типичные ошибки (проверьте до `build:check`)

- Фон применён через `backgroundColor` вместо `background` (`skin.background`).
- Забыли `props.layout` (особенно mobile) и захардкодили ширину/паддинги.
- Mobile preview в редакторе — это `props.viewMode === 'mobile'`, а не реальные Tailwind брейкпоинты. Если разметка завязана только на `md:*`/`sm:*`, то в mobile‑режиме на десктопе она может «сломаться». Ветвите классы через `forceMobile`.
- В данных есть несериализуемое (например `File`, функции, `Date`).
- Inline‑edit доступен, когда блок не выделен.
- В overrides ключи не совпадают 1:1 между Editor и `blockOverridesRegistry.ts`.
- Для интерактива в экспорте использован React/DOM без `data-nb-*` контракта.

---

## Copy‑paste промт (для агента/ассистента)

Вставьте ниже в чат и заполните плейсхолдеры.

```text
Ты — coding agent в репозитории Nordic Builder. Твоя задача: создать новый блок по правилам проекта и довести до состояния “готово к деплою”.

Входные данные:
- blockId: <block-id> (kebab-case)
- category: <category>
- qualityGate: 'new'
- Цель блока в 1 фразе: <...>
- Контент-структура (какие поля нужны пользователю): <список>
- Медиа: <есть/нет>, какие изображения/иконки, сколько, где
- Сетка/поведение: <колонки, карточки, повторяемые элементы>
- Нужна ли интерактивность в экспорте (аккордеон/табы/typing/гамбургер/слайдер): <да/нет> + описание
- SEO/доступность: <есть ли обязательные заголовки, списки, alt>

Жёсткие правила (нельзя нарушать):
1) Экспортированный сайт не зависит от React. Любая интерактивность в ZIP `file://` — только через runtime `scripts/export-runtime/site.js` и контракт `data-nb-*`.
1.1) Нельзя добавлять новые npm‑зависимости ради блока/прототипа без явного решения в проекте.
2) Для новых блоков нельзя хардкодить цвета в коде (`#hex`, `rgb()`, `hsl()`, Tailwind arbitrary цвета). Используй токены/переменные (`var(--color-*)`) и существующие примитивы.
2.0) Исключение: **настройки фона секции** (цвет/градиент/затемнение) задаются пользователем через поля схемы типа `color` (color picker). Это не “хардкод” — это данные блока.
2.1) Весь текст (labels/дефолты/контент/подписи/alt) — **только на русском языке**.
2.2) Все фото/картинки — **только локальные** (из корня проекта/сайта), например `/1.jpg`, `/2.jpg`… Никаких `images.unsplash.com` и вообще внешних URL по умолчанию.
2.3) Никаких внешних шрифтов (Google Fonts и т.п.).
2.4) Иконки — только из нашей системы (например `NbIcon` refs `lucide:<name>` / `nb-asset://...`).
3) “Пустое = наследовать” для element overrides: пустая строка в override не заменяется дефолтом.
4) Inline‑редактирование на холсте допускается только когда блок выделен (в редакторе) и не должно ломать typing/анимации.
5) Блок обязан применять `props.layout` (ширина/отступы/высоты + mobile).
5.1) Любая CTA‑кнопка должна использовать классы дизайн‑системы: `global-button` (и при необходимости `global-button--secondary`).
5.2) Schema‑контракт: `tab` допустим только `content|layout`; `section` — только `background|content|media|links|other` (и `links` — это section).
6) ALT обязателен для изображений (top-level image поля и изображения в repeater там, где это применимо).
7) Никакого голого доступа к DOM в SSR/экспорте (guard `typeof window !== 'undefined'`).

Что нужно сделать (порядок):
A) Сгенерировать каркас блока и подключить его в реестр
- Запусти: `npm run gen:block -- --blockId=<blockId> --blockName="<blockName>" --category=<category> --template=<hero|cards|text>`.
  - Если работаешь в режиме агента/CI — добавь `--non-interactive`, чтобы не было промптов.
  - Генератор по умолчанию сам обновляет реестр (`gen:block-registry`) и прогоняет `validate-blocks` для нового блока.
  - Если запущено с `--no-regenRegistry`, то обнови реестр вручную: `npm run gen:block-registry`.

B) Реализовать schema-driven настройки
- В `schema.ts` сгруппируй поля по секциям (`background`, `content`, `media`, `links`, `other`).
- Подключи skin:
  - Для новых блоков предпочитай tokens-first:
    - если нужен только фон-токен + тон текста: `makeSectionSkinTokensSchema()`.
    - если нужен “фундамент фона” (токен / градиент / фото+затемнение / видео+затемнение): `makeSectionBackgroundFoundationTokensSchema()`.
      - В рендере можно использовать `computeBlockSkinTokens(data)` — он поддерживает `backgroundMode` (token/solid/gradient/image/video).
      - ВАЖНО: режим “видео” требует, чтобы блок реально рендерил `<video>` слоем; иначе будет постер/фоллбек.
      - ВАЖНО: `useBlockSkinAuto(data)` резолвит только `sectionBgImage` и `sectionBgVideoPoster`. Для `sectionBgVideoSrc` нужно отдельно вызвать `resolveUrl(...)`.
      - ВАЖНО (принцип): **градиент и цвет фона в фундаменте — это выбор цветов (color picker), а не выбор токенов**. Токены остаются только в режиме “Фон секции (токен)”.
      - ВАЖНО (применение): `skin.background` — это готовая CSS-строка для фона (она может содержать градиенты/слои/`url(...)`). Её нужно применять как `style={{ background: skin.background }}`, а не `backgroundColor`.
      - ВАЖНО (ассеты): если пользователь может выбрать фоновое изображение/постер из «личных файлов», значение будет `nb-asset://...`. Такой URL нельзя использовать напрямую в CSS `url(...)`.
        - В редакторе/React-рендере используй `useBlockSkinAuto(data)` (он резолвит `nb-asset://...` через `useAssetUrlResolver()` и только потом считает skin).
  - Если блок legacy/hybrid — допускается `makeSectionSkinSchema()` + `computeBlockSkin()`.
    - Если хотите показать режимы фото/видео в legacy-блоке — включайте их явно через опции `makeSectionSkinSchema({ includeImage: true, includeVideo: true })`.
    - По умолчанию `includeVideo: false`, чтобы не появлялись “пустые” настройки там, где блок не умеет рендерить видео.
- Для изображений используй хелперы схем (`makeImageWithAltSchema`, `makeBackgroundImageSchema`) или эквивалентный стандарт.

C) Дефолтные данные (data.ts)
- `getDefaultData()` должен давать красивую демо-секцию “как в библиотеке блоков”.
- Никаких временных/несериализуемых полей.

D) Editor / Render
- По умолчанию рендери как `<section>`.
- Применяй layout значения из `props.layout` (в т.ч. mobile). Не хардкодь max-width/паддинги.
- Используй типографику/примитивы дизайн‑системы (`nb-*`, `global-button`, и т.п.).
- Добавь inline‑редактирование для коротких текстов через `EditableText`.
- Лейблы кнопок (CTA/кнопки в карточках) тоже делай через `EditableText`, если это не конфликтует с интерактивом.
- Если используешь светлые поверхности (`nb-surface` / `nb-card`), то по умолчанию делай внутри тёмный текст (`text-night`) и вторичный (`text-slate`) — иначе легко получить «светлое на светлом».
- Если в блоке есть интерактив (typing/slider/…): настройка должна быть видна на холсте в редакторе (WYSIWYG), а в экспорте работать через runtime по `data-nb-*`.

E) Element Overrides
- Если в блоке есть заголовок/подзаголовок/кнопки — добавь поддержку overrides (element overrides).
- Ключи элемента должны быть стабильными (например `title`, `subtitle`, `primaryButton`).
- При чтении overrides используй только стандартные хелперы (`getElementOverridesMapByView`, `buildTextOverrideStyle`, `buildButtonOverrideStyle`).
- Соблюдай правило: пустое значение в override = наследовать.
- ВАЖНО: **для каждого нового блока overrides в сайдбаре делаем сразу**.
  - Добавь entry для `blockId` в `frontend/src/overrides/blockOverridesRegistry.ts`.
  - Там же задай “описание элементов” для UI: `label`, `group`, `icon`, `tags`, `preview` и `fields` (схема полей override).
  - Перечисли ровно те же ключи, что используются в `Editor.tsx` (иначе будет пусто или «лишнее»).

E.1) On-canvas overrides popover (клик на холсте)

Цель: пользователь кликает по тексту/кнопке на холсте и сразу видит быстрые поля (цвет/типографика/ссылка) без похода в сайдбар.

Контракт:
- Элемент, по которому можно кликнуть, должен иметь `data-nb-override-key="<elementKey>"`.
  - Обычно ставим через хелпер `dataNbOverrideKey('<elementKey>')`.
  - `elementKey` должен совпадать 1:1 с ключом в effective overrides (`data.overrides.elements[elementKey]` + mobile слой `data.overrides.elementsMobile[elementKey]`) и с `elements` в `frontend/src/overrides/blockOverridesRegistry.ts`.
- Поповер показывает только поля, помеченные `quickOnCanvas: true` в overrides registry.
  - Fallback: первые 4 поля элемента (если quickOnCanvas нигде не задан).

Паттерн для кнопок/ссылок (важно для UX):
- В overrides registry для `primaryButton/secondaryButton` добавляем поле `link` с `type: 'link'` и `quickOnCanvas: true`.
- В рендере вычисляем эффективную ссылку:
  - `override = normalizeLink(primaryButtonOverrides.link)`
  - `data = normalizeLink(d.primaryLink)`
  - `effective = override.href ? override : data`
  - `<a href={effective.href} target={effective.target} rel={effective.rel}>...`
  - Семантика «пустое = наследовать» для ссылок: считаем override “пустым”, если после `normalizeLink()` нет `href`.

Стандартные ключи element overrides (используй их как дефолтный словарь, чтобы UI был единым между блоками):
- Заголовки секции:
  - `kicker` — надзаголовок/лейбл
  - `title` — заголовок
  - `subtitle` — подзаголовок/описание
- Кнопки:
  - `primaryButton` — основная кнопка
  - `secondaryButton` — вторичная кнопка
- Слайдеры/карточки (повторяемые элементы):
  - `slideMeta` — мета/тег/дата в карточке/слайде
  - `slideTitle` — заголовок карточки/слайда
  - `slideSubtitle` — подзаголовок/описание карточки/слайда
  - `slideButton` — кнопка/CTA в карточке/слайде
- Меню/навигация (если есть):
  - `navTitle` — заголовок/лейбл навигации
  - `navLink` — ссылки навигации (общий стиль)
  - `navButton` — кнопка/CTA в шапке
- Футер (если есть):
  - `footerTitle` — заголовок секции в футере
  - `footerText` — текст в футере
  - `footerLink` — ссылки в футере (общий стиль)
- Формы (если есть):
  - `formTitle` — заголовок формы
  - `formSubtitle` — подзаголовок формы
  - `formButton` — кнопка отправки
- Общие ключи для repeater-элементов (если не слайдер):
  - `itemMeta`, `itemTitle`, `itemSubtitle`, `itemButton` — тот же смысл, что у `slide*`, но для списков/карточек

Правило совместимости:
- Ключи должны 1:1 совпадать в трёх местах: (1) клики/select в `Editor.tsx`, (2) применение стилей в `Editor.tsx`, (3) список `elements` в `frontend/src/overrides/blockOverridesRegistry.ts`.
- Если блок вводит новые ключи (не из списка выше) — добавь их в registry и придерживайся одного стиля нейминга (kebab-case не используем, только camelCase).

F) Node-подход (только если реально выгодно)
- Если блок явно выигрывает от node-дерева (быстрое семейство, единые интерактивы, click-to-select overrides) — используй `makeNodeBlockEditor()` + `NodeRendererTree`.
- Для click‑to‑select overrides ставь `overrideKey` на нужных узлах.
- Inline‑edit не должен включаться без выделения блока.

G) Интерактивность в экспорте (если нужна)
- Любая интерактивность в ZIP `file://` делается через контракт `data-nb-*` и реализацию в `scripts/export-runtime/site.js`.
- HTML должен содержать **статичный fallback**, чтобы без JS контент не пропадал.
- Для typing (если используешь):
  - настройки — числа: `typingSpeedMs` и `typingStartDelayMs`, `typingLoop`.
  - в editor при выделении блока typing должен быть “пауза/выкл”, чтобы не конфликтовать с `contentEditable`.

H) Документация
- Если появился новый повторяемый паттерн — добавь короткую секцию/правило в `docs/blocks/BLOCKS_PLAYBOOK.md` или в профильный гайд.

I) Проверки качества (Definition of Done)
- `npm run validate-blocks -- --only <blockId> --strict`
- `npm run build:check`
- Если менялся runtime: `npm run runtime:check`
- Превью (jpg) опубликовано:
  - `npm run screenshots:auto -- --ids <blockId>`
  - Проверка: файл `fotos/screenshots/<blockId>.jpg` существует и на проде открывается `/screenshots/<blockId>.jpg` (после деплоя).
- Деплой выполнен: `npm run deploy`
- Блок виден в библиотеке и имеет превью (placeholder допустим только до первого деплоя).

Ограничения по дизайну/объёму:
- Делай ровно то, что описано во входных данных. Не добавляй “лишние” варианты, фильтры, анимации, дополнительные модалки и т.п.
- Не вводи новые палитры/тени/шрифты. Используй только существующие токены и примитивы.

Вывод:
- В конце перечисли изменённые файлы и команды, которые прогнал.
- Если что-то неоднозначно — задай до 3 уточняющих вопросов, иначе выбери самый простой вариант.
```

---

## Быстрый чеклист ревью (для человека)

- [ ] Блок использует `props.layout` (desktop + mobile), нет хардкодов ширины/высоты.
- [ ] Нет хардкода цветов; используются токены/переменные/примитивы.
- [ ] Все изображения имеют `alt` (из данных).
- [ ] Inline‑edit доступен только при выделении блока и не ломает typing.
- [ ] Интерактивность экспорта сделана через `data-nb-*` + `scripts/export-runtime/site.js`.
- [ ] Для фона секции применяется `style={{ background: skin.background }}` (не `backgroundColor`).
- [ ] Если фон/постер может быть из «личных файлов» (`nb-asset://...`), в редакторе используется `useBlockSkinAuto(data)`.
- [ ] Если `backgroundMode === 'video'`, блок рендерит `<video>` и резолвит `sectionBgVideoSrc` через `useAssetUrlResolver()` (постер — через `useBlockSkinAuto`).
- [ ] `validate-blocks -- --strict` проходит для блока.
- [ ] `build:check` проходит.
