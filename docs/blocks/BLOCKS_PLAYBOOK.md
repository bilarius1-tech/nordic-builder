# Nordic Builder — Технология и порядок создания блоков (шпаргалка)

> 🔒 Единый стандарт создания блоков: [docs/guides/BLOCKS_AND_CATEGORIES.md](../guides/BLOCKS_AND_CATEGORIES.md)
> ✅ Copy‑paste промт для нового блока (для вас/программиста/ассистента): [docs/guides/NEW_BLOCK_PROMPT.md](../guides/NEW_BLOCK_PROMPT.md)

Этот документ — единая «истина» про то, **как мы делаем блоки**: от идеи до продакшина, включая особенности **Mobile Preview** в редакторе, превью, статический экспорт и деплой.

---

## 0) Технологический стек (кратко)

- **UI/Редактор:** React 18 + TypeScript + Vite
- **Стили:** Tailwind CSS + глобальные CSS-переменные дизайн-системы
- **Состояние:** Zustand
- **Иконки:** Lucide через `NbIcon` + поддержка SVG (бренды) через медиатеку (см. `docs/guides/ICONS.md`)
- **Превью блоков:** `html2canvas` (в браузере) + кэш `localStorage`
- **ZIP превью:** `JSZip` (в браузере)
- **Импорт ZIP на сервере:** `adm-zip` (Node CLI)
- **Продакшин-деплой:** `scripts/deploy.sh` (build → backup → publish)
- **Статический экспорт:** `scripts/export-site.mjs` (рендер блоков в HTML + sitemap/robots)

---

## 0.1) Фундамент (закрепление, 2026‑02‑26)

Это “якорные” правила, чтобы любой агент/разработчик делал блоки одинаково и без регрессий.

### Канонический способ создать блок

- Создаём блок **только** через генератор:
  - `npm run gen:block -- --blockId=<id> --blockName="<Name>" --category=<category> --template=<hero|cards|text>`
- Для агента/CI (без вопросов в терминале) используем `--non-interactive` и передаём параметры явно.
- Реестр блоков (`frontend/src/core/generatedBlockLoaders.ts`) обычно перегенерируется автоматически.
  - Если генератор запускался с `--no-regenRegistry` — вручную выполнить `npm run gen:block-registry`.

### Schema: жёсткий контракт табов/секций

- `tab` допустим только: `content` или `layout`.
- `section` допустим только: `background | content | media | links | other`.
- Важно: `links` — это **section**, а не tab.
  - Ошибка вида `tab: 'links'` считается невалидной и ломает строгую проверку.

### Ширина секции: не ломаем пресеты

- Пресеты ширины/отступов живут во вкладке «Макет» и приходят в `props.layout`.
- Внутри блока **нельзя** “дополнительно” зажимать контент через Tailwind `max-w-*` (например `max-w-3xl/max-w-5xl`) поверх `layout.contentWidth`.
  - Иначе пресеты ширины визуально “не работают”.

### CTA: единая кнопка дизайн‑системы

- Любая CTA‑кнопка должна иметь базовый класс `global-button` (и при необходимости `global-button--secondary`).
  - Не задаём вручную цвета/радиусы/шрифты у кнопок внутри блоков.

### Минимум проверок после правок

- На один блок: `npm run validate-blocks -- --only <block-id> --strict`
- На весь проект: `npm run build:check`

---

## 1) Архитектура блока (единый контракт)

### 1.1. Что такое «блок»
Блок — это модуль с:
- `id` (тип блока, например `text-magazine-06`)
- `category` (например `text`, `hero`, `advantages`)
- `name`, `description`
- `getDefaultData()` (дефолтные данные)
- `schema` (описание настроек для панели свойств)
- `Editor` (рендер в редакторе)
- (опционально) `Preview` (специальный облегченый рендер для генерации превью)

### 1.2. Структура папки блока (рекомендуемая)

- `frontend/src/blocks/<block-id>/index.ts`
- `frontend/src/blocks/<block-id>/data.ts`
- `frontend/src/blocks/<block-id>/schema.ts`
- `frontend/src/blocks/<block-id>/Editor.tsx`

### 1.2.1. Быстро создать новый блок (generator + проверка качества)

**Создать каркас:**

- `npm run gen:block -- --blockId=hero-modern-01 --blockName="Hero Modern 01" --category=hero --template=hero`

Генератор создаёт папку блока в `frontend/src/blocks/<block-id>/` и базовые файлы (`index.ts`, `data.ts`, `schema.ts`, `Editor.tsx`), а также:

- добавляет `preview: '/screenshots/<block-id>.svg'` в meta/definition (как быстрый placeholder)
- создаёт placeholder превью `fotos/screenshots/<block-id>.svg`
- создаёт `demo.ts` (готовый Block-объект для быстрых вставок/проверок)

**После генерации обязательно:**

- если запускали генератор с `--no-regenRegistry`, то вручную обновить реестр: `npm run gen:block-registry`
- проверить базовые дефолты в `data.ts`, чтобы блок выглядел как “готовая демо-секция”
- добавить inline-редактирование для коротких текстов через `EditableText` (см. чеклист ниже)
- если в блоке есть изображения (в т.ч. внутри `repeater.fields`) — добавить `${key}Alt` и использовать его в `alt` при рендере (для новых блоков: `makeImageWithAltSchema`, `makeBackgroundImageSchema`).

Реестр блоков (важно):

- `frontend/src/core/generatedBlockLoaders.ts` — автогенерируемый файл (не редактировать вручную)
- `frontend/src/core/BlockRegistry.ts` импортирует `BLOCK_LOADERS` из generated-файла
- генератор сканирует папки `frontend/src/blocks/*` и ожидает в `index.ts` export вида `export const <Name>: BlockDefinition = { ... }`
- если генератор не смог определить export name, приведите `index.ts` к этому паттерну и перезапустите `npm run gen:block-registry`

**Проверка качества (валидатор):**

- `npm run validate-blocks` — прогон по всем блокам
- `npm run validate-blocks -- --only <block-id>` — прогон одного блока
- `npm run validate-blocks -- --strict` — превращает часть предупреждений в ошибки

**Автофикс (пока точечный, безопасный):**

- `npm run validate-blocks -- --fix` — пытается автоматически привести `schema.ts` к виду `export const schema: BlockSchema = { ... }` (там, где это возможно без гадания)

### 1.3. Принцип обновления данных
- В редакторе данные блока меняются через `props.onUpdate(...)`.
- В наших блоках часто применяется паттерн **merge**: `onUpdate({ ...d, ...patch })`, чтобы не терять поля.

### 1.4. Важное правило React
Нельзя делать `return` до всех хуков / нельзя вызывать хуки условно. Иначе получим ошибки типа “Rules of Hooks” (мин. React error #310).

### 1.5. Категории блоков и `_shared` — наш фундамент масштабирования

Когда блоков становится десятки/сотни, самое важное — чтобы они:
- группировались и находились в библиотеке,
- развивались без копипасты,
- наследовали единые паттерны (фон/тон/типографика/поведение),
- не ломали редактор и экспорт при правках в одном месте.

Это решаем двумя слоями:
1) **Категории** — семантика и навигация (что это за блок и где его искать).
2) **`frontend/src/blocks/_shared/`** — общие строительные “кирпичи” для блоков (схемы/компоненты/утилиты), чтобы не размножать одинаковый код.

#### 1.5.1. Что такое `category` и где она задаётся

- `category` — это **тег-группа** блока (например: `hero`, `text`, `pricing`, `shop`).
- Категория хранится в **самом блоке**: в `frontend/src/blocks/<block-id>/index.ts` в объекте `BlockDefinition`.
- Категория попадает в мету блока через реестр: `frontend/src/core/BlockRegistry.ts` читает `block.category`.

Важно:
- Категория — это **контракт для UI** (сортировка/фильтры/вкладки библиотеки блоков, админ-управление).
- Для некоторых категорий есть **особая логика**. Например, `menu` при добавлении превращается в глобальный header (см. `frontend/src/store/editorStore.ts` → `addBlock`).

#### 1.5.2. Как добавить новую категорию (правильный минимум)

1) Добавить новое значение в union `BlockCategory`:
  - `frontend/src/types/index.ts` → `export type BlockCategory = ... | 'myCategory'`.
2) В новом блоке указать `category: 'myCategory'`.
3) Убедиться, что блок появляется в библиотеке:
  - блок должен быть зарегистрирован в `frontend/src/core/BlockRegistry.ts` (в `BLOCK_LOADERS`).
  - библиотека блоков использует `category` для навигации/фильтрации (см. `frontend/src/components/Gallery/BlockGalleryModal.tsx`).

Рекомендация:
- Если категория новая и подразумевает “семейство” блоков, почти всегда стоит сразу заложить папку в `_shared` под общие части (см. ниже).

#### 1.5.3. Что такое `blocks/_shared` и что туда складываем

`frontend/src/blocks/_shared/` — это **библиотека общих модулей**, которые используются многими блоками.

Туда кладём только то, что:
- повторяется минимум в 2 блоках, либо очевидно станет повторяться,
- влияет на единообразие дизайн-системы,
- удобно тестировать/править централизованно,
- не привязано к конкретному `blockId`.

Типичные виды “общего”:
- **Schema helpers** (генераторы кусочков `schema.ts`). Примеры:
  - `sectionSkinSchema.ts` → `makeSectionSkinSchema()` (legacy/hybrid)
  - `sectionSkinTokensSchema.ts` → `makeSectionSkinTokensSchema()` (tokens-first)
- **Skin/тон/фон** (единая логика контраста). Пример: `blockSkin.ts` → `computeBlockSkin()`.
- **UI-компоненты для семейства** (карточки/сетки/редакторы повторяющихся структур).
  - Пример: `_shared/products/ProductCardUniversal01View.tsx` — универсальный рендер карточки товара.
  - Пример: `_shared/menu/menuMagazineSchema.ts` и `_shared/menu/MenuMagazineEditor.tsx` — общий слой для меню.
  - Пример: `_shared/grids/bentoGridSchema.ts` и `_shared/grids/BentoGridEditor.tsx` — общий слой для bento-сеток.

Анти-паттерны для `_shared`:
- хранить “проектные” данные (localStorage, запросы к API) — `_shared` должен быть максимально чистым,
- делать логику, зависящую от конкретного блока по `id` (это должно жить в самом блоке),
- смешивать в одном файле “схему”, “default data” и “Editor” без необходимости (лучше разнести по смыслу).

---

## 1.6) Единый стандарт настроек блоков (убираем разношёрстность)

Цель: чтобы **любой блок** имел предсказуемые настройки — одинаковые для ссылок/картинок/фона/цветов.

### 1.6.1. Секции в панели настроек

`SchemaBasedSettings` группирует поля по секциям:
- **Фон** (`background`)
- **Контент** (`content`)
- **Медиа** (`media`) — изображения/файлы/иконки
- **Ссылки** (`links`) — всё, что ведёт куда-то
- **Прочее** (`other`)

Рекомендация: в `schema.ts` для полей явно задавайте `section`, чтобы UI был одинаковым во всех блоках.

**Вкладки панели свойств блока — ровно две: «Контент» и «Макет».**

- **«Контент»** — место, где показываются schema‑настройки: фон/контент/медиа/ссылки/прочее.
- **«Макет»** — только геометрия секции (ширина/отступы/высота, включая mobile) и **пресеты**.
  - Schema‑поля должны попадать в «Макет» **только** при явном `tab: 'layout'` и только если это реально пресет/геометрия.
  - Не кладём в `tab: 'layout'` фон/медиа/ссылки/эффекты/типографику — это всегда «Контент».

**По умолчанию все группы schema закрыты** (пользователь раскрывает нужное сам).

### 1.6.2. Фон и тон: два допустимых стандарта

Исторически у нас был **legacy skin** (хардкодные цвета/классы). После внедрения глобальных токенов появился **tokens-first skin** (через CSS vars), который лучше совместим с **пресетами**.

Допустимы два варианта:

**Вариант A (legacy/hybrid, совместимость):**
- В `schema.ts` подключаем `makeSectionSkinSchema()`.
- В `Editor.tsx`/`index.ts` используем `computeBlockSkin(data)`.

Даёт единое:
- `backgroundPreset` (transparent/light/dark/gradient/custom)
- `autoTone` + `tone`
- `useCustomTextColors` + `textColor` + `mutedTextColor`

**Вариант B (tokens-first, рекомендовано для новых блоков):**
- В `schema.ts` подключаем `makeSectionSkinTokensSchema()`.
- В рендере используем только CSS vars: `var(--color-*)`.

Даёт:
- `backgroundToken` (background/surface/primary/secondary/accent/text)
- `tone` (dark/light)

#### Tokens-first фундамент фона (рекомендовано для новых блоков, когда нужно больше чем токен)

Если блоку нужен “мощный” фон как инструмент дизайна (токен / градиент / фото+затемнение / видео+затемнение), используем единый фундамент:

- В `schema.ts`: `makeSectionBackgroundFoundationTokensSchema()` из `frontend/src/blocks/_shared/sectionSkinTokensSchema.ts`
- В `Editor.tsx`: можно использовать `computeBlockSkinTokens(data)` — он поддерживает `backgroundMode` (token/gradient/image/video)

Важно:
- Режим **видео** требует, чтобы блок реально рендерил `<video>` слоем (иначе будет постер/фоллбек).
- `skin.background` нужно применять как CSS `background` (а не `backgroundColor`), потому что фундамент может вернуть градиент/слои/`url(...)`.
- Для ассетов `nb-asset://...` фоновые URL должны быть резолвнуты на уровне блока (хуком `useAssetUrlResolver()`), потому что `computeBlockSkinTokens()` сам не может вызывать React hooks.
  - Стандартный способ: `useBlockSkinAuto(data)` из `frontend/src/blocks/_shared/useBlockSkinAuto.ts` (он резолвит фоновые поля `sectionBgImage`/`sectionBgVideoPoster` и возвращает skin как в media-блоках).

#### Legacy фундамент фона (совместимость)

`makeSectionSkinSchema()` теперь поддерживает “режим фона” (`backgroundMode`) и его можно конфигурировать опциями.

Рекомендация:
- Оставляем legacy блоки на `backgroundMode = legacy` по умолчанию (чтобы не ломать внешний вид).
- Режимы `image/video` включаем только в тех блоках, где реально есть медиа-слой (или где достаточно постера).

#### Шаблон секции (Вариант A: legacy/hybrid)

Идея: любой блок рендерится как `<section>` с единым управлением фоном и контрастом.

1) В `schema.ts` подключаем фон/skin:

```ts
import { makeSectionSkinSchema } from '@/blocks/_shared/sectionSkinSchema'

export const schema: BlockSchema = {
  ...makeSectionSkinSchema({ backgroundSection: 'background', contentSection: 'content', includeTextColorOverrides: true }),
  // ...остальные поля
}
```

2) В `Editor.tsx` получаем skin и применяем:

```tsx
import { computeBlockSkin } from '@/blocks/_shared/blockSkin'

const skin = computeBlockSkin(data)

return (
  <section style={{ background: skin.background }}>
    <h2 className={`${skin.toneTitleClass} nb-h1`} style={skin.titleStyle}>...</h2>
    <div className={`${skin.toneMutedClass} nb-body`} style={skin.mutedStyle}>...</div>
  </section>
)
```

Важно:
- `skin.toneTitleClass / skin.toneMutedClass` дают базовый Tailwind‑тон (светлый/тёмный).
- `skin.titleStyle / skin.mutedStyle` используются для **ручных цветов**, если включено `useCustomTextColors`.

#### Переопределить цвета текста вручную (когда и как)

Когда авто‑контраст “не угадывает” (например, сложный фон, бренд‑цвета, прозрачная секция), включаем:

- `useCustomTextColors: true`
- `textColor` — основной текст/заголовки
- `mutedTextColor` — вторичный текст/подписи

Паттерны применения:
- для заголовков/ключевых надписей: `style={skin.titleStyle}`
- для вторичного текста: `style={skin.mutedStyle}`

Если нужно применить цвета не через `computeBlockSkin`, а точечно, используйте утилиту:

```ts
import { getTextColorOverrides } from '@/blocks/_shared/textColorOverrides'
const { textStyle, mutedStyle } = getTextColorOverrides(data)

#### Шаблон секции (Вариант B: tokens-first)

1) В `schema.ts` подключаем токеновый skin:

```ts
import { makeSectionSkinTokensSchema } from '@/blocks/_shared/sectionSkinTokensSchema'

export const schema: BlockSchema = {
  ...makeSectionSkinTokensSchema({ backgroundSection: 'background', contentSection: 'content' }),
  // ...остальные поля
}
```

2) В `Editor.tsx`/`index.ts` берём `backgroundToken/tone` и применяем через CSS vars:

```tsx
const tone = String(data?.tone || 'dark') === 'light' ? 'light' : 'dark'
const bg = String(data?.backgroundToken || 'background')

const tokenVar = (t: string) => (t === 'surface'
  ? 'var(--color-surface)'
  : t === 'primary'
    ? 'var(--color-primary)'
    : t === 'secondary'
      ? 'var(--color-secondary)'
      : t === 'accent'
        ? 'var(--color-accent)'
        : t === 'text'
          ? 'var(--color-text)'
          : 'var(--color-background)'
)

const titleColor = tone === 'light' ? 'var(--color-background)' : 'var(--color-text)'
const mutedColor = tone === 'light'
  ? 'color-mix(in srgb, var(--color-background) 82%, transparent)'
  : 'var(--color-text-muted)'

return (
  <section style={{ background: tokenVar(bg) }}>
    <h2 className="nb-h1" style={{ color: titleColor }}>...</h2>
    <div style={{ color: mutedColor }}>...</div>
  </section>
)
```
```

#### Типографика (desktop/mobile) — стандарт

Для блоков, где есть заголовок/подзаголовок/лид, подключаем пресет типографики:

```ts
import { makeTypographyDesktopMobileSchema } from '@/blocks/_shared/schemaPresets'

export const schema: BlockSchema = {
  ...makeTypographyDesktopMobileSchema({ section: 'content' }),
}
```

Контракт данных:
- значения хранятся в `data.typography.{titleDesktopPx,titleMobilePx,subtitleDesktopPx,subtitleMobilePx}`

Применение в рендере:

```tsx
import { resolveHeroTypography } from '@/blocks/_shared/heroTypography'

const forceMobile = props?.viewMode === 'mobile'
const { titleSize, subtitleSize } = resolveHeroTypography(data, { forceMobile })

// Блок задаёт только --nb-font-size; семейство шрифтов/вес/line-height берём из global design.
const titleStyle = titleSize ? ({ ['--nb-font-size' as any]: titleSize } as React.CSSProperties) : undefined
const subtitleStyle = subtitleSize ? ({ ['--nb-font-size' as any]: subtitleSize } as React.CSSProperties) : undefined

return (
  <>
    <h2 className="nb-h1" style={titleStyle}>...</h2>
    <div className="nb-h2" style={subtitleStyle}>...</div>
  </>
)
```

### 1.6.3. Ссылки — только через `type: 'link'`

Если поле является ссылкой (CTA, "Подробнее", телефон, email, файл, popup, якорь), то:
- в `schema.ts` это **только** `type: 'link'`
- в рендере нормализуем через `normalizeLink()` или отдаём значение как есть (рендерер ссылок всё приведёт)

Запрещённый паттерн:
- URL хранится в `type: 'text'`/`textarea`.

### 1.6.4. Любая картинка должна иметь ALT

Стандарт:
- если в блоке есть поле `image` (или `logo`, `photo`, `backgroundImage` и т.п.), то рядом должно быть поле `${key}Alt`.
- правило действует и для вложенных изображений (например, внутри `repeater.fields`).
- для новых блоков используем пресеты из `frontend/src/blocks/_shared/schemaPresets.ts`:
  - `makeImageWithAltSchema(...)`
  - `makeBackgroundImageSchema(...)` (для опционального фонового изображения + затемнения)

Важно: одного поля `${key}Alt` в `schema.ts` недостаточно — его нужно реально протягивать в рендер.

- В `Editor.tsx` / shared-редакторах используем резолвер `resolveImageAlt(data, key, fallback)` из `frontend/src/utils/resolveImageAlt.ts`.
- В качестве `fallback` лучше подставлять осмысленный текст из контекста: `title`, `caption`, `name`, `chapter`, `year`, либо “Слайд N/Кадр N”.
- Пустой `alt` (`''`) допустим только если изображение **строго декоративное** (и тогда обычно дополнительно ставим `aria-hidden` / `role="presentation"`).

### 1.6.5. Автоматический аудит несоответствий

Чтобы видеть, где блоки “вразнобой”, используем:
- `npm run audit:blocks`

Это выводит список схем, где:
- нет `makeSectionSkinSchema()`
- есть изображения без `*Alt`
- ссылки сделаны через `text` вместо `link`
- переопределение цветов текста реализовано нестандартно

#### 1.5.4. Как проектировать `_shared` под новую категорию/семейство

Если создаём семейство (например, новые `features-*` или `form-*`), действуем так:

1) Заводим папку: `frontend/src/blocks/_shared/<domain>/`.
2) Выносим туда:
  - `...Schema.ts` (или несколько) — общий фрагмент schema, который нужен всем блокам семейства,
  - `...Editor.tsx` / `...View.tsx` — общий компонент, который рендерит повторяющийся кусок UI,
  - `...Default.ts` — дефолты/нормализацию (если они одинаковые),
  - типы данных (если они общие и стабильные).
3) В самих блоках оставляем только:
  - `id/name/description/category`,
  - подключение общих модулей,
  - уникальный layout/вариант сетки/уникальные поля.

Практическое правило по границе ответственности:
- `blocks/<block-id>/...` отвечает за **уникальность**.
- `blocks/_shared/...` отвечает за **повторяемость и стандарты**.

#### 1.5.5. Мини-шаблон: новая категория + первый блок

Чеклист (без лишней философии):
- Добавили `'newCategory'` в `BlockCategory`.
- Создали `frontend/src/blocks/_shared/newCategory/` и вынесли туда общие: schema/виджеты/типы.
- Создали блок `frontend/src/blocks/newCategory-01/` (index/data/schema/Editor).
- Прописали loader в `frontend/src/core/BlockRegistry.ts`.
- Проверили добавление блока и поведение в Mobile Preview.

---

## 2) Layout и «Mobile Preview» — фундаментальное правило

### 2.1. Почему Mobile Preview особенный
Tailwind брейкпоинты (`md:`, `lg:`) завязаны на **viewport браузера**, а не на ширину холста внутри редактора.
Поэтому в редакторе введён режим **Mobile Preview**, где блоки **принудительно** переключаются на мобильную раскладку.

### 2.2. Как это устроено в коде
`Canvas` передаёт в блок `viewMode` (`desktop | mobile`).
Внутри блока используем:
- `const forceMobile = props?.viewMode === 'mobile'`

И дальше **в ключевых местах**:
- гриды: `forceMobile ? 'grid-cols-1' : 'lg:grid-cols-12 ...'`
- колонки текста: `forceMobile ? 'columns-1' : 'md:columns-2/3'`
- sticky: отключать на мобайле (`sticky && !forceMobile ? 'lg:sticky ...' : ''`)
- reorder (если нужно): на мобайле лучше складывать **контент сверху**, вторичные элементы вниз

### 2.3. Обязательные требования к новым блокам
Для каждого блока делаем **две сетки**:
- Desktop: «богатая» журнальная сетка (12 колонок, aside, карточки, etc.)
- Mobile Preview: всегда **одна колонка**, читаемые отступы, без “ломающего” sticky

Чеклист Mobile:
- ✅ всё в один столбец (без двух колонок и без side-by-side)
- ✅ order осмысленный (картинки/aside не “вклиниваются” странно)
- ✅ заголовки/кегль/интерлиньяж не съезжают
- ✅ кликабельные элементы не слишком мелкие
- ✅ нет горизонтального скролла

### 2.4. Глобальная типографика (заголовки/подзаголовки) — фундамент

Для всех новых блоков **обязательно** используем типографику из Global Design:

- Заголовки: класс `nb-h1` (задаём только `--nb-font-size`, остальное — из глобальных переменных)
- Подзаголовки/текст: `nb-h2` / `nb-body`
- “Сильная” жирность для мелких заголовков (карточки/summary): `nb-strong`

Источник: `frontend/src/index.css` + применение переменных из Global Design в `frontend/src/utils/useGlobalDesign.ts`.

#### 2.4.X. Реальные веса шрифтов (важно)

В редакторе и в продакшн-экспорте **применяются только те веса**, для которых реально подключены `@font-face` (оффлайн-набор).
Если выбрать вес, которого нет в сборке, браузер может:
- подставить ближайший доступный вес,
- или уйти на fallback-шрифт.

Правило для блоков:
- не хардкодить `font-semibold`/`font-bold` на элементах с `nb-h1`/`nb-body` — иначе глобальные веса из Global Design не будут работать.

Диагностика:
- сервис-страница `/_ _typography-smoke` показывает, какие веса реально доступны и что загрузилось в браузере.

Как добавить недостающий вес в оффлайн-набор (пример):
- `npm run fonts:add-weights -- --family "Unbounded" --weights 300`

#### 2.4.1. Типографика Desktop/Mobile — единый контракт (важно для Mobile Preview)

Поскольку Mobile Preview в редакторе меняет **ширину контейнера**, а не viewport, Tailwind брейкпоинты (`md:`, `lg:`) не подходят для контроля кегля заголовков.
Поэтому для всех новых блоков используем единый контракт:

- В `schema.ts` подключаем `makeTypographyDesktopMobileSchema(...)` из `frontend/src/blocks/_shared/schemaPresets.ts`.
  - Это добавляет настройки типографики (desktop/mobile) в `data.typography`.
- В `Editor.tsx` вычисляем `forceMobile` и получаем размеры через `resolveHeroTypography(data, { forceMobile })` из `frontend/src/blocks/_shared/heroTypography.ts`.
- В разметке заголовков задаём только `--nb-font-size`, а сами стили берём из классов `nb-h1` / `nb-h2` / `nb-body`.

Практическое правило:
- **layout** переключаем через `forceMobile` (1 колонка vs 12 колонок),
- **кегль** тоже переключаем через `forceMobile` (через `resolveHeroTypography`, а не через Tailwind `md:`).

### 2.5. Фон секции + авто-контраст (тон) — обязательный паттерн

Для **новых** блоков (особенно с `qualityGate: 'new'`) используем tokens-first паттерн, чтобы блоки автоматически наследовали пресеты/токены и выглядели одинаково:

**Вариант 1 (простой, tokens-first):**
- В `schema.ts` подключаем `makeSectionSkinTokensSchema()`.
- В рендере используем токены через CSS vars (`var(--color-*)`) и тон (`tone`).

**Вариант 2 (рекомендовано, когда нужен “сильный” фон): tokens-first фундамент фона**
- В `schema.ts`: `makeSectionBackgroundFoundationTokensSchema()`.
- В рендере: `computeBlockSkinTokens(data)`.
- ВАЖНО: применять фон только так: `style={{ background: skin.background }}`.
  - Не использовать `backgroundColor`, потому что фундамент может вернуть градиент/слои/`url(...)`.
- ВАЖНО: если пользователь может выбрать фон/постер из «личных файлов» (`nb-asset://...`), используйте `useBlockSkinAuto(data)` в React‑рендере (он резолвит ассеты и считает skin корректно).
- ВАЖНО (видео): режим `backgroundMode: 'video'` требует реального `<video>` слоя в `Editor.tsx`.
  - `skin.background` в этом режиме — это **постер** (CSS‑фоллбек), а не “проигрывание видео”.
  - `sectionBgVideoSrc` тоже может быть `nb-asset://...`, поэтому его нужно резолвить в React‑рендере через `useAssetUrlResolver()` (хука `useBlockSkinAuto` для videoSrc недостаточно — он резолвит только `sectionBgImage`/`sectionBgVideoPoster`).

Copy‑paste паттерн (Editor.tsx, фон‑видео + overlay):

```tsx
import { useBlockSkinAuto } from '@/blocks/_shared/useBlockSkinAuto'
import { tokenColorVar } from '@/blocks/_shared/blockSkin'
import { useAssetUrlResolver } from '@utils/useAssetUrlResolver'

export function MyBlockEditor(props: any) {
  const d = props?.data || {}
  const resolveUrl = useAssetUrlResolver()
  const skin = useBlockSkinAuto(d)

  const backgroundMode = String(d?.backgroundMode || 'token')
  const videoSrc = backgroundMode === 'video' ? resolveUrl(String(d?.sectionBgVideoSrc || '').trim()) : ''
  const poster = resolveUrl(String(d?.sectionBgVideoPoster || '').trim())

  const overlayEnabled = d?.sectionBgMediaOverlayEnabled !== false
  const overlayOpacity = Math.max(0, Math.min(90, Number(d?.sectionBgMediaOverlayOpacity ?? 45) || 45))
  const overlayToken = String(d?.sectionBgMediaOverlayToken || '').trim()
  const overlayColorRaw = String(d?.sectionBgMediaOverlayColor || '').trim()
  const overlayColor = overlayColorRaw || (overlayToken ? tokenColorVar(overlayToken) : 'var(--color-text)')

  const background = backgroundMode === 'video'
    ? (poster ? `url(${poster}) center/cover no-repeat` : tokenColorVar(d?.backgroundToken || 'background'))
    : skin.background

  return (
    <section className={backgroundMode === 'video' ? 'relative overflow-hidden' : undefined} style={{ background }}>
      {backgroundMode === 'video' ? (
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {videoSrc ? (
            <video className="absolute inset-0 w-full h-full object-cover motion-reduce:hidden" src={videoSrc} poster={poster || undefined} autoPlay muted loop playsInline preload="metadata" />
          ) : null}
          {overlayEnabled && overlayOpacity > 0 ? (
            <div className="absolute inset-0" style={{ backgroundColor: overlayColor, opacity: overlayOpacity / 100 }} />
          ) : null}
        </div>
      ) : null}

      <div className={backgroundMode === 'video' ? 'relative' : undefined}>
        {/* контент */}
      </div>
    </section>
  )
}
```

**Legacy/hybrid (только совместимость):**
- Для старых блоков допускается `makeSectionSkinSchema()` + `computeBlockSkin(d)` (как в `gallery-magazine-*`).
- Новые блоки на legacy/hybrid переводим только осознанно (обычно это ухудшает наследование пресетов).

### 2.6. Кнопки — только из Global Design

Чтобы CTA выглядели одинаково во всех блоках:

- Используем `global-button` (цвет/радиус/шрифт/анимации берутся из Global Design)
- Для размеров/адаптива используем `nb-cta` (масштабируется на мобайле через `--mobile-button-scale`)
- Для вторичного действия — `global-button global-button--secondary` (без отдельных “самодельных” кнопок)

### 2.7. Скругления (карточки/поверхности/фото) — только из Global Design

Чтобы не было «разношёрстности» между блоками, **не хардкодим** `rounded-*` для карточек/поверхностей/фото.

Используем только унифицированные классы из `frontend/src/index.css`:

- Поверхности (карточки, контейнеры, плашки): `nb-surface`
- Поверхности с базовым padding (карточки/хайлайты): `nb-card`
- Медиа (обёртка или само `img/video`, с overflow clipping): `nb-media`

Эти классы читают глобальные переменные `--surface-radius` и `--media-radius`, которые задаются из **Глобальных настроек дизайна** (см. `frontend/src/utils/useGlobalDesign.ts`).

Практическое правило по тексту на поверхностях:
- `nb-surface` / `nb-card` по умолчанию — **светлая поверхность** (плашка/карточка), поэтому внутри **текст должен быть тёмным**.
  - Ставим `text-night` на контейнер поверхности.
  - Вторичный текст — `text-slate`.
  - Если в конкретном блоке делаете тёмную поверхность — меняйте цвет текста через overrides/стили осознанно.

Исключения допускаются только осознанно (например, декоративный glow/shape), но для UI-карточек и фото — всегда через `nb-*`.

### 2.7.1. Наследование толщины бордера и силы тени (Global Design)

Чтобы новые глобальные настройки **толщины бордера** и **силы тени** работали без правок каждого блока:

- Для бордера используем Tailwind-утилиты `border` / `border-2` / `border-4` **на элементах с** `nb-surface | nb-card | nb-media`.
  - Толщина бордера берётся из CSS-переменной `--nb-border-width`.
- Для тени используем только наши классы `shadow-nordic` / `shadow-nordic-lg`.
  - Не используем `shadow-sm/shadow-md/shadow-2xl`, потому что они не масштабируются глобальным слайдером.
  - Сила тени управляется CSS-переменными `--nb-shadow-scale` и `--nb-shadow-alpha`.

Практическое правило:
- «Карточка/плашка/контейнер» → `nb-surface border ... shadow-nordic`
- «Медиа (обёртка картинки/видео)» → `nb-media border ... shadow-nordic`

### 2.8. Иконки — только через библиотеку (Icon Picker)

Для всех новых блоков иконки **не задаём строкой** (типа `"fas fa-star"`).

Правильно:
- В `schema.ts` используем поле `type: 'icon'` (это открывает встроенную библиотеку иконок в попапе).
- Значение хранится объектом `{ icon, style, color }`.
- В `Editor.tsx` рендерим как `<i className={\`${style} ${icon}\`} style={{ color }} />`.

Референс: `advantages-magazine-02` (поле `items.icon`).

### 2.9. Element Overrides (переопределения элементов) — контракт и «пустое = наследовать»

**Зачем:** это слой, который позволяет в каждом блоке точечно менять стиль (заголовок/подзаголовок/кнопка) **без** копипасты дизайн-логики.

**Единый контракт хранения:**
- Desktop: `data.overrides.elements[elementKey]` — карта по ключам элементов.
- Mobile слой: `data.overrides.elementsMobile[elementKey]`.
  - В режиме `viewMode === 'mobile'` блок должен применять **effective overrides**: `merge(elements, elementsMobile)`.
- `elementKey` — строка вроде `title`, `subtitle`, `primaryButton`.

**Критичное правило:** пустая строка `''` в override = **наследовать** (не подставлять дефолт и не «чинить» автоматически).

**Правильные хелперы (источник истины):**
- Считывание: `getElementOverridesMapByView(data.overrides, props.viewMode)`
- Тексты: `buildTextOverrideStyle(elementOverrides)`
- Кнопки: `buildButtonOverrideStyle(elementOverrides)`

Практика в блоке:
- Берём `elements = getElementOverridesMapByView(data.overrides, props.viewMode)`
- Для каждого элемента делаем `style={{ ...baseStyle, ...buildTextOverrideStyle(elements.title) }}`

### 2.9.1. On-canvas Overrides Popover (клик на холсте) — как подключать правильно

**Что это:** поповер быстрых переопределений, который открывается по клику на элементе прямо на холсте.

**Где реализовано:**
- UI поповера: `frontend/src/components/Overrides/InlineElementOverridesPopover.tsx`
- Реестр overrides (источник полей/quickOnCanvas): `frontend/src/overrides/blockOverridesRegistry.ts`

**Контракт клика/якоря:**
- Любой кликабельный элемент, который должен открывать поповер, размечаем `data-nb-override-key="<elementKey>"`.
  - Рекомендуемый способ: `dataNbOverrideKey('<elementKey>')`.
  - `elementKey` должен быть **стабильным и смысловым**: `title`, `subtitle`, `primaryButton`.
  - Нельзя использовать CSS-классы/селекторы как ключи.

**Правило синхронизации (критично):**
- Ключи должны совпадать 1:1 в трёх местах:
  1) разметка в `Editor.tsx` (`data-nb-override-key`)
  2) чтение/применение overrides в `Editor.tsx` (`elements.<key>`; эффективные desktop/mobile)
  3) список `elements` в `frontend/src/overrides/blockOverridesRegistry.ts`

**Какие поля попадают в поповер:**
- Popover показывает поля элемента с `quickOnCanvas: true`.
- Если ни одно поле не помечено — показывает первые 4 поля как fallback.

**Ссылки для CTA (важная UX-деталь):**
- Для кнопок (например `primaryButton`) в overrides registry добавляем поле `link`:
  - `type: 'link'` (контракт `LinkValue`, см. `frontend/src/utils/linkContract.ts`)
  - `quickOnCanvas: true`
- В рендере делаем «эффективную ссылку»:
  - `override = normalizeLink(elements.primaryButton?.link)`
  - `data = normalizeLink(d.primaryLink)`
  - `effective = override.href ? override : data`
  - и уже `href/target/rel` берём из `effective`
- Семантика «пустое = наследовать» для ссылок: override считаем “пустым”, если после `normalizeLink()` нет `href`.

### 2.10. Node-блоки (дерево примитивов) — когда и как

**Что это:** блок рендерится из дерева узлов (`Text`, `Button`, `Media`, `Grid`, …) через `makeNodeBlockEditor()` + `NodeRendererTree`.

**Когда выбирать Node-подход:**
- нужен быстрый выпуск семейства блоков с единым поведением (inline-edit, overrides, экспорт),
- хочется минимизировать кастомный React в каждом блоке.

**Click-to-select Overrides в Node-блоках:**
- на нужных узлах задаём `overrideKey: 'title' | 'primaryButton' | ...`
- `NodeRenderer` в editor-режиме сам отправит выбор в `ctx.onSelectOverrideElement`.

**Печатающий текст (Node-блоки):**
- Эффект делается через `node.typing` у `Text`-узла.
- Важно про **редактор**: печать должна быть видна **на холсте** (WYSIWYG). Если текст печатается — inline‑редактирование для этого узла не включаем (или явно ставим `disableInlineEdit: true`), чтобы `contentEditable` не конфликтовал с анимацией.
- Важно про **экспорт**:
  - **ZIP export (file://):** печать делается через runtime `site.js` (без React) по `data-*` контракту. В HTML остаётся статичный fallback, чтобы без JS текст не пропадал.
  - **SEO/статический экспорт без runtime:** печать не должна быть критичной — контент остаётся статичным (без анимации).
- Для новых блоков обязательно даём настройку:
  - «Печатать 1 раз» (по умолчанию) → `typingLoop = false`
  - «По кругу (зациклить)» → `typingLoop = true`

Рекомендованные числовые настройки (для новых hero-node):
- `typingSpeedMs` — скорость (мс/символ)
- `typingStartDelayMs` — задержка старта (мс)

### 2.11. Медиа (медиабиблиотека) и `nb-asset://...` — что является истиной

**Как правильно добавлять изображения в schema:**
- Используем поле `type: 'image'` (или пресеты `makeImageWithAltSchema`, `makeBackgroundImageSchema`).
- Это открывает Media Gallery и сохраняет URL как строку (обычный путь `/fotos/...` **или** `nb-asset://<uuid>`).

**Рендер в редакторе (важно для Node-блоков):**
- `nb-asset://...` нужно резолвить в objectURL через `useAssetUrlResolver()`.
- Для Node-блоков это делается внутри `NodeRendererTree`.

**Экспорт ZIP / статика:**
- Экспорт собирает все используемые asset’ы и переписывает `nb-asset://<uuid>` в реальные файлы в `dist/assets/...`.

### 2.12. Новая дизайн-система: пресеты → токены → блоки (editor + export)

**Единый источник правды для CSS-переменных дизайн-системы:**
- Editor: `frontend/src/utils/useGlobalDesign.ts` (ставит CSS vars в приложение/канвас)
- Export: `frontend/src/utils/siteZipExport.ts` (встраивает те же vars в экспортируемый HTML)

**Наследование пресетов (вкладка «Стили» в Global Design — не путать с вкладками блока «Контент/Макет»):**
- пресеты меняют палитру/типографику/радиусы/кнопки на уровне Global Design,
- блоки наследуют это автоматически, если используют токены (`var(--color-*)`), типографику `nb-*` и кнопки `global-button`.

**Жёсткое правило:** новые блоки **не должны** «рисовать дизайн сами» (хардкод цветов/кнопок), иначе пресеты не работают.

### 2.13. Макет (обязательно): ширина/высота и пресеты

Это вкладка **«Макет»** в редакторе. Её нельзя забывать: она задаёт **геометрию секции** (ширину контента, отступы, высоту на desktop и mobile).

Важно: **фон/медиа/ссылки/эффекты/типографика настраиваются во вкладке «Контент»** через schema‑секции (`background/content/media/links/other`).

Если у блока есть “пресеты” именно как schema‑поля (например «вариант сетки», «плотность», «компоновка»), то:
- помечайте их `tab: 'layout'`,
- и держите их максимально геометрическими по смыслу (не визуальные стили).

**ПРЕСЕТЫ ширины (встроены в UI):**
- 📝 Узкий — `768px`
- 📄 Стандарт — `1140px`
- 🖼️ Широкий — `1440px`
- 🌐 Full Width — `100vw` (в UI это `contentWidth=100` и `contentWidthUnit='vw'`)

**Высота (тоже в «Макет»):**
- Desktop: `layout.minHeight` + `layout.heightUnit` (`auto|px|vh`)
- Mobile: `layout.mobile.minHeight` (если не задано — берём desktop)

**Как это работает в экспорте (важно):**
- Экспорт добавляет CSS‑переопределения для `layout.mobile.*` через `@media (max-width: 1024px)`.
- `layout.mobile.minHeight` применяется к wrapper’у блока (`div[data-block-id]`).
- `layout.mobile.padding*` применяются к **первому дочернему элементу** блока (`[data-block-id] > :first-child`) через `!important`.

Отсюда контракт для новых блоков:
- один корневой контейнер (обычно `section`), без Fragment на верхнем уровне;
- padding секции задаётся на корне из `props.layout.paddingTop/Right/Bottom/Left`.

**Жёсткое правило для новых блоков:**
- блок **не должен хардкодить** `max-width: 1140px` или фиксированную высоту,
- блок **обязан применять** `props.layout` (ширину, отступы, высоту; включая mobile override).

### 2.14. DOM/SSR правило (обязательно)

Экспорт страниц делается через **SSR** (`react-dom/server`), поэтому:
- В коде блока нельзя использовать `window/document/localStorage/...` без защиты `typeof window !== 'undefined'`.
- Любая логика, которая зависит от DOM (измерения, `getBoundingClientRect`, скролл, `matchMedia`) — только в editor-режиме и только с guard.

Автопроверка:
- `npm run validate-blocks -- --only <block-id> --strict` — в strict найденный «голый DOM» считается ошибкой.

### 2.15. QualityGate: "new" — строгие рейки для новых блоков

Если в `index.ts` стоит `qualityGate: 'new'`, то для блока действует строгий стандарт (чтобы блоки были похожи по структуре и не требовали переделок):

- **Макет обязателен:** блок должен применять `props.layout` (ширина/высота/мобилка).
- **ALT обязателен:** для каждого top-level поля `type: 'image'` (кроме фоновых) должно быть поле `<imageKey>Alt` и оно должно использоваться в `alt`.
- **Нет хардкода цветов:** нельзя `#hex`, `rgb()`, `hsl()` и Tailwind arbitrary цвета — используем токены `var(--color-*)`.

Это проверяет валидатор в `--strict`.

Автопроверка:
- `npm run validate-blocks -- --only <block-id> --strict`
- Для **новых** блоков (в `index.ts` стоит `qualityGate: 'new'`) валидатор требует, чтобы `Editor` использовал `props.layout`/`getLayoutValues`.
- (Fallback для старых/переходных случаев) если стоит placeholder `preview: '/screenshots/<id>.svg'`, блок тоже считается «новым» для целей проверок.

---

## 3) Превью блоков и публичные `/screenshots/<id>.jpg`

### 3.1. Два уровня превью
1) **В редакторе** превью генерируются браузером:
- `frontend/src/utils/blockPreviewCache.tsx`
- рендерим блок во внеэкранный контейнер и снимаем скрин `html2canvas`
- кладём в `localStorage` (кэш)

2) **На проде** превью живут как обычные файлы:
- публичный URL: `/screenshots/<blockId>.jpg`
- физически файлы должны лежать в `fotos/screenshots/` (попадают в `dist/screenshots/`)
- `scripts/deploy.sh` публикует `dist/screenshots` в корень сайта как `./screenshots`

### 3.2. Как получить реальные файлы скриншотов (без backend)
Браузер не может записать файлы на сервер. Поэтому workflow такой:

Самый простой способ (рекомендуется):
- `npm run screenshots:auto -- --ids <id1>,<id2>`
- (перегенерировать всё) `npm run screenshots:auto -- --all`

Этап A — генерация ZIP в UI:
- в модалке “Дизайн-блок” нажимаем **Экспорт превью**
- получаем `block-previews-*.zip` с файлами `screenshots/<id>.jpg|png`

Этап B — импорт ZIP на сервер + деплой:
- команда:
  - `npm run screenshots:publish -- --zip /path/to/block-previews.zip --clean` (ручной/низкоуровневый поток)

Что делает команда:
- распаковывает картинки в `fotos/screenshots/`
- запускает `npm run deploy` (build + публикация)

После этого URL вида `/screenshots/<id>.jpg` начнут открываться на проде.

### 3.3. Рекомендуемый способ: автогенерация «настоящих» скриншотов (CLI, без ручных кликов)

Мы считаем **источником истины** прод-рендер редактора, поэтому превью лучше снимать автоматически со страницы
`/__block-previews` (она рендерит все блоки в `viewMode="preview"`).

Самый удобный вариант — одна команда, которая делает export + publish + deploy:
- `npm run screenshots:auto -- --ids <id1>,<id2>`

Низкоуровневый режим (на сервере, через Puppeteer):
- все блоки:
  - `npm run screenshots:export`
- только нужные (например «Этапы»):
  - `npm run screenshots:export -- --ids steps-magazine-01,steps-magazine-02,steps-magazine-03,steps-magazine-04,steps-magazine-05,steps-magazine-06 --zip exports/block-previews-steps.zip`

Публикация на прод:
- `npm run screenshots:publish -- --zip exports/block-previews-steps.zip`

Что это даёт:
- ✅ всегда реальные превью именно того, что видят пользователи
- ✅ стабильный формат ZIP: `screenshots/<id>.jpg`
- ✅ не нужно вручную «Экспорт превью» в UI

---

## 4) Статический экспорт (SEO / чистый HTML)

### 4.1. Почему это важно
Нам нужен экспорт, понятный поисковикам и AI-поиску: чистый HTML, мета-теги, sitemap/robots.

### 4.2. Как подключить блок к `--static`
В `scripts/export-site.mjs`:
- добавить рендер-функцию `render<...>(block)`
- добавить `case '<block-id>'` в `renderBlock`

**⚠️ УСТАРЕЛО (legacy, до модульной системы).** Эти шаги нужны только если вы поддерживаете старый монолитный экспорт в `scripts/export-site.mjs`.
Для новых блоков добавляйте экспортёр через модульную систему (см. раздел 4.3).

Чеклист:
- ✅ все тексты через `escapeHtml`
- ✅ `nb-asset://<uuid>` поддерживается экспортом (реал-asset в `dist/assets/...`)
- ✅ без `<script>` (в статике всё чистим)
- ✅ сохраняем структуру заголовков (H1/H2/H3 по смыслу)
- ✅ responsive на проде обеспечивается Tailwind-классами + meta viewport

### 4.3. Модульная система экспорта (АКТУАЛЬНО) ✅

С января 2026 экспорт блоков полностью переведён на **модульную архитектуру**. Вместо монолитного switch-case в `export-site.mjs`, экспортёры живут в отдельных файлах и регистрируются через реестр (модули подключаются из `scripts/export/index.mjs`).

#### 4.3.1. Структура папки `/scripts/export/`

```
scripts/export/
├── index.mjs           # Главный вход, автозагрузка модулей
├── registry.mjs        # Реестр экспортёров (singleton)
├── utils.mjs           # Общие утилиты (escapeHtml, computeTextBlockSkin, ...)
├── MIGRATION_PLAN.md   # Документация по миграции
└── blocks/
    ├── hero.mjs        # hero-magazine-01..09 (9 блоков)
    ├── advantages.mjs  # advantages-magazine-01..06 (6 блоков)
    ├── steps.mjs       # steps-magazine-01..06 (6 блоков)
    ├── faq.mjs         # faq-magazine-01..06 (6 блоков) — с CSS-аккордеонами
    ├── text.mjs        # text-magazine, text-rich, text-accent (12 блоков)
    ├── gallery.mjs     # gallery-magazine-01..04 (4 блока) — с lightbox
    ├── products.mjs    # product-card-01..05, products-catalog-01 (6 блоков) — с фильтрами
    ├── pricing.mjs     # pricing-cards, pricing-table, calculator (7 блоков) — с переключателем периодов
    └── misc.mjs        # heading-magazine (1 блок, 10 вариантов)
```

**Итого: 57 блоков в модульном реестре.**

#### 4.3.2. Как добавить экспортёр для нового блока

**Шаг 1.** Выбрать подходящий модуль в `/scripts/export/blocks/` или создать новый.

**Шаг 2.** Написать функцию рендеринга:

```javascript
import { registerExporter } from '../registry.mjs'
import { escapeHtml, computeTextBlockSkin } from '../utils.mjs'
import { getLayoutValues } from './hero.mjs'

function renderMyBlock01(block) {
  const d = block?.data || {}
  const layout = block?.layout || {}
  const { contentWidth, paddingTop, paddingBottom, paddingLeft, paddingRight } = getLayoutValues(layout)
  const skin = computeTextBlockSkin(d)
  
  const anchorAttr = block?.anchor ? ` id="${escapeHtml(block.anchor)}"` : ''
  
  return `
<section${anchorAttr} style="padding:${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px;background:${skin.background}">
  <div class="mx-auto" style="max-width:${contentWidth}">
    <h2 class="${skin.toneTitleClass} nb-h1">${escapeHtml(d.title || '')}</h2>
    <p class="${skin.toneMutedClass} nb-body"${skin.mutedStyleAttr}>${escapeHtml(d.subtitle || '')}</p>
  </div>
</section>`.trim()
}

// Регистрация
registerExporter('my-block-01', renderMyBlock01)
```

**Шаг 3.** Если создали новый файл модуля, добавить импорт в `/scripts/export/index.mjs`:

```javascript
await import('./blocks/my-category.mjs')
```

**Шаг 4.** Проверить регистрацию:

```bash
node -e "import('./scripts/export/index.mjs').then(m => m.printRegistryInfo())"
```

#### 4.3.3. Доступные утилиты

**Из `utils.mjs`:**
- `escapeHtml(s)` — XSS-безопасный вывод текста
- `computeTextBlockSkin(d)` — автоматический tone на основе фона (возвращает `{ background, tone, toneTitleClass, toneMutedClass, titleStyle, mutedStyle, ... }`)
- `hexIsDark(hex)` — определение тёмный/светлый цвет
- `ensureRichTextHtml(s)` — конвертация plain text → HTML параграфы
- `sanitizeRichTextHtml(s)` — XSS санитизация rich text

**Из `hero.mjs`:**
- `getLayoutValues(layout)` — возвращает `{ contentWidth, paddingTop, paddingRight, paddingBottom, paddingLeft, minHeight }`
- `iconHtml(iconValue, fallbackColor)` — рендер FontAwesome иконки

#### 4.3.4. Интерактивные элементы в экспорте

Для интерактивности в статическом HTML используются **data-атрибуты** + runtime JS.

**FAQ аккордеоны (CSS-only, без JS):**
```html
<input type="radio" name="faq-group-xxx" id="faq-item-0" class="peer sr-only" checked>
<label for="faq-item-0" class="cursor-pointer ...">Вопрос</label>
<div class="hidden peer-checked:block">Ответ</div>
```

**Lightbox для галерей:**
```html
<button 
  data-nb-lightbox-tile="1"
  data-nb-lightbox-group="gallery-xxx"
  data-nb-lightbox-index="0"
  data-nb-lightbox-src="/photo.jpg"
  data-nb-lightbox-caption="Название">
  <img src="/photo.jpg" alt="...">
</button>
```

**Pricing переключатель периодов:**
```html
<section data-nb-pricing-calc data-nb-pricing-calc-id="calc-xxx" data-period="monthly">
  <button data-nb-calc-period-btn="monthly" data-cls-on="..." data-cls-off="..." data-style-on="..." data-style-off="..." aria-pressed="true">В месяц</button>
  <button data-nb-calc-period-btn="yearly" data-cls-on="..." data-cls-off="..." data-style-on="..." data-style-off="..." aria-pressed="false">В год</button>
  
  <div data-nb-calc-plan="basic" data-price-text-monthly="990 ₽" data-price-text-yearly="9 900 ₽">
    <span data-nb-calc-price-text>990 ₽</span>
  </div>
</section>
```

**Фильтры каталога товаров:**
- Inline `<script type="module">` в рендере блока
- data-атрибуты: `data-nb-catalog`, `data-chip`, `data-nb-catalog-search`, `data-product-card`, и т.д.

#### 4.3.5. Два пути экспорта

| Путь | Файлы | Когда используется |
|------|-------|-------------------|
| **CLI экспорт** | `scripts/export-site.mjs` + модули в `/scripts/export/blocks/` | Командная строка: `node scripts/export-site.mjs --project ... --out ...` |
| **UI экспорт** | `frontend/src/utils/siteZipExport.ts` (React SSR) | Кнопка "Экспорт" в билдере |

**⚠️ Важно:** Если добавляете интерактивность (JS runtime), нужно обновлять **оба места**:
- CLI: `/scripts/export-runtime/site.js`
- UI: `siteRuntimeJs()` в `siteZipExport.ts`

#### 4.3.6. Чеклист для нового блока в экспорте

- [ ] Функция рендеринга использует `escapeHtml` для всех текстов
- [ ] Layout берётся из `getLayoutValues(layout)`
- [ ] Фон и тон через `computeTextBlockSkin(d)`
- [ ] Якорь секции: `block?.anchor ? \` id="${escapeHtml(block.anchor)}"\` : ''`
- [ ] Классы типографики: `nb-h1`, `nb-body`, `nb-strong`
- [ ] Поверхности: `nb-surface`, `nb-card`, `nb-media`
- [ ] Тени: только `shadow-nordic`, `shadow-nordic-lg`
- [ ] Для интерактивности — data-атрибуты + runtime
- [ ] Регистрация через `registerExporter('block-id', renderFn)`
- [ ] Проверка: `npm run build && node scripts/export-site.mjs --project /tmp/test.json --out /tmp/test.zip`

### 4.4. ZIP-экспорт (file://) и интерактивность без React — фундамент

**Контекст:** ZIP-экспорт должен открываться как `file://` (без сервера), поэтому **нельзя** рассчитывать на React/бандл редактора. В ZIP мы кладём статический HTML + CSS + медиа и маленький runtime `site.js`, который включает интерактивность через DOM.

#### Важно: инициализация `site.js` должна ждать DOM

Если runtime запускается **до** готовности DOM, обработчики (особенно меню-гамбургер) не навесятся, потому что селекторы вернут пусто.
**Правило:** `site.js` всегда должен запускать `boot()` через `DOMContentLoaded` (или сразу, если `document.readyState !== 'loading'`).
Дополнительно: скрипт должен подключаться внизу страницы с `defer`.

**Золотое правило:** если в блоке есть интерактивность типа **«Показать ещё» / аккордеон / табы / фильтры / сортировка**, то **в экспортируемом HTML должны присутствовать все элементы**, которые потенциально могут быть показаны.

#### Важно: `site.js` в UI-экспорте генерируется строкой — не ломаем RegExp

В browser ZIP-экспорте runtime `site.js` формируется как строка (см. `siteRuntimeJs()` в `frontend/src/runtime/siteRuntime.ts`, вызывается из `frontend/src/utils/siteZipExport.ts`).

**Правило:** если внутри runtime есть RegExp-литералы с `\r`, `\n`, `\s` и т.п., нельзя генерировать код обычным template string — последовательности типа `\r?\n` могут превратиться в **реальные переводы строки** внутри RegExp и дать синтаксическую ошибку вида:

- `Uncaught SyntaxError: Invalid regular expression: missing /`

Практика:
- Генерируйте runtime через `String.raw\`...\`` (или экранируйте все backslash-последовательности вручную, что легко сломать).
- Перед релизом/мерджем после правок рантайма прогоняйте быструю проверку синтаксиса сгенерированного `site.js` (например, `node --check` на сохранённом в файл результате).

#### Паттерн «Показать ещё» (пагинация) — обязательные требования

1) **В экспортном режиме рендерим полный список, а не “обрезанный”**
- В редакторе можно использовать `shown = items.slice(0, visibleCount)`.
- В ZIP-экспорте так делать нельзя: иначе «Показать ещё» нечего будет раскрывать.
- Практика: в режиме `window.__NB_STATIC_EXPORT__ === true` рендерим **все карточки**, но скрываем “хвост” стилем `display:none` (начальное состояние), а дальше раскрытие делает `site.js`.

2) **Если есть отдельные сетки desktop/mobile — дублированный DOM обязателен**
- Экспорт должен содержать две сетки:
  - desktop: `hidden md:grid` + `data-nb-catalog-grid="desktop"`
  - mobile: `grid md:hidden` + `data-nb-catalog-grid="mobile"`
- Колонки задаём отдельно: desktop из `columnsDesktop`, mobile из `columnsMobile`.

3) **Runtime должен применять фильтры/пагинацию к каждой сетке отдельно**
- Нельзя фильтровать “все карточки секции сразу”, если внутри две сетки.
- Правильно: для каждого грида — своя сортировка DOM и свой `display:none/''`.
- Счётчики (`Найдено/Показано`) считаем по базовому гриду (обычно desktop), чтобы не было рассинхрона.

4) **data-* хуки — часть контракта блока**
- `data-nb-catalog-pagination`, `data-nb-catalog-page-size`, `data-nb-catalog-initial`
- кнопка: `data-nb-catalog-more`
- контейнер(ы) с карточками: `data-nb-catalog-grid`
- карточка: `data-product-card` + данные для фильтров/сортировки (`data-format`, `data-badge`, `data-title`, `data-subtitle`, `data-price`, …)

5) **Проверка мобилки в ZIP**
- В `head` должен быть `<meta name="viewport" content="width=device-width, initial-scale=1.0">`.
- Иначе на телефоне/эмуляции будет “уменьшенный десктоп” и сетка может выглядеть как 3 колонки.

#### Мини-чеклист для блоков с интерактивностью в ZIP
- ✅ В HTML присутствует полный набор элементов (без “обрезания” по состоянию React)
- ✅ Начальное состояние задаётся CSS/inline style, а не “отсутствием DOM-узлов”
- ✅ Есть стабильные `data-*` атрибуты (DOM-контракт)
- ✅ Runtime работает в `file://` (без fetch к API, без зависимостей)
- ✅ Для дублированных сеток (desktop/mobile) логика применяется к каждой

---

## 5) Порядок действий: от идеи до продакшина (этапы 1–10)

### Этап 1 — Формулировка блока
- цель и кейс (какой контент/страница)
- 2–3 ключевых варианта (не перебор)
- структура данных (что редактируется)

### Этап 2 — Схема данных и дефолты
- `data.ts`: максимально «сочные» дефолты (выглядит как демо)
- типы: где нужно — нормализовать поля (строки/числа/boolean)

### Этап 3 — `schema.ts` (настройки)
- группируем настройки по смыслу: Layout / Typography / Media / Colors / Behavior
- всегда думаем про Mobile Preview: какие настройки критичны на мобайле

### Этап 4 — `Editor.tsx` (рендер)
- реализуем Desktop-сетку
- добавляем `forceMobile` и вторую (мобильную) раскладку
- `sticky` только на desktop
- интерактив: инлайн-редактирование только если `isSelected && onUpdate`

### Этап 5 — Регистрируем блок
- `frontend/src/core/BlockRegistry.ts`: импорт, `BLOCKS`, `knownBlocks`
- категория должна существовать в UI (вкладки/фильтры)

### Этап 6 — Превью в редакторе
- убеждаемся, что блок нормально рендерится в `viewMode="preview"`
- если превью тяжёлое — делаем отдельный `Preview` компонент

### Этап 7 — Статический экспорт
- добавляем рендерер в `/scripts/export/blocks/<category>.mjs`
- регистрируем через `registerExporter('block-id', renderFn)`
- проверяем: `node -e "import('./scripts/export/index.mjs').then(m => m.printRegistryInfo())"`
- тестируем экспорт: `node scripts/export-site.mjs --project ... --out /tmp/test.zip`

### Этап 8 — Проверки
- `npm run build`
- пройтись в редакторе: Desktop/Mobile Preview, inline edit

### Этап 9 — Скриншоты на прод
- рекомендуемый способ: `npm run screenshots:auto -- --ids <blockId>`
- (альтернатива, ручной поток) экспорт ZIP в UI → `npm run screenshots:publish -- --zip ... --clean`
- проверить `/screenshots/<id>.jpg`

### Этап 10 — Деплой
- `npm run deploy`
- быстрый sanity-check на проде: главная, модалка блоков, превью

---

## 6) Дизайн-система и контраст (важно)

- Цвет текста/заголовков не задаём «глобально» для всех блоков, чтобы не ломать контраст на фото/подложках.
- Контраст решаем на уровне блока/контейнера: фон + auto tone + (опционально) кастомные цвета.
- Для «жирности» используем глобальные переменные (`--heading-weight`, `--subheading-weight`) и класс `nb-strong`.

---

## 7) Данные / надёжность (фундамент на будущее)

Задача этого слоя — сделать фильтры/сортировку/скидки **железобетонными** и независимыми от парсинга “красивых” строк.

### 7.1. Нормализованная цена
- `priceValue: number | null` — числовая цена для фильтра/сортировки.
- `currency: 'RUB' | 'USD' | 'EUR' | string` — валюта (для корректного форматирования).
- `priceText` остаётся как “маркетинговая” строка (например, «По запросу», «Бесплатно»), но **не является источником истины** для вычислений.

### 7.2. Варианты товара (тарифы/пакеты)
- Внутри карточки поддерживаем варианты: `variants: [{ id, title, priceValue, priceText, features, ctaLink, ... }]`.
- UI: переключатель «Стандарт / PRO» или список тарифов внутри карточки.
- Экспорт: варианты должны раскрываться/переключаться без React по `data-*` хукам.

### 7.3. Скидки как данные, а не текст
- `oldPriceValue: number | null` (или `oldPrice`) + `priceValue`.
- `discountPercent` вычисляется автоматически, если есть `oldPriceValue` и `priceValue`.
- Бейдж скидки (например, `-20%`) формируется автоматически (и синхронизируется с сортировкой `saleFirst`).

### 7.4. CSV импорт/экспорт товаров (products-catalog-01)

CSV нужен, чтобы быстро править каталог в таблице и возвращать данные обратно в блок без ручного клика по каждому товару.

**Где:** панель “CSV товаров (импорт/экспорт)” в редакторе блока `products-catalog-01` (видна только при выделенном блоке).

**Разделитель:** при импорте автоматически распознаётся `,` / `;` / `TAB`. При экспорте всегда используется `,`.

**Минимально обязательно:**
- `title` — если пусто, строка пропускается.

**Ключ обновления (режим “обновить по id/title”):**
- сначала `id` (если задан), иначе `title` (в нижнем регистре).

**Поддерживаемые колонки (основные):**
- `id`, `title`, `subtitle`, `format`, `availability`, `image`, `imageAlt`
- `priceValue`, `currency`, `oldPriceValue`, `discountPercent` (числа можно писать как `9990` или `9 990` — парсер вытащит число)
- `priceText`, `oldPriceText` (маркетинговые строки; если пусто — могут быть сформированы из чисел)
- `badgeKind`, `badgeText`, `badgeNumber`
- `primaryLabel`, `secondaryLabel`
- `primaryLink`, `secondaryLink` — JSON-объект ссылки (см. ниже)
- `features` — строка вида `Пункт 1 | Пункт 2 | Пункт 3`
- `variants` — JSON-массив вариантов (см. ниже)

**Формат ссылок в CSV (`primaryLink`, `secondaryLink`):**
- значение — JSON (одной строкой), пример:
  - `{ "kind": "external", "href": "https://t.me/yourusername", "target": "_blank" }`

### 7.5. Единый стандарт ссылок (эталон для новых блоков)

**Храним и передаём ссылку только как `LinkValue`** (см. `frontend/src/utils/linkContract.ts`).

Правила:
- В schema для полей ссылки используем `type: 'link'` (не `type: 'text'` и не `href: string`).
- В defaults/data используем объект `{ kind, href, target }`.
- При рендере/экспорте превращаем значение в реальный `href/target/rel` через `normalizeLink()` и `safeAnchorHref()`.
- Legacy-форма `{ href, target }` поддерживается ради старых блоков, но в новых не используется.

**Формат вариантов (`variants`):**
- значение — JSON-массив объектов. Минимальный пример:
  - `[{"title":"Стандарт","priceValue":4990,"currency":"RUB"},{"title":"PRO","priceValue":9990,"oldPriceValue":12990,"discountPercent":20,"currency":"RUB"}]`
- если `variants` указан и не пустой — блок автоматически выставляет флаг “есть варианты”.

**Важно:**
- CSV экранируется кавычками по стандарту (внутри кавычек `""`), поэтому JSON внутри ячейки должен быть корректно экранирован.
- Режим “заменить все” полностью перезаписывает массив `products` данными из CSV.

---

## 8) Rich Text (форматирование текста) — только для НОВЫХ блоков

Решение:
- ✅ **Старые блоки не трогаем** (чтобы не рисковать регрессиями и экспортом).
- ✅ В **новых блоках** (категория `text`) для полей типа «Описание / Текст (много)» внедряем минимальный Rich Text.
- ✅ Для коротких текстов (заголовки/лейблы/кнопки/малые подписи) оставляем текущий `EditableText`.
- ✅ Правило: **длинные тексты** (2+ абзаца, списки, ссылки, форматирование) → поле `type: 'richtext'`, редактирование через панель настроек, на холсте рендерим санитизированный HTML.

Рекомендуемая реализация:
- Библиотека: **Tiptap** (ProseMirror).
- Строго ограниченный набор:
  - **Marks:** `bold`, `italic`, `underline`, `link`
  - **Nodes:** `paragraph`, `hardBreak`, списки (`bulletList`, `orderedList`, `listItem`)
- **Без Word-стилей:** при вставке/пасте чистим форматирование.
- **Цвет/размер текста — только пресетами**, а не произвольными inline-стилями:
  - цвет: например `default | muted | accent` → CSS-классы (`nb-richtext--muted`, `nb-richtext--accent`)
  - размер: например `sm | md | lg` → CSS-классы (`nb-richtext--sm`, `nb-richtext--lg`)

Хранение данных:
- MVP: хранить **санитизированный HTML** (ограниченные теги/атрибуты, без `style`, без лишних `span`).
- Дальше (если понадобится): хранить JSON-документ ProseMirror и рендерить в HTML на лету.

Экспорт:
- Экспорт **не ломается**, если:
  - сохраняем только «чистый» HTML (sanitizer)
  - не используем runtime-специфичные компоненты редактора
  - стили задаём через классы/переменные дизайн-системы

Статус:
- Рекомендация/референс для будущих новых блоков. Не обязательный к внедрению по умолчанию.

---

## 9) Определение “готово” для блока

Блок считается прод-готовым, если:
- ✅ выглядит хорошо на Desktop
- ✅ в Mobile Preview всё в один столбец и порядок логичный
- ✅ превью генерируется в редакторе и кешируется
- ✅ есть публичный `/screenshots/<id>.jpg` после публикации
- ✅ поддержан `--static` экспортом (если блок должен попадать в SEO HTML)

---

## 10) Чеклист ревью блока (короткий)

Используем при ревью и перед релизом (цель — быстро поймать регрессии).

### Функционал
- [ ] Блок добавляется из галереи и появляется на холсте
- [ ] Категория правильная (фильтры/вкладки)
- [ ] Инлайн-редактирование работает только при выделении блока

### Desktop
- [ ] Сетка и отступы выглядят как задумано
- [ ] Нет визуальных артефактов (обрезания, наложения)

### Mobile Preview (в редакторе)
- [ ] Всё складывается в **одну колонку**
- [ ] Порядок элементов логичный (aside/картинки не «вклиниваются» странно)
- [ ] `sticky` отключён на мобайле (или не ломает экран)
- [ ] Нет горизонтального скролла

### Данные и схема
- [ ] Дефолты выглядят как «готовая демо-секция»
- [ ] Настройки в `schema` сгруппированы (Layout / Typography / Media / Colors / Behavior)
- [ ] Значения нормализуются (не падаем на пустых/undefined)

### Контраст / дизайн-система
- [ ] Контраст читаемый (фон/тон/цвета согласованы)
- [ ] Не используем случайные локальные `font-bold/font-semibold`, где должен работать `nb-strong`

### Превью / скриншоты
- [ ] Превью генерируется через `html2canvas` (не пустое)
- [ ] Если нужны публичные превью: после публикации открывается `/screenshots/<id>.jpg`

### Статический экспорт (если блок контентный)
- [ ] Есть экспортёр в `/scripts/export/blocks/<category>.mjs`
- [ ] Зарегистрирован через `registerExporter`
- [ ] В HTML нет скриптов (кроме inline module для интерактивных блоков), тексты экранируются
- [ ] Интерактивность работает через data-атрибуты + runtime

---

## 9) Шаблоны PR и релиза

- PR шаблон: [.github/PULL_REQUEST_TEMPLATE.md](.github/PULL_REQUEST_TEMPLATE.md)
- Шаблон релиза: [docs/archive/release/RELEASE_TEMPLATE.md](../archive/release/RELEASE_TEMPLATE.md)
- Шаблон release notes: [RELEASE_NOTES_TEMPLATE.md](RELEASE_NOTES_TEMPLATE.md)
- A11y чеклист: [docs/checklists/ACCESSIBILITY_CHECKLIST.md](../checklists/ACCESSIBILITY_CHECKLIST.md)

---

## 11) Где дополнять дальше
- добавлять новые паттерны (cards, media, repeaters)
- фиксировать ошибки и edge cases
- добавлять требования к accessibility (aria, контраст, фокус)
