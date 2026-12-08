# 🧩 ZERO-BLOCK: Универсальный конструктор блоков

> 📌 См. также: [Слабые места конструктора и зоны для усиления](./WEAKNESSES.md)

## Концепция

**Zero-Block** — это революционный подход к созданию блоков в Nordic Builder. Вместо создания десятков специализированных блоков, Zero-Block предлагает универсальный конструктор, где любой макет собирается из элементов с абсолютным или относительным позиционированием.

### Философия

```
Один блок = бесконечные возможности
```

Как в Webflow, Figma или Framer — вы размещаете элементы свободно, а не следуете жёсткой структуре.

---

## Архитектура

### Структура блока

```
Zero-Block
 ├── Settings (настройки блока)
 ├── Background (фон)
 ├── Grid (опционально)
 └── Elements[] (массив элементов)
```

### Типы элементов

1. **Heading** - Заголовок (H1-H6)
2. **Subheading** - Подзаголовок
3. **Text** - Обычный текст
4. **Button** - Кнопка
5. **Image** - Изображение
6. **Icon** - Иконка (Lucide / SVG / legacy)
7. **Shape** - Фигура (прямоугольник, круг, треугольник)
8. **Group** - Группа элементов

---

## Настройки блока (Settings)

### Общие

- `id` - ID блока
- `anchor` - Якорь для навигации (#hero)
- `visible` - Видимость блока
- `hideOnDesktop` / `hideOnTablet` / `hideOnMobile` - Адаптивность

### Размеры и отступы

- `paddingTop` / `paddingRight` / `paddingBottom` / `paddingLeft` - Внутренние отступы
- `minHeight` - Минимальная высота блока (px)
- `maxHeight` - Максимальная высота (опционально)
- `heightType` - Тип высоты: `auto`, `fixed`, `min`, `max`, `viewport`

### Выравнивание

- `alignItems` - Вертикальное выравнивание: `flex-start`, `center`, `flex-end`, `stretch`
- `justifyContent` - Горизонтальное выравнивание: `flex-start`, `center`, `flex-end`, `space-between`, `space-around`

---

## Фон блока (Background)

### Типы фона

1. **None** - Без фона
2. **Color** - Однотонный цвет
3. **Gradient** - Градиент
4. **Image** - Изображение
5. **Video** - Видео-фон
6. **Pattern** - Повторяемый паттерн

### Настройки градиента

```typescript
{
  angle: 135,
  colorStart: '#667eea',
  colorEnd: '#764ba2',
  startOpacity: 100,
  endOpacity: 100
}
```

### Настройки изображения

- `image` - URL изображения
- `imageSize` - `cover`, `contain`, `auto`
- `imagePosition` - Позиция (`center`, `top left`, и т.д.)
- `imageRepeat` - Повтор: `no-repeat`, `repeat`, `repeat-x`, `repeat-y`

### Оверлей

- `overlay.color` - Цвет оверлея
- `overlay.opacity` - Прозрачность (0-100)
- `overlay.blur` - Размытие (px)

### Эффекты

- `parallax` - Параллакс эффект (да/нет)
- `blur` / `brightness` / `contrast` / `saturate` - Фильтры

---

## Элементы (Elements)

### Общие свойства всех элементов

#### 1. Позиционирование (Position)

```typescript
{
  type: 'absolute' | 'relative',
  x: 50,
  xUnit: 'px' | '%' | 'vw',
  y: 50,
  yUnit: 'px' | '%' | 'vh',
  zIndex: 1,
  rotate: 0,      // градусы
  scale: 1        // 1 = 100%
}
```

**absolute** - абсолютное позиционирование (как в Figma)
**relative** - относительное (в потоке документа)

#### 2. Размеры (Size)

```typescript
{
  width: 300,
  widthUnit: 'px' | '%' | 'auto',
  height: 100,
  heightUnit: 'px' | '%' | 'auto',
  minWidth: 200,
  maxWidth: 600,
  minHeight: 50,
  maxHeight: 400,
  aspectRatio: '16/9' // опционально
}
```

#### 3. Отступы (Spacing)

```typescript
{
  paddingTop: 0,
  paddingRight: 0,
  paddingBottom: 0,
  paddingLeft: 0,
  marginTop: 0,
  marginRight: 0,
  marginBottom: 0,
  marginLeft: 0
}
```

#### 4. Стили оформления (Style)

```typescript
{
  color: '#1a202c',
  backgroundColor: '#ffffff',
  backgroundImage: 'url(...)',
  backgroundSize: 'cover' | 'contain' | 'auto',
  backgroundPosition: 'center',
  
  // Границы
  borderWidth: 1,
  borderStyle: 'none' | 'solid' | 'dashed' | 'dotted',
  borderColor: '#000000',
  borderRadius: 8,
  
  // Тени
  boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
  textShadow: '0 1px 2px rgba(0,0,0,0.5)',
  
  // Прозрачность
  opacity: 1,
  
  // Фильтры
  blur: 0,
  brightness: 100,
  contrast: 100,
  saturate: 100
}
```

#### 5. Типографика (Typography) - для текстовых элементов

```typescript
{
  fontFamily: 'Inter',
  fontSize: 16,
  fontWeight: 400 | 700 | 'bold',
  lineHeight: 1.5,
  letterSpacing: 0,
  textAlign: 'left' | 'center' | 'right' | 'justify',
  textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize',
  textDecoration: 'none' | 'underline' | 'line-through'
}
```

#### 6. Действия (Actions) - для кликабельных элементов

```typescript
{
  type: 'link' | 'scroll' | 'modal' | 'popup' | 'form' | 'custom',
  value: 'https://...' | '#section-id' | 'modal-1',
  target: '_blank' | '_self',
  scrollOffset: 100,
  customJS: 'console.log("clicked")'
}
```

#### 7. Адаптивность (Responsive)

```typescript
{
  desktop: {
    fontSize: 48,
    x: 50,
    y: 50
  },
  tablet: {
    fontSize: 36,
    x: 50,
    y: 60
  },
  mobile: {
    fontSize: 24,
    x: 50,
    y: 70
  },
  hideOn: ['mobile'] // скрыть на указанных устройствах
}
```

#### 8. Метаданные

- `id` - Уникальный идентификатор
- `name` - Название для панели слоёв
- `locked` - Заблокирован ли элемент от редактирования
- `visible` - Видимость элемента
- `createdAt` / `updatedAt` - Временные метки

---

## Типы элементов с примерами

### 1. Heading (Заголовок)

```typescript
{
  type: 'heading',
  content: {
    type: 'heading',
    text: 'Скандинавский дизайн',
    level: 1 // H1-H6
  },
  typography: {
    fontFamily: 'Inter',
    fontSize: 72,
    fontWeight: 700,
    lineHeight: 1.1,
    letterSpacing: -0.02,
    textAlign: 'center'
  }
}
```

**Особенности:**
- Рендерится как `<h1>`, `<h2>`, и т.д. в зависимости от `level`
- ContentEditable — можно редактировать прямо на холсте
- Адаптивный размер шрифта через `responsive`

### 2. Text (Текст)

```typescript
{
  type: 'text',
  content: {
    type: 'text',
    text: 'Минималистичный и функциональный дизайн',
    html: false // или true для HTML-контента
  },
  typography: {
    fontSize: 18,
    lineHeight: 1.6,
    color: '#4a5568'
  }
}
```

**Особенности:**
- Может содержать HTML (`html: true`)
- Поддержка Markdown (будущее)

### 3. Button (Кнопка)

```typescript
{
  type: 'button',
  content: {
    type: 'button',
    text: 'Начать бесплатно',
    icon: 'fas fa-arrow-right',
    iconPosition: 'right'
  },
  style: {
    backgroundColor: '#3b82f6',
    color: '#ffffff',
    borderRadius: 8
  },
  spacing: {
    paddingTop: 16,
    paddingRight: 32,
    paddingBottom: 16,
    paddingLeft: 32
  },
  action: {
    type: 'link',
    value: 'https://example.com',
    target: '_blank'
  }
}
```

**Особенности:**
- Иконка (Lucide / SVG / legacy) — опционально
- Hover-состояния через CSS
- Любые действия: ссылка, скролл, модальное окно

### 4. Image (Изображение)

```typescript
{
  type: 'image',
  content: {
    type: 'image',
    src: '/photos/hero.jpg',
    alt: 'Описание изображения',
    lazy: true
  },
  size: {
    width: 500,
    widthUnit: 'px',
    height: 0,
    heightUnit: 'auto',
    aspectRatio: '16/9'
  },
  style: {
    borderRadius: 16,
    boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
  }
}
```

**Особенности:**
- Lazy loading
- Object-fit через CSS
- Поддержка WebP/AVIF
- Маски и фильтры

### 5. Icon (Иконка)

```typescript
{
  type: 'icon',
  content: {
    type: 'icon',
    icon: 'lucide:rocket',
    style: 'lucide' // 'lucide' | 'svg' | (legacy) 'fas' | 'far' | 'fab'
  },
  style: {
    color: '#3b82f6',
    fontSize: 64
  }
}
```

**Особенности:**
- Основной набор — Lucide (SVG)
- Поддержка загрузки официальных SVG (бренд‑иконки) через медиатеку: `nb-asset://...`
- Legacy совместимость со строками вида `fas fa-...` (Font Awesome **не подключается**)

Подробно: `docs/guides/ICONS.md`.

### 6. Shape (Фигура)

```typescript
{
  type: 'shape',
  content: {
    type: 'shape',
    shape: 'rectangle' | 'circle' | 'ellipse' | 'triangle' | 'custom',
    svg: '<svg>...</svg>' // для custom
  },
  size: {
    width: 200,
    height: 200
  },
  style: {
    backgroundColor: '#667eea',
    borderRadius: 100,
    opacity: 0.5
  }
}
```

**Особенности:**
- Геометрические фигуры
- Custom SVG
- Decorative elements

### 7. Group (Группа)

```typescript
{
  type: 'group',
  content: {
    type: 'group',
    elements: [
      // Вложенные элементы
    ]
  }
}
```

**Особенности:**
- Группировка элементов
- Общие трансформации
- Как в Figma Frames

---

## Workflow (рабочий процесс)

### 1. Добавление элемента

1. Нажать на кнопку типа элемента в панели справа
2. Элемент появляется в центре блока
3. Drag & Drop для перемещения
4. Выбрать элемент для настройки в PropertiesPanel

### 2. Позиционирование

**Абсолютное:**
- Drag элемент мышкой
- Указать X/Y в настройках
- Единицы: px, %, vw, vh

**Относительное:**
- Элементы в потоке документа
- Flexbox-выравнивание

### 3. Редактирование текста

- Двойной клик по элементу
- Inline editing (contentEditable)
- Или через PropertiesPanel

### 4. Слои (Layers)

- Панель справа внизу
- Z-index управление
- Lock/Unlock элементов
- Видимость toggle

---

## Экспорт

### HTML

```html
<section id="hero" style="...">
  <div class="container">
    <h1 style="...">Заголовок</h1>
    <p style="...">Текст</p>
    <button style="...">Кнопка</button>
  </div>
</section>
```

### React

```jsx
<ZeroBlockRender data={blockData} />
```

### JSON

```json
{
  "settings": {...},
  "background": {...},
  "elements": [...]
}
```

---

## Преимущества

✅ **Один блок вместо 50** - не нужно создавать отдельные блоки для каждого случая
✅ **Абсолютная свобода** - размещайте элементы как в Figma
✅ **Быстрый дизайн** - drag & drop, inline editing
✅ **Адаптивность** - отдельные настройки для Desktop/Tablet/Mobile
✅ **Чистый код** - экспорт в HTML/React без мусора
✅ **Масштабируемость** - добавляйте новые типы элементов легко

---

## Roadmap

### Ближайшее будущее:

- [x] Базовая реализация
- [ ] Visual drag & drop
- [ ] Snap to grid
- [ ] Alignment guides
- [ ] Copy/Paste элементов
- [ ] Undo/Redo
- [ ] Keyboard shortcuts

### Средний срок:

- [ ] Responsive preview (Desktop/Tablet/Mobile)
- [ ] Breakpoint editor
- [ ] Interactions (hover, scroll animations)
- [ ] Custom CSS editor
- [ ] Themes system

### Долгосрочно:

- [ ] Components library (сохранение готовых композиций)
- [ ] Templates marketplace
- [ ] Collaboration (real-time editing)
- [ ] AI assistant (генерация layout'ов)

---

## Сравнение с конкурентами

| Функция | Nordic Builder | Webflow | Framer | Tilda |
|---------|---------------|---------|--------|-------|
| Абсолютное позиционирование | ✅ | ✅ | ✅ | ❌ |
| Inline editing | ✅ | ✅ | ✅ | ✅ |
| Free tier | ✅ | ❌ | Limited | ❌ |
| Russian UI | ✅ | ❌ | ❌ | ✅ |
| Nordic design focus | ✅ | ❌ | ❌ | ❌ |
| Price | $9/mo | $14/mo | $15/mo | $12/mo |

---

## Примеры использования

### Hero Section

- Background: gradient
- Elements:
  - Heading (центр)
  - Subheading (под заголовком)
  - Button (внизу)
  - Shape (декоративный круг справа)

### Features Grid

- Background: white
- Elements:
  - Group #1 (3 элемента: icon, heading, text)
  - Group #2 (дубликат)
  - Group #3 (дубликат)

### CTA Section

- Background: image + dark overlay
- Elements:
  - Heading (белый текст)
  - Button (большая, яркая)

---

## Технические детали

### Типы (TypeScript)

Все типы в: `/frontend/src/types/zero-block.ts`

### Компоненты

- `/blocks/zero-block/Editor.tsx` - Редактор
- `/blocks/zero-block/Render.tsx` - Рендер
- `/blocks/zero-block/schema.ts` - Схема
- `/blocks/zero-block/meta.ts` - Метаданные

### State Management

```typescript
// editorStore
updateBlockData(blockId, newData)

// Структура данных
interface ZeroBlockData {
  settings: ZeroBlockSettings
  background: ZeroBlockBackground
  elements: ZeroElement[]
}
```

---

## Заключение

Zero-Block — это будущее Nordic Builder. Вместо жёсткой структуры предопределённых блоков, мы даём пользователю **полную свободу** создавать уникальные дизайны с минималистичным скандинавским стилем.

**Философия:** Один мощный инструмент лучше, чем 50 ограниченных.

**Цель:** Сделать дизайн доступным для всех, как в Webflow, но проще и дешевле.

---

🎯 **Next step:** Добавить visual drag & drop и keyboard shortcuts для профессионального workflow.
