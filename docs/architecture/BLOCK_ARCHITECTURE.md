# Архитектура блоков Nordic Builder (актуально)

Этот документ фиксирует **реальный** контракт блоков в текущем коде (React/TS + Vite) и то, как работают:
- вкладки `content` / `layout` в настройках,
- inline-редактирование текста на холсте,
- on-canvas поповер «быстрых правок» (element overrides) и синхронизация с сайдбаром.

Если вы видите где-то `meta.ts`, `Render.tsx`, `contentEditable` и/или инъекцию `<style>` через `useEffect` — это **устаревший** подход и для новых блоков не используется.

---

## 1) Модель блока: что пользователь настраивает

В проекте блок держится на 3 слоях:

1) **Контент** (`tab: content`) — тексты, ссылки, медиа.
2) **Layout** (`tab: layout`) — структурные параметры секции (padding/ширина/минимальная высота и т.п.).
3) **Design overrides (элементы)** — переопределения стилей отдельных элементов (текст/кнопка/поверхность), которые редактируются:
   - через on-canvas поповер «быстрых правок»,
   - и/или через сайдбар (Overrides-панель).

Важно: в UI нет отдельной вкладки `design` для блоков. Overrrides — это отдельная система, живущая поверх блоков.

---

## 2) Структура файлов блока

Новый блок создаётся в `frontend/src/blocks/<blockId>/`.

Типовой набор:
```
frontend/src/blocks/<blockId>/
  Editor.tsx     # основной интерактивный рендер в редакторе
  schema.ts      # BlockSchema (content/layout), строго по контракту tab/section
  data.ts        # дефолты/демо-данные
  demo.ts        # демо-конфиг/превью (для галереи/превьюшек)
  index.ts       # реэкспорты + регистрация
  overrides.ts   # (опционально) registry описаний элементов для Overrides-панели
```

Примечание: некоторые старые блоки могут иметь дополнительную структуру/legacy-логики, но новые блоки должны следовать этому набору.

---

## 3) Контракт schema.ts (жёстко)

### 3.1 Tab / Section

- `tab` допустим только: `content | layout`
- `section` допустим только: `background | content | media | links | other`

Отдельно: `links` — это **section**, а не tab.

### 3.2 Порядок

Каждое поле имеет `order` (и при необходимости `groupOrder`). Это важно для стабильной сортировки в UI и для строгого валидатора.

### 3.3 Ссылки

Для ссылок используем `type: 'link'` (а не набор `buttonLinkType/buttonLink/...`).

---

## 4) Контракт data.overrides (быстрые правки)

On-canvas поповер и сайдбарные Overrides работают через **объект** `data.overrides`:

```ts
type Overrides = {
  elements?: Record<string, Record<string, any>>
  elementsMobile?: Record<string, Record<string, any>>
}
```

Где ключи `elements[<elementKey>]` соответствуют атрибутам на холсте:

- `data-nb-override-key="title"`
- `data-nb-override-key="primaryButton"`
- `data-nb-override-key="mediaSurface"`

### 4.1 Чтение overrides в блоке

Внутри `Editor.tsx` нужно всегда получать effective-override-карту так:

```ts
const elements = getElementOverridesMapByView(d.overrides, viewMode)
```

и затем применять:
- `resolveElementStyle(elements, 'badgeSurface', 'surface', baseStyle)`
- `resolveRoleElementStyle(globalDesign, elements, 'title', 'text', 'h1')`

---

## 5) Editor.tsx: обязательные паттерны

### 5.1 Подпись компонента

Обычно блоки реализуют editor как функцию от `BlockRenderProps`:

```ts
export function MyBlockEditor(props: BlockRenderProps) {
  const { data, layout, onUpdate, viewMode = 'desktop', project } = props
  const isEditorMode = typeof onUpdate === 'function'
  // ...
}
```

### 5.2 Все тексты через EditableText

Любой текстовый контент (заголовки/абзацы/подписи/лейблы) выводится через `EditableText`:

- `enabled={isEditorMode}`
- `miniToolbar` (обязательно для on-canvas редактирования)
- `richText` по необходимости
- `dataNbOverrideKey="..."` чтобы работали Overrides

Не используем сырой `contentEditable` руками.

### 5.3 CTA

Кнопки обязаны использовать:
- классы `global-button` (+ `global-button--secondary` при необходимости)
- и обязательно `nb-cta` (размеры/padding)

Ссылки нормализуем через `normalizeLink(...)`, а навигацию в редакторе глушим через `stopNavInEditor(...)`.

### 5.4 Layout ширины

Блок обязан уважать `props.layout` и **не зажимать** контент дополнительными `max-w-*` поверх `layout.contentWidth`.

### 5.5 Skin / фон секции

Для hero/секций используем token-first паттерн:
- `useBlockSkinAuto(d)`
- `style={{ background: skin.background }}`
- тон текста через `skin.toneTitleClass` / `skin.toneMutedClass`

Для фоновых медиа — `SectionBackgroundMediaLayer`.

### 5.6 Style Slots / Global Design

Для текста/кнопок применяем роль:
- класс через `getStyleSlotRoleClassName('h1'|'body'|'buttonPrimary'...)`
- inline style через `resolveRoleElementStyle(globalDesign, elements, elementKey, kind, role, skinStyle?)`

---

## 6) Как открывается on-canvas поповер «быстрых правок»

### 6.1 Триггер

Компонент `InlineElementOverridesPopover` висит на Canvas и слушает `pointerdown` в capture-фазе:
- ищет ближайший `target.closest('[data-nb-override-key]')`
- ищет ближайший `closest('[data-block-id]')`
- выставляет `selectedOverrideElement = { blockId, elementKey }`

То есть, чтобы элемент был “кликабельным” для быстрых правок, ему нужен:
- `data-nb-override-key`,
- и он должен находиться внутри обёртки блока с `data-block-id`.

### 6.2 Сайдбар

В сайдбаре (PropertiesPanel) выбранный override (`selectedOverrideElement`) автоматически:
- переводит панель в `Контент → Настройки`,
- скроллит к Overrides,
- раскрывает нужную группу элемента.

---

## 7) Мини-чеклист нового блока (практический)

- Schema: `tab` только `content|layout`, `section` только из whitelist.
- Любой текст через `EditableText miniToolbar`.
- На всех элементах, где нужны быстрые правки — `data-nb-override-key`.
- В Editor читаете overrides как объект: `getElementOverridesMapByView(d.overrides, viewMode)`.
- CTA: `global-button` + `nb-cta`.
- Не хардкодить новые цвета/шрифты/тени — использовать токены/роли.
- Уважать `props.layout`, не добавлять `max-w-*` поверх `layout.contentWidth`.

---

## 8) Где смотреть реализацию

- On-canvas overrides поповер: `frontend/src/components/Overrides/InlineElementOverridesPopover.tsx`
- Сайдбарная панель Overrides: `frontend/src/components/PropertiesPanel/PropertiesPanel.tsx` + `frontend/src/components/Overrides/ElementOverridesPanel`
- Стили overrides: `frontend/src/blocks/_shared/elementOverrideStyles.ts`
- Реестр определений элементов (для красивых групп/лейблов): `frontend/src/overrides/blockOverridesRegistry.ts`
