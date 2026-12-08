# ТЗ: Единый фундамент блоков (Nordic Builder)

Дата: 2026-01-12

## 0) Резюме
Нужно убрать «две параллельные системы» редактирования (schema-driven формы и element-based дерево) и перейти к **единому источнику правды для данных блока**.

**Решение:**
- **Источник правды = `block.data` + `block.definition.schema`**.
- Рендер блока = универсальный рендерер по **LayoutSpec** (описание структуры) + стили/токены.
- Inline-редактирование (если нужно) становится **только UI-слоем**, который редактирует те же поля `block.data` (никаких отдельных `elements` как второй модели).

Это позволяет быстро клонировать/создавать десятки блоков без ручного написания форм и без расхождения данных.

---

## 1) Термины
- **BlockDefinition** — описание блока в коде (id, meta, schema, default data, Editor/Preview).
- **block.data** — данные конкретного блока на странице (контент, настройки, медиа, ссылки, повторяемые списки).
- **schema** — декларативное описание полей для редактирования (`SchemaField`).
- **LayoutSpec** — декларативное описание структуры рендера (контейнеры, сетки, типографика, кнопки, изображения и т.п.).
- **Renderer** — универсальный компонент, который строит DOM из LayoutSpec + data + globalDesign.

---

## 2) Что есть сейчас (факты из кода)
- Schema UI есть: компонент формы по schema ([frontend/src/components/SchemaBasedSettings.tsx](frontend/src/components/SchemaBasedSettings.tsx)).
- Но `SchemaFieldRenderer` поддерживает только: `text`, `textarea`, `select`, `boolean`, `color`. Типы `image/link/repeater/group/spacing` помечены как «в разработке».
- Медиа-выборщик реализован: ImagePicker (IndexedDB) и IconPicker через глобальные модалки ([frontend/src/components/MediaGallery/MediaGalleryModals.tsx](frontend/src/components/MediaGallery/MediaGalleryModals.tsx)) и zustand-store.
- В проекте есть отдельные типы «zero-block», где `ElementAction` уже описывает `type: 'link'|'scroll'|'modal'|...` ([frontend/src/types/zero-block.ts](frontend/src/types/zero-block.ts)).

Вывод: фундамент уже наполовину есть, но **нужно довести schema-поля (image/link/repeater/...) до production** и **стандартизовать модель ссылок/медиа/адаптива**.

---

## 3) Цели (обязательные)
1) **Одна система данных** для блоков (без дублирования моделей).
2) **Быстрое создание блоков**: новый блок = schema + LayoutSpec + defaultData (минимум ручного React-кода).
3) **Единая медиа-система**: изображения/фоновые изображения/иконки выбираются из общей галереи.
4) **Единый редактор ссылок**: пресеты (телефон, email, внешняя, внутренняя, якорь/scroll), target, нормализация.
5) **Адаптивность**: типографика и отступы с адекватной мобильной шкалой, без «ломания».
6) **Повторяемые структуры**: repeater для аккордеонов/карточек/галерей с добавлением/удалением/перетаскиванием.

---

## 4) Не-цели (чтобы не расползалось)
- Полноценный визуальный zero-block редактор (перетаскивание/абсолютное позиционирование) — **не входит** в это ТЗ.
- Генератор блоков CLI — можно позже (в отдельном ТЗ), но интерфейсы должны позволять.

---

## 5) Единая модель блока (Single Source of Truth)
### 5.1 Базовая структура
- Каждый блок хранит **только**:
  - `block.data` (контент/настройки)
  - `block.layout` (общие layout-настройки блока из существующего типа `Block.layout`)
  - `block.designOverrides` (локальные override токенов)

Нельзя хранить параллельно:
- `block.data.elements` как отдельное дерево элементов,
- и одновременно «плоские поля контента» как второй источник.

### 5.2 Принцип
- Любой UI (панель свойств, инлайн-редактирование, тулбары, модалки) **меняет одно и то же**: значения в `block.data`.

---

## 6) LayoutSpec (декларативный рендер)
### 6.1 Формат (предлагаемый минимум)
В BlockDefinition добавляется поле:
- `template: LayoutNode` (или `layoutSpec`) — дерево узлов.

`LayoutNode` (примерная модель):
- `type`: `section | container | grid | stack | text | button | image | icon | spacer | richText | badge | divider | gallery`
- `bind`: привязки к `block.data` (например `text: "title"`, `src: "heroImage"`)
- `props`: стили/варианты (align, variant, className, maxWidth, etc)
- `responsive`: overrides для mobile/tablet
- `showIf`: условие на data

### 6.2 Почему так
- Это убирает необходимость писать Editor для каждого блока.
- Универсальный Renderer сможет покрыть 80–90% блоков.

### 6.3 Где остаётся ручной React
- Только для уникальных интерактивных блоков (сложный слайдер/калькулятор/особые анимации).

---

## 7) Schema поля: обязательная поддержка и поведение
Текущее перечисление типов в `SchemaField.type` уже включает нужные: `image`, `link`, `repeater`, `object`, `group`, `spacing`.

### 7.1 Общие правила для всех полей
- `default` применяется при создании блока и при миграции, но **не затирает** уже заданные значения.
- `showIf(data)` скрывает поле полностью.
- `disabledIf(data)` делает поле readonly + визуально.
- `validation(value)` показывает ошибку и блокирует сохранение/экспорт (см. раздел 12).

### 7.2 Новые/дополняемые рендереры (обязательные)
Нужно реализовать в `SchemaFieldRenderer`:
1) **image**
   - UI: превью + кнопка «Выбрать» (открывает MediaGallery ImagePicker) + «Очистить».
   - Дополнительно: отображать `recommendedSize`, `aspectRatio`, `maxFileSize` как подсказки.
2) **link**
   - UI: LinkEditor (см. раздел 8).
3) **repeater**
   - UI: список карточек-элементов с кнопками Add/Remove/Duplicate, drag-n-drop reorder.
   - Каждый item редактируется через вложенную schema (fields).
4) **group** / **object**
   - UI: collapsible секция с вложенными полями.
5) **spacing**
   - UI: 4 поля (top/right/bottom/left) + пресеты, единицы (px/rem) по договоренности.

---

## 8) Ссылки (LinkEditor) — единый формат
### 8.1 Нормализованная модель ссылки
Во всех блоках и элементах используется один тип:
```ts
type LinkValue = {
  kind: 'none' | 'external' | 'internal' | 'scroll' | 'phone' | 'email' | 'modal' | 'custom'
  href?: string
  pageId?: string
  anchor?: string
  target?: '_self' | '_blank'
  rel?: string
}
```

### 8.2 Пресеты UI
- External URL: `https://...`, target toggle.
- Internal page: select из страниц проекта (если есть pages store), + опционально anchor.
- Scroll (anchor): ввод `#section-id` + опционально offset.
- Phone: ввод `+7...` -> нормализация в `tel:`.
- Email: ввод `name@...` -> `mailto:`.
- Modal: выбор id (если модалки будут).

### 8.3 Backward compatibility
Если в старых данных лежит строка `"#"` или `"https://"` — при миграции преобразовать в `LinkValue`.

---

## 9) Медиа (изображения/иконки/фон)
### 9.1 Единый способ выбора
- Любое поле schema типа `image` должно открывать существующий ImagePicker через `useMediaGalleryStore.openImagePicker`.
- Аналогично для иконок: отдельный schema тип (опционально) `icon` или через `object` (iconName, style, color) с кнопкой «Выбрать иконку».

### 9.2 Background медиа
Для `Block.layout.background.type === 'image'` нужно дать UI выбор изображения из галереи, а не ручной URL.

---

## 10) Адаптивность и типографика
### 10.1 Принципы
- По умолчанию использовать **fluid-типографику** через `clamp()`.
- Минимум 2 брейкпоинта: desktop / mobile (tablet опционально).

### 10.2 Что должно настраиваться в schema
- Размеры заголовка/текста: либо presets (S/M/L/XL), либо числа (но с ограничениями).
- Отступы секций/контейнеров: presets + ручная настройка.

### 10.3 Acceptance для адаптива
- На ширине 360px нет горизонтального скролла.
- Текст не выходит за контейнер.
- Кнопки остаются кликабельными (min-height >= 40px).

### 10.4 Стандарт масштабирования (шаблон для всех блоков)
Чтобы все блоки масштабировались одинаково и управлялись из **Global Design**, используем **CSS-переменные** и **универсальные классы**:

**Глобальные множители (настраиваются в Global Design):**
- Заголовки: `mobileHeadingScale` → `--mobile-heading-scale` → `--heading-scale`
- Подзаголовки/текст: `mobileSubheadingScale` → `--mobile-subheading-scale` → `--subheading-scale`
- CTA-кнопки: `mobileButtonScale` → `--mobile-button-scale` → `--button-scale`
- Карточки/хайлайты/плашки: `mobileCardScale` → `--mobile-card-scale` → `--card-scale`

**Универсальные классы внутри блоков:**
- `.nb-h1` — заголовки (масштаб через `--heading-scale`)
- `.nb-h2` — подзаголовки (масштаб через `--subheading-scale`)
- `.nb-body` — обычный текст (масштаб через `--subheading-scale`)
- `.nb-cta` — CTA-кнопки (масштаб через `--button-scale`)
- `.nb-card` — карточки/хайлайты (масштаб через `--card-scale`)
- `.nb-chip` — плашки/бейджи/факты (масштаб через `--card-scale`)

**Как применять (пример):**
```tsx
<h1 className="nb-h1" style={{ ['--nb-font-size' as any]: 'clamp(2rem, 4vw, 4rem)' }} />
<p className="nb-h2" style={{ ['--nb-font-size' as any]: 'clamp(1rem, 1.4vw, 1.25rem)' }} />
<a className="nb-cta" />
<div className="nb-card" />
<div className="nb-chip" />
```

**Важно:** не использовать фиксирующие размер Tailwind-утилиты (`text-xs`, `px-4`, `py-2`) там, где ожидается масштабирование `.nb-chip/.nb-card/.nb-cta` — они перебивают стандарт.

---

## 11) Repeater (повторяемые поля) — UX и данные
### 11.1 Модель данных
`repeater` хранит массив объектов:
```ts
items: Array<{ id: string; ...fields }>
```
`id` обязателен для стабильного ключа.

### 11.2 UI требования
- Add item: создаёт item с дефолтами.
- Duplicate item.
- Remove item с confirm.
- Reorder drag-n-drop.
- Collapse/expand item.

### 11.3 Типовые кейсы
- Accordion: items[{title, content, isOpenByDefault?}]
- Cards: items[{title, text, image, link}]
- Gallery: items[{image, caption?, link?}]

---

## 12) Валидация и ошибки
- Ошибки поля отображаются под полем.
- Для repeater валидировать каждый item.
- Нельзя «публиковать/экспортировать» проект с критическими ошибками (required/validation != null).

---

## 13) План миграции (без боли)
1) Зафиксировать единый формат `LinkValue` и добавить миграцию в project migrations.
2) Доработать `SchemaFieldRenderer` до поддержки `image/link/repeater/group/object/spacing`.
3) Внедрить LinkEditor + ImageFieldRenderer с MediaGallery.
4) Начать перевод существующих блоков на LayoutSpec (начиная с hero-блоков).
5) Удалить/запретить использование параллельного дерева элементов там, где уже есть LayoutSpec.

---

## 14) Критерии приемки (Definition of Done)
- В редакторе можно:
  - поменять текст/textarea/select/boolean/color
  - выбрать изображение (из галереи/загрузить/URL)
  - настроить ссылку через LinkEditor пресетами
  - редактировать repeater (add/remove/duplicate/reorder)
- Новый блок можно сделать без ручного Editor: `schema + template + defaultData`.
- Нет второго источника данных (нет синхронизации schema<->elements, потому что элементов как отдельной модели нет).

---

## 16) Глобальные настройки проекта (SEO/Аналитика/Интеграции) — следующий слой
Этот пункт фиксирует продуктовый вектор: собранный сайт должен быть “готов для SEO” и удобен для подключения аналитики/вебмастеров.

### 16.1 SEO как системная функция
- На уровне **страницы**: `title`, `description`, `keywords`, `og:title/og:description/og:image`, `canonical`, `robots`.
- На уровне **блоков**: локальные SEO-поля остаются как “данные для экспорта/интеграции” (например, источники для авто-генерации мета).

### 16.2 Интеграции аналитики и вебмастеров
- Яндекс.Метрика: вставка счётчика (script) на все страницы, опционально цели.
- Google Analytics (GA4): вставка gtag.
- Яндекс.Вебмастер / Google Search Console: верификация через `<meta>` или HTML-файл при экспорте.

### 16.3 AI SEO (ориентация на поисковики с ИИ)
- Генерация `title/description` по содержимому страницы (с ручным подтверждением).
- Подсказки по структуре заголовков H1–H3 и качеству текста.
- Автогенерация/настройка JSON-LD (schema.org) для типовых страниц.

Примечание: это отдельный модуль “Настройки сайта/проекта” (по типу панелей в конструкторах), но должен использовать единые данные проекта и быть совместимым с экспортом.

---

## 15) Этапы (рекомендуемо)
- Этап A (1–2 дня): поля schema (image/link/group/object/spacing) + LinkEditor + интеграция MediaGallery.
- Этап B (1–2 дня): repeater UI (без DnD сначала) + базовая валидация.
- Этап C (2–4 дня): DnD reorder + LayoutSpec renderer MVP + перевод 1–2 hero блоков.
- Этап D (по мере надобности): расширение набора LayoutNode (grid/gallery/badge), генератор новых блоков.
