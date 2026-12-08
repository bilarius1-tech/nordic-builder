# Nordic Builder — ENTITY CONTRACT (Overrides + on-canvas quick edits)

Версия: v1 (синхронизировано с текущим кодом: `text | button | surface`)

## 1) Назначение и границы

Этот документ фиксирует контракт «сущностей» (entity) в блоках Nordic Builder: как мы называем редактируемые элементы, какие поля доступны в быстрых правках, как работают desktop/mobile overrides, и какие инварианты проверяются валидатором.

Нормативная цель:
> Блоки могут быть разными по структуре, но «ручки управления» (на холсте) должны быть предсказуемыми и едиными.

Что НЕ является целью:
- описывать весь `schema.ts` (контент/настройки панели свойств)
- вводить новые kinds (`icon`, `media`, `image`) без отдельного решения

## 2) Термины

**Entity (сущность)** — любой редактируемый элемент на холсте (текст, кнопка, поверхность/контейнер), который имеет override key.

**Override key** — строковый ключ сущности, задаётся в разметке:
- `data-nb-override-key="..."` на DOM-элементе
- или `EditableText` через `dataNbOverrideKey="..."`

**Kind** — технический тип сущности в системе overrides.
В текущей реализации поддерживаются только:
- `text`
- `button`
- `surface`

**Role (Style Slot Role)** — семантическая роль для Global Design → «Роли» (например `heading`, `subheading`, `buttonPrimary`). Роль не заменяет overrides, а задаёт базовый стиль через дизайн-систему.

**Quick Edits Popover** — on-canvas поповер “быстрых правок” для выбранной сущности. Он должен быть одинаковым для одинаковых сущностей независимо от блока.

## 3) Модель данных: desktop/mobile overrides

Overrides живут в `data.overrides`:

```ts
{
  elements: {
    // Desktop overrides
    title: { fontSizePx: 48, color: '#000000' },
  },
  elementsMobile: {
    // Mobile overrides задаются как «дельта» поверх desktop
    title: { fontSizePx: 32 },

    // Важно: null удаляет конкретное поле из merged-результата
    // (возврат к базовому/роль-стилю)
    // title: { color: null }

    // Важно: null / не-объект для элемента = "reset" элемента (удаление целиком)
    // title: null
  }
}
```

Внутри блока всегда читаем overrides «с учётом viewMode»:

```ts
import { getElementOverridesMapByView } from '@/blocks/_shared/elementOverrideStyles'

const elements = getElementOverridesMapByView(d?.overrides, props?.viewMode)
```

Норматив:
- mobile overrides должны задавать только отличия (дельту)
- сброс поля на mobile выполняется через `null`

## 4) Канонические override keys (naming contract)

Цель — чтобы одинаковые сущности в новых блоках всегда назывались одинаково.

Источник правды:
- `scripts/canonical-override-keys.json`
- авто-инвентарь по факту: `docs/entity-inventory.md` (генерируется `npm run entity:inventory`)

### 4.1 Базовый набор (должен покрывать большинство новых блоков)

Текст:
- `kicker`, `title`, `subtitle`, `body` (опционально `lead`, `intro`)

CTA:
- `primaryButton`, `secondaryButton` (только если в блоке реально есть кнопки)

Repeater:
- `itemTitle`, `itemSubtitle`, `itemText`, `itemMeta`
- контейнер карточки: `itemSurface` (kind: `surface`)
- кнопка внутри элемента: `itemButton` (kind: `button`)

Медиа:
- `mediaSurface` (контейнер медиа, kind: `surface`)
- `coverCaption` (подпись, kind: `text`)

Контейнеры:
- `panel` (основная панель/контейнер)
- `badgeSurface` + `badgeText` (если есть бейдж)

### 4.2 Legacy aliases и запреты

`scripts/validate-blocks.mjs` использует `scripts/canonical-override-keys.json`:
- `legacyAliases`: для новых блоков подсказывает “что вместо чего”
- `discouragedKeys`: подсвечивает нежелательные ключи

Норматив для новых блоков:
- legacy-ключи не должны попадать в библиотеку (в `--strict` это должно блокировать)

## 5) Kinds и поля (API быстрых правок)

Источник правды для полей:
- registry: `frontend/src/overrides/blockOverridesRegistry.ts`
- применение стилей: `frontend/src/blocks/_shared/elementOverrideStyles.ts`

### 5.1 Kind: `text`

Поля (единый набор для любого текста):
- `fontSizePx` (number, px)
- `align` (select: `'' | left | center | right | justify`)
- `paddingX` (number, px)
- `paddingY` (number, px)
- `color` (color)
- `weight` (number)
- `letterSpacing` (number, em)
- `lineHeight` (number)

Норматив:
- если элемент является текстом — он должен быть `kind: text` (не `surface`)
- базовый стиль текста должен приходить от роли (Style Slots), overrides — это «поверх»

### 5.2 Kind: `button`

Поля:
- `bgColor` (color)
- `bgOpacity` (number, 0..100, %)
- `textColor` (color)
- `borderColor` (color)
- `radius` (number, px)
- `paddingX` (number, px)
- `paddingY` (number, px)
- `fontSizePx` (number, px)
- `weight` (number)
- `letterSpacing` (number, em)
- `lineHeight` (number)
- `link` (link)

Важно про `bgOpacity`:
- применяем прозрачность к фону (RGBA), а не через CSS `opacity` контейнера, чтобы не «тускнели» дети.

### 5.3 Kind: `surface`

Базовые поля (для любых поверхностей/контейнеров):
- `bgColor` (color)
- `bgOpacity` (number, 0..100, %)
- `borderColor` (color)
- `radius` (number, px)
- `shadow` (select: `'' | none | nordic | nordic-lg`)
- `paddingX` (number, px)
- `paddingY` (number, px)

Дополнительные поля для медиа-контейнера (`mediaSurface`):
- `mediaFit` (select: `'' | cover | contain`)

Норматив:
- `surface` используем только если это реально отдельная «плашка/контейнер», и его стиль должен управляться на холсте.

## 6) Правила реализации в блоках (Editor.tsx)

Минимальный чеклист:

1) Каждая редактируемая сущность на холсте должна иметь override key.
2) Overrides должны читаться через `getElementOverridesMapByView(..., props.viewMode)`.
3) Overrides должны применяться единообразно:
   - текст: `buildTextOverrideStyle(...)` или `resolveElementStyle(elements, key, 'text', ...)`
   - поверхности/кнопки: `resolveElementStyle(elements, key, 'surface'|'button', ...)`
4) Для текстов/кнопок нужно подключать роли (Style Slots), чтобы Global Design реально влиял:
   - `resolveRoleElementStyle(...)`
   - `getStyleSlotRoleClassName(...)`
5) Для кнопок ссылка должна быть редактируема on-canvas:
   - schema link (например `primaryLink`) + override link (`elements.primaryButton.link`)
   - итог выбираем: override, если он задан.

## 7) Где это зафиксировано в коде

- Реестр сущностей/полей: `frontend/src/overrides/blockOverridesRegistry.ts`
- Popover быстрых правок: `frontend/src/components/Overrides/InlineElementOverridesPopover.tsx`
- Применение стилей overrides: `frontend/src/blocks/_shared/elementOverrideStyles.ts`
- Канонические ключи: `scripts/canonical-override-keys.json`
- Валидатор: `scripts/validate-blocks.mjs`

## 8) Валидация и Definition of Done

Для новых блоков DoD:
- `npm run validate-blocks -- --only <blockId> --strict`
- `npm run build:check`

Норматив:
- если валидатор ругается на legacy override key — нужно перейти на canonical (либо добавить новый ключ в canonical-конфиг + этот документ)

## 9) Минимальные примеры (разметка + применение стилей)

### 9.1 Текстовая сущность (EditableText)

```tsx
<EditableText
  as="h2"
  dataNbOverrideKey="title"
  className={getStyleSlotRoleClassName('heading')}
  style={{
    ...resolveRoleElementStyle('heading'),
    ...buildTextOverrideStyle(elements?.title),
  }}
>
  {d.title}
</EditableText>
```

### 9.1.1 Контракт SEO-тега заголовка (titleTag)

Норматив:
- Для «главного заголовка блока» (обычно `title`) SEO-тег задаётся **только через sidebar** (поле `titleTag` в data/schema).
- MiniToolbar в `EditableText` — это инструмент форматирования *внутри rich text* (жирный/курсив/ссылки/цвет), но **не источник истины** для SEO-тега заголовка.
- Визуальный размер/типографика заголовка определяется ролями (Style Slots) + on-canvas overrides, а не самим HTML-тегом (`h1` vs `h2`).

Рекомендуемый паттерн в блоках:

```tsx
import { resolveSeoHeadingTag } from '@/blocks/_shared/seoHeadingTag'

const TitleTag = resolveSeoHeadingTag(d?.titleTag, 'h2')

<EditableText
  as={TitleTag}
  dataNbOverrideKey="title"
  className={getStyleSlotRoleClassName('heading')}
  style={{
    ...resolveRoleElementStyle('heading'),
    ...buildTextOverrideStyle(elements?.title),
  }}
  richText
  miniToolbar
>
  {d.title}
</EditableText>
```

### 9.2 Кнопка (с override key на ссылке)

```tsx
<a
  data-nb-override-key="primaryButton"
  className={clsx('global-button', getStyleSlotRoleClassName('buttonPrimary'))}
  style={{
    ...resolveRoleElementStyle('buttonPrimary'),
    ...resolveElementStyle(elements, 'primaryButton', 'button'),
  }}
  href={href}
>
  {d.primaryButtonLabel}
</a>
```

Примечание:
- `href` должен учитывать overrides link (если он задан) и нормализоваться через общий helper (например `normalizeLink(...)`).

## 10) Миграция legacy keys → canonical (короткий guide)

Цель — не плодить новые legacy в новых блоках и постепенно вычистить старые.

### 10.1 Для нового блока

1) Используй canonical keys из `scripts/canonical-override-keys.json`.
2) Прогони строгую проверку:
   - `npm run validate-blocks -- --only <blockId> --strict`

### 10.2 Для существующего блока (без ломки поведения)

Подход: переименовываем ключи в разметке/применении, а старые имена поддерживаем как alias на период миграции.

1) Выбери canonical имя для сущности.
2) Если в коде/данных встречается legacy ключ — добавь его в `legacyAliases` в `scripts/canonical-override-keys.json`.
3) Обнови блок:
   - разметку: `data-nb-override-key="..."` / `dataNbOverrideKey="..."`
   - доступ к overrides: `elements.<newKey>`
4) Сгенерируй/проверь инвентарь, чтобы видеть прогресс:
   - `npm run entity:inventory`
5) Прогони валидацию на блок:
   - без `--strict` (пока миграция идёт)
   - потом включи `--strict`, когда legacy в блоке устранён.

### 10.3 Как добавить новый canonical key (если реально нужен)

1) Добавь ключ в `scripts/canonical-override-keys.json` (в `canonicalKeys`).
2) Обнови этот документ (раздел 4.1) — чтобы команда говорила одинаково.
3) Прогони `npm run validate-blocks` на релевантных блоках.

## 11) Семантические типы (для UX-терминологии)

Семантика может быть богаче, чем текущие kinds. Сейчас мы фиксируем семантику на базе `text/button/surface`, без расширения kinds:

| Семантика | Пример | Реализация сейчас |
| --- | --- | --- |
| TEXT | заголовки/описания/подписи | `kind: text` + role |
| BUTTON | CTA | `kind: button` |
| SURFACE/CONTAINER | панель/обёртка/плашка/медиа-контейнер | `kind: surface` |
| ICON | шеврон/маркер | обычно `kind: text` (иконка-шрифт) |
| IMAGE/MEDIA (контент) | изображение/видео | через `schema`, стили контейнера — через `mediaSurface` |

Если когда-нибудь потребуется ввод новых kinds (`icon`, `media`) именно под быстрые правки — это отдельное изменение контракта и валидатора.
- расширить `blockOverridesRegistry.ts` и генерацию manifest,
- обновить валидатор,
- и только потом добавлять новый kind в блоки.
