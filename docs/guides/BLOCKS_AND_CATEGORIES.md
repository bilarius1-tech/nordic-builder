# Блоки и категории — как добавлять (guide)

Цель: описать **минимальный, рабочий** путь добавления нового блока и того, как он появляется в категориях в UI.

## Как устроены категории

В текущей реализации **категория — это строка** `category` в `BlockDefinition`.

UI:

- `frontend/src/components/Sidebar/Sidebar.tsx` загружает метаданные блоков через `blockRegistry.loadAllBlocks()`
- строит список категорий из реестра `frontend/src/core/blockCategories.ts` (строгий порядок, иконки)
- фильтрует блоки по выбранной категории (неизвестные категории нормализуются в `custom`)

Следствие: чтобы блок появился в нужной категории, достаточно выставить `category`.
Если нужно добавить новую категорию — добавляйте её в `frontend/src/core/blockCategories.ts` (и обновляйте тип `BlockCategory`).

## Чеклист добавления нового блока (единый стандарт)

### 1) Структура папки

Конвенция: `frontend/src/blocks/<block-id>/`.

Минимальный набор:

- `index.ts` — экспорт `BlockDefinition`
- `Editor.tsx` — редакторская версия
- `schema.ts` — schema для панели настроек
- `data.ts` — дефолтные данные

Опционально:

- `View.tsx` / `Render.tsx` — рендер для превью/экспорта

### 2) Заполнение `BlockDefinition`

Обязательно:

- `id`, `name`, `category`, `description`
- `schema`
- `getDefaultData()`
- `Editor`

Желательно:

- `tags`
- `preview`/`screenshot` (иначе используется `/screenshots/<id>.jpg`)

### 3) Секции панели (строгое правило)

Разрешены только:

- `background`
- `content`
- `media`
- `links`
- `other`

Любые `buttons/style/layout/pricing/controls` запрещены.

Дополнение (контракт вкладок/секций):

- `tab` допустим только: `content` или `layout`.
- `section` допустим только: `background | content | media | links | other`.
- `links` — это **section**, а не tab (то есть `tab: 'links'` — ошибка).

### 4) Фон секции — только через общий пресет

Всегда подключать общий пресет фона, без «самописных» вариантов градиентов/цветов.

### 5) Картинки и `Alt`

Каждое поле `image` обязано иметь рядом `*Alt` и находиться в секции `media`.

### 6) Ссылки

Только `type: 'link'`.

Единые имена для CTA:

- `showPrimary` / `primaryText` / `primaryLink`
- `showSecondary` / `secondaryText` / `secondaryLink`

### 7) Типографика

Обязательно подключать общий пресет desktop/mobile и использовать глобальные классы типографики.

### 7.1) Inline‑редактирование (EditableText)

Все короткие тексты, которые пользователь видит сразу (заголовки, подзаголовки, подписи), должны поддерживать inline‑редактирование через `EditableText`.

Минимальный набор:

- Заголовок
- Подзаголовок

Если текст отображается на холсте — он должен быть редактируемым.

### 8) Настройки макета (layout)

Настройки макета идут в отдельной вкладке «Макет» и **не должны дублироваться** в `schema` блока:

- ширина контента (content width)
- высота/минимальная высота секции
- padding сверху/снизу/слева/справа

Если блоку нужно учитывать эти значения — он берёт их из `layout` в `Editor.tsx`.

Пример (минимум, безопасные дефолты):

```tsx
export function BlockEditor(props: any) {
	const layout = (props as any)?.layout || {}

	const contentWidth = typeof layout.contentWidth === 'number'
		? `${layout.contentWidth}${layout.contentWidthUnit || 'px'}`
		: '1140px'

	const paddingTop = typeof layout.paddingTop === 'number' ? layout.paddingTop : 80
	const paddingRight = typeof layout.paddingRight === 'number' ? layout.paddingRight : 20
	const paddingBottom = typeof layout.paddingBottom === 'number' ? layout.paddingBottom : 80
	const paddingLeft = typeof layout.paddingLeft === 'number' ? layout.paddingLeft : 20
	const minHeight = typeof layout.minHeight === 'number' ? layout.minHeight : undefined

	return (
		<section style={{ paddingTop, paddingRight, paddingBottom, paddingLeft, minHeight }}>
			<div className="mx-auto" style={{ maxWidth: contentWidth }}>
				{/* контент блока */}
			</div>
		</section>
	)
}
```

### 9) Глобальная дизайн‑система (обязательная)

Правило: если элемент может быть унифицирован — он обязан брать стиль из глобального дизайна.

- **Типографика** — только через глобальные классы (`nb-h1`, `nb-h2`, `nb-body`).
- **Кнопки** — только `global-button` / `global-button--secondary` (без ручных цветов, радиусов и шрифтов).
- **Скругления/поверхности** — через глобальные классы (никаких произвольных `rounded-*`).
- **Цвета текста** — по умолчанию из global design, ручные цвета только при включённом `useCustomTextColors`.

### 10) Дефолтные данные

`getDefaultData()` должен выдавать «готовую демо‑секцию» без пустых полей.

### 11) Экспорт и интерактивность

Если есть интерактивность — используем `data-nb-*` и отключаем анимации в static export.

### 12) Реестр блоков

После добавления блока обязательно:

- `npm run gen:block-registry`

### 13) Проверка (минимум)

- Редактор (изменения применяются)
- Превью/галерея (описание/скриншот)
- Экспорт (статическая страница работает)

Про экспорт — см. [docs/guides/EXPORT.md](EXPORT.md).

## Нейминг категорий

Чтобы не плодить “почти одинаковые” категории, лучше придерживаться фиксированного набора.

Рекомендация:

- `Hero`
- `Menu`
- `Text`
- `Advantages`
- `Gallery`
- `Media`
- `Forms`
- `Contacts`
- `Footer`
- `Dividers`
- `Pricing`
- `Products`
- `Pages`
- `Design`
- `Other`

Если нужна новая категория — сначала договориться о названии и добавить её в этот список.
