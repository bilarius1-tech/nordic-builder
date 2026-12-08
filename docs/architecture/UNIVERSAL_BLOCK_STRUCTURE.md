# 🧱 Универсальная структура блока

## Философия
**Все блоки состоят из одинаковых элементов, просто в разных комбинациях.**

---

## 🎨 Базовые элементы блока

### 1. ФОН БЛОКА (Block Background)
**Всегда есть у каждого блока**

```typescript
layout: {
  background: {
    type: 'color' | 'image' | 'gradient'
    color?: string
    image?: string
    imageFilter?: 'none' | 'darken' | 'lighten'
    imageOpacity?: number
    gradient?: {
      angle: number
      colorStart: string
      colorEnd: string
      startOpacity: number
      endOpacity: number
    }
  }
}
```

---

### 2. КОНТЕНТНЫЕ ЭЛЕМЕНТЫ

#### 📝 Заголовок (Heading)
```typescript
{
  name: 'title',
  label: 'Заголовок',
  type: 'textarea',
  default: 'Заголовок блока'
}
```
- Всегда использует `globalDesign.typography.headingFont` и `headingColor`
- H1, H2 или H3 в зависимости от типа блока

#### 📄 Подзаголовок (Subheading)
```typescript
{
  name: 'subtitle',
  label: 'Подзаголовок',
  type: 'textarea',
  default: 'Описание под заголовком'
}
```
- Использует `globalDesign.typography.subheadingFont` и `subheadingColor`

#### 📃 Текст (Text/Description)
```typescript
{
  name: 'description',
  label: 'Текст',
  type: 'textarea',
  default: 'Основной текст блока'
}
```
- Обычный paragraph текст

#### 🖼️ Изображение (Image)
```typescript
{
  name: 'image',
  label: 'Изображение',
  type: 'image',
  default: '/placeholder.jpg'
}
```

#### 🔘 Кнопка (Button)
**Стандартный набор из 7 полей:**
```typescript
{
  name: 'buttonText',
  label: 'Текст кнопки',
  type: 'text',
  default: 'Кнопка'
}
{
  name: 'buttonIcon',
  label: 'Иконка в кнопке',
  type: 'text', // icon ref: lucide:* | nb-asset://... (SVG) | legacy fa-*
  default: ''
}
{
  name: 'buttonIconPosition',
  label: 'Позиция иконки',
  type: 'select',
  options: [
    { label: 'Слева', value: 'left' },
    { label: 'Справа', value: 'right' }
  ],
  default: 'right'
}
{
  name: 'buttonLink',
  label: 'Ссылка',
  type: 'text',
  default: '#'
}
{
  name: 'buttonLinkType',
  label: 'Тип ссылки',
  type: 'select',
  options: [
    { label: 'Внешняя', value: 'external' },
    { label: 'Внутренняя', value: 'internal' },
    { label: 'Модальное окно', value: 'modal' },
    { label: 'Email', value: 'email' },
    { label: 'Телефон', value: 'phone' },
    { label: 'Файл', value: 'file' }
  ],
  default: 'external'
}
{
  name: 'buttonSize',
  label: 'Размер кнопки',
  type: 'select',
  options: [
    { label: 'Маленькая', value: 'small' },
    { label: 'Средняя', value: 'medium' },
    { label: 'Большая', value: 'large' }
  ],
  default: 'medium'
}
{
  name: 'showButton',
  label: 'Показать кнопку',
  type: 'boolean',
  default: true
}
```

#### ⭐ Иконка (Icon)
**Стандартный набор из 3 полей:**
```typescript
{
  name: 'icon',
  label: 'Иконка',
  type: 'text', // icon ref: lucide:* | nb-asset://... (SVG) | legacy fa-*
  default: 'lucide:star'
}
{
  name: 'iconStyle',
  label: 'Стиль иконки',
  type: 'select',
  options: [
    { label: 'Lucide', value: 'lucide' },
    { label: 'SVG (файл)', value: 'svg' },
    { label: 'Legacy: Solid', value: 'fas' },
    { label: 'Legacy: Regular', value: 'far' },
    { label: 'Legacy: Brands', value: 'fab' }
  ],
  default: 'lucide'
}
{
  name: 'iconColor',
  label: 'Цвет иконки',
  type: 'color',
  default: '#3b82f6'
}
```

Примечание: Font Awesome как библиотека не используется. Legacy-строки вида `fas fa-...` поддерживаются только для обратной совместимости и нормализуются в Lucide через `NbIcon`. Подробно: `docs/guides/ICONS.md`.

#### 🏷️ Бейдж (Badge)
```typescript
{
  name: 'badge',
  label: 'Бейдж',
  type: 'text',
  default: 'Новинка'
}
```

---

## 🎛️ НАСТРОЙКИ БЛОКА (Layout)

### Отступы
```typescript
layout: {
  paddingTop: 80,
  paddingBottom: 80,
  paddingRight: 20,
  paddingLeft: 20
}
```

### Высота
```typescript
layout: {
  minHeight: 600,
  heightUnit: 'px' | 'vh' | 'auto'
}
```

### Ширина контента
```typescript
layout: {
  contentWidth: 1140,
  contentWidthUnit: 'px' | 'vw' | '%'
}
```

---

## 📦 ТИПЫ БЛОКОВ

### Hero блоки
**Элементы:** Заголовок + Подзаголовок + Текст + Кнопка + Изображение (опц) + Иконка (опц)

**Варианты:**
- `hero-classic` - текст слева, картинка справа
- `hero-centered` - всё по центру
- `hero-fullscreen` - на весь экран с фоновым видео
- `hero-split` - 50/50 текст и картинка

### Features блоки
**Элементы:** Заголовок блока + Массив (Иконка + Заголовок + Текст)

**Варианты:**
- `features-grid-3` - сетка 3 колонки
- `features-grid-4` - сетка 4 колонки
- `features-cards` - карточки с тенями

### CTA блоки
**Элементы:** Заголовок + Текст + Кнопка

**Варианты:**
- `cta-simple` - простой призыв к действию
- `cta-banner` - баннер с фоном
- `cta-centered` - центрированный

### Content блоки
**Элементы:** Заголовок + Текст + Изображение

**Варианты:**
- `content-left` - текст слева, картинка справа
- `content-right` - текст справа, картинка слева
- `content-stacked` - текст и картинка друг под другом

### Gallery блоки
**Элементы:** Заголовок + Массив изображений

**Варианты:**
- `gallery-grid` - сетка
- `gallery-masonry` - кладка
- `gallery-carousel` - карусель

---

## 🔧 ГЕНЕРАТОР БЛОКОВ - Структура команды

```bash
# Канонический путь (рекомендуется):
npm run gen:block -- --blockId=hero-modern-01 --blockName="Hero Modern 01" --category=hero --template=hero

# Интерактивно (задать всё в мастере вопросов):
npm run gen:block
```

### Что генерирует:

```
frontend/src/blocks/hero-modern/
  ├── index.ts         # BlockDefinition (meta/id/category/preview + exports)
  ├── data.ts          # getDefaultData() + дефолтные значения
  ├── schema.ts        # настройки сайдбара (background/content/media/links/other)
  ├── Editor.tsx       # рендер в редакторе + inline-edit + media markers
  └── demo.ts          # демо-конфиг/пример для быстрого теста

fotos/screenshots/hero-modern.svg # placeholder превью (SVG) до генерации реальных скриншотов
```

### Шаблоны

Текущие шаблоны генератора находятся в `frontend/scripts/create-block/templates/*.hbs`.

---

## 📊 PRIORITY PLAN - Какие блоки создать

### Phase 1: Hero блоки (4 штуки)
1. ✅ `hero-classic` - уже есть
2. ✅ `hero-editorial` - уже есть
3. 🔨 `hero-centered` - всё по центру
4. 🔨 `hero-fullscreen` - fullscreen с видео

### Phase 2: Features блоки (3 штуки)
5. 🔨 `features-grid-3` - 3 колонки с иконками
6. 🔨 `features-grid-4` - 4 колонки
7. 🔨 `features-cards` - карточки с тенями

### Phase 3: Content блоки (3 штуки)
8. 🔨 `content-left` - текст слева, картинка справа
9. 🔨 `content-right` - обратный
10. 🔨 `content-stacked` - друг под другом

### Phase 4: CTA блоки (2 штуки)
11. 🔨 `cta-simple` - простой призыв
12. 🔨 `cta-banner` - с ярким фоном

### Phase 5: Gallery блоки (2 штуки)
13. 🔨 `gallery-grid` - сетка фото
14. 🔨 `gallery-masonry` - кладка

### Phase 6: Other блоки (3 штуки)
15. 🔨 `pricing-table` - таблица тарифов
16. 🔨 `testimonials` - отзывы
17. 🔨 `faq` - вопросы-ответы

**ИТОГО: 17 блоков**

---

## 🎯 NEXT STEP

**Создать генератор блоков!**

Команда будет такой:
```bash
npm run gen:block
```

Генератор спросит:
1. ID блока (например: `hero-modern-01`)
2. Название блока (например: `Hero Modern 01`)
3. Категорию (`hero`, `pricing`, `content`, ...)
4. Шаблон (`hero` / `cards` / `text`) — влияет на дефолтные элементы
5. Какие элементы включить (чекбоксы)

Генератор создаст каркас блока и (по умолчанию) обновит автогенерируемый реестр.

---

## 💡 Преимущества этого подхода

✅ **Единая структура** - все блоки используют одни и те же поля
✅ **Меньше кода** - шаблоны переиспользуются
✅ **Быстрая разработка** - 1 новый блок = 5 минут вместо 1 часа
✅ **Нет ошибок** - генератор всегда создаёт правильную структуру
✅ **Легко поддерживать** - изменил шаблон = все новые блоки получают изменения
✅ **GlobalDesign работает везде** - автоматически

---

## 🚀 План действий

1. **Сейчас:** Создать генератор блоков
2. **Затем:** Создать 15 блоков за 1-2 дня
3. **Потом:** Добавить drag & drop за 1 день
4. **Финал:** Шикарный page builder с кучей блоков!

**Начинаем с генератора?** 🛠️
