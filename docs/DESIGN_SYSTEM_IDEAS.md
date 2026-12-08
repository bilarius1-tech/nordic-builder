# 💡 Идеи для расширения глобальной дизайн-системы

## 🥇 Золотой стандарт (v2) — чтобы быть лучше других конструкторов

Цель: единый набор токенов + темы + редактор бренда, которые влияют на ВСЕ блоки без ручных правок.

### Технически (для разработчика)

#### 1) Единые токены (source of truth)

```ts
globalDesign: {
  colors: {
    brand: { primary, secondary, accent },
    text: { primary, muted, inverse },
    surface: { base, card, overlay },
    state: { success, warning, error, info }
  },
  typography: {
    headingFont,
    bodyFont,
    sizes: { h1, h2, h3, h4, body, small },
    weights: { heading, body },
    lineHeight: { heading, body }
  },
  spacing: {
    sectionPaddingY,
    sectionPaddingX,
    cardPadding,
    gap: { xs, sm, md, lg }
  },
  radii: { button, card, media, input },
  shadows: { soft, medium, strong },
  buttons: {
    primaryColor,
    primaryHoverColor,
    textColor,
    borderRadius,
    shadow,
    sizeScale
  },
  effects: { hover, transitions, motionEnabled }
}
```

#### 2) Темы (presets)

- 6–10 пресетов: light/dark/brand/minimal/editorial/contrast.
- Переключение темы = смена токенов.

#### 3) Brand Editor (UI)

- Один экран: Цвета → Типографика → Радиусы → Тени → Кнопки → Отступы.
- Preview: 3–5 эталонных блоков на экране.

#### 4) Контракт блоков (обязателен)

- Блоки НЕ задают цвета/радиусы/тени/шрифты вручную.
- Только CSS variables / глобальные классы.
- Исключения: `useCustomTextColors` (явное включение).

#### 5) Миграция и контроль качества

- Авто‑аудит хардкода (цвета, радиусы, шрифты).
- Отчёт + список блоков на перевод.
- Новые блоки не проходят ревью без соблюдения токенов.

### Простыми словами (для пользователя)

#### 1) Единый стиль без ручной правки

- Вы меняете 1 параметр — обновляется весь сайт.

#### 2) Темы в один клик

- Светлая, тёмная, бренд‑тема — переключаются моментально.

#### 3) Редактор бренда

- Один экран: цвета, шрифты, кнопки, скругления, тени, отступы.

#### 4) Всё выглядит одинаково аккуратно

- Кнопки, карточки, тексты всегда в одном стиле.

#### 5) Профессиональный уровень

- Сайт выглядит как у сильных студий, без «разнобоя» блоков.

### Почему это круче

- **Одна правка → весь сайт**.
- **Темизация в 1 клик** без перекраски блоков.
- **Бренд‑редактор** делает продукт системным, а не набором блоков.

## ✅ Уже реализовано (v1.0)

### Типографика
- Шрифт заголовков + цвет
- Шрифт подзаголовков + цвет
- 15 Google Fonts с кириллицей

### Кнопки
- Скругление углов (5 вариантов)
- Основной цвет + hover
- Цвет текста кнопки
- Шрифт текста кнопки
- Анимация hover (10 эффектов)
- 3 размера кнопок

---

## 🎨 Предложения для развития

### 1. Цветовая палитра (Color Palette) ⭐⭐⭐

**Описание:** Глобальная система цветов с семантическими названиями

**Структура:**
```typescript
colorPalette: {
  primary: '#2C5F2D',       // Основной (акцентный)
  secondary: '#B0824E',     // Вторичный
  accent: '#5B7C99',        // Дополнительный акцент
  success: '#4CAF50',       // Успех
  warning: '#FF9800',       // Предупреждение
  error: '#F44336',         // Ошибка
  info: '#2196F3',          // Информация
  background: {
    light: '#F5F5F5',       // Светлый фон
    dark: '#1A1A1A',        // Темный фон
    gray: '#E0E0E0'         // Серый фон
  },
  text: {
    primary: '#1A1A1A',     // Основной текст
    secondary: '#666666',   // Вторичный текст
    light: '#999999',       // Светлый текст
    dark: '#000000'         // Темный текст
  }
}
```

**UI в модалке:**
- Секция "Цветовая палитра"
- Каждый цвет: color picker + hex input
- Превью: карточки с примерами использования
- Пресеты: "Скандинавский", "Минималист", "Винтаж", "Модерн"

**CSS-переменные:**
```css
--color-primary
--color-secondary
--color-accent
--color-success
--color-warning
--color-error
--bg-light
--text-primary
```

**Применение:**
- Блоки используют семантические цвета
- При экспорте цвета встраиваются в CSS
- Быстрая смена темы одним кликом

---

### 2. Расширенная типографика ⭐⭐⭐

**Дополнения к текущей системе:**

```typescript
typography: {
  // Существующие
  headingFont: string
  headingColor: string
  subheadingFont: string
  subheadingColor: string
  
  // Новые
  bodyFont: string           // Шрифт основного текста
  bodyColor: string          // Цвет основного текста
  bodySize: string           // Размер: 'small' | 'medium' | 'large'
  lineHeight: string         // 1.5 | 1.75 | 2
  
  headingSizes: {            // Масштаб заголовков
    h1: string               // '3rem' / '4rem' / '5rem'
    h2: string
    h3: string
  }
  
  fontWeight: {
    heading: number          // 400-900
    body: number             // 300-700
  }
  
  letterSpacing: string      // 'tight' | 'normal' | 'wide'
}
```

**UI:**
- Разделение на вкладки: "Заголовки", "Текст", "Дополнительно"
- Слайдеры для размеров (16px - 24px)
- Превью всех уровней заголовков + параграф
- Переключатель "Responsive размеры" (автоматический масштаб для mobile)

---

### 3. Отступы и сетка (Spacing & Grid) ⭐⭐

**Структура:**
```typescript
spacing: {
  // Глобальные отступы
  sectionPadding: string     // '3rem' / '5rem' / '8rem'
  blockGap: string           // '1rem' / '2rem' / '4rem'
  containerMaxWidth: string  // '1200px' / '1400px' / 'full'
  
  // Внутренние отступы
  cardPadding: string        // Для карточек
  elementGap: string         // Между элементами внутри блока
  
  // Grid система
  columnGap: string          // Для сеток
  rowGap: string
}
```

**UI:**
- Визуальный редактор с превью
- Пресеты: "Компактный", "Стандарт", "Просторный"
- Превью: несколько блоков с текущими отступами

**Применение:**
- Автоматические отступы между блоками на странице
- Консистентные paddings во всех карточках
- Единый grid для всех сеточных блоков

---

### 4. Тени и глубина (Shadows & Depth) ⭐⭐

**Структура:**
```typescript
shadows: {
  small: string              // '0 2px 4px rgba(0,0,0,0.1)'
  medium: string             // '0 4px 12px rgba(0,0,0,0.15)'
  large: string              // '0 8px 24px rgba(0,0,0,0.2)'
  
  cardShadow: string         // Для карточек
  buttonShadow: string       // Для кнопок
  
  enableShadows: boolean     // Включить/выключить все тени
}
```

**UI:**
- Переключатель "Использовать тени"
- Слайдер интенсивности (0-100%)
- Превью: карточка с тенью в разных вариантах
- Пресет "Плоский дизайн" (без теней)

---

### 5. Скругления (Border Radius) ⭐⭐

**Расширение текущей системы:**

```typescript
borderRadius: {
  // Для кнопок (уже есть)
  button: string
  
  // Для других элементов
  card: string               // Карточки
  image: string              // Изображения
  input: string              // Поля ввода
  
  // Глобальное значение
  default: string            // По умолчанию для всех
}
```

**UI:**
- Отдельные настройки для каждого типа элемента
- Кнопка "Применить ко всем"
- Пресеты: "Острый", "Мягкий", "Круглый"

---

### 6. Эффекты и анимации ⭐⭐

**Структура:**
```typescript
effects: {
  animationSpeed: 'slow' | 'normal' | 'fast'  // 0.5s / 0.3s / 0.15s
  
  transitions: {
    enabled: boolean
    easing: 'linear' | 'ease' | 'ease-in-out' | 'spring'
  }
  
  hoverEffects: {
    cards: 'lift' | 'glow' | 'zoom' | 'none'
    images: 'zoom' | 'grayscale' | 'brightness' | 'none'
    links: 'underline' | 'color' | 'background' | 'none'
  }
  
  scrollAnimations: {
    enabled: boolean
    type: 'fade' | 'slide' | 'scale' | 'none'
    offset: number             // Когда начинать (% от viewport)
  }
}
```

**UI:**
- Вкладка "Эффекты"
- Превью каждого эффекта в реальном времени
- Переключатель "Включить анимации появления"
- Тестовая карточка для проверки hover

---

### 7. Responsive настройки ⭐⭐

**Структура:**
```typescript
responsive: {
  breakpoints: {
    mobile: number         // 768px
    tablet: number         // 1024px
    desktop: number        // 1280px
  }
  
  mobileOverrides: {
    headingSize: 'smaller' | 'same' | 'larger'
    buttonSize: 'smaller' | 'same'
    sectionPadding: 'smaller' | 'same'
  }
}
```

**UI:**
- Превью в 3 размерах экрана одновременно
- Быстрый переключатель Mobile/Desktop
- Автоматическая оптимизация для mobile

---

### 8. Иконки и графика ⭐

**Структура:**
```typescript
icons: {
  library: 'fontawesome' | 'lucide' | 'heroicons'
  size: 'small' | 'medium' | 'large'
  color: string              // Цвет иконок по умолчанию
  style: 'outlined' | 'filled' | 'duotone'
}
```

**UI:**
- Выбор библиотеки иконок
- Цвет и размер по умолчанию
- Галерея часто используемых иконок

---

### 9. Формы и поля ввода ⭐⭐

**Структура:**
```typescript
forms: {
  inputStyle: 'outlined' | 'filled' | 'underlined'
  borderRadius: string
  borderColor: string
  focusColor: string         // Цвет при фокусе
  
  labelStyle: 'floating' | 'top' | 'inline'
  
  errorColor: string
  successColor: string
}
```

**UI:**
- Превью формы с разными стилями
- Настройки состояний (default, focus, error)

---

### 10. Header & Footer стили ⭐

**Структура:**
```typescript
layout: {
  header: {
    height: string           // '80px' / '100px'
    background: string
    sticky: boolean          // Фиксированный при скролле
    shadow: boolean
  }
  
  footer: {
    background: string
    textColor: string
    padding: string
    divider: boolean         // Разделитель сверху
  }
  
  container: {
    maxWidth: string         // 1200px / 1400px / full
    padding: string          // Горизонтальные отступы
  }
}
```

---

### 11. Темная тема (Dark Mode) ⭐⭐⭐

**Структура:**
```typescript
darkMode: {
  enabled: boolean
  
  colors: {
    background: string       // Фон в темной теме
    text: string             // Текст в темной теме
    primary: string          // Акцент в темной теме
    // ... все цвета из палитры
  }
  
  autoSwitch: boolean        // Автопереключение по системе
}
```

**UI:**
- Переключатель Light/Dark в превью
- Отдельные настройки цветов для темной темы
- Автоматическая инверсия светлых цветов

---

### 12. Пресеты и темы ⭐⭐⭐

**Готовые дизайн-системы одним кликом:**

```typescript
presets: {
  'scandinavian': {
    // Текущий дизайн
  },
  'minimalist': {
    // Монохром, много белого
  },
  'vibrant': {
    // Яркие цвета, градиенты
  },
  'corporate': {
    // Строгий бизнес-стиль
  },
  'creative': {
    // Креативные шрифты и цвета
  }
}
```

**UI:**
- Галерея пресетов с превью
- Возможность сохранить свой пресет
- Экспорт/импорт пресетов (JSON)

---

### 13. Кастомные CSS-переменные ⭐

**Возможность добавлять свои переменные:**

```typescript
customVariables: {
  [key: string]: string
}
```

**Пример:**
```
--my-custom-blue: #3498db
--feature-card-bg: rgba(255, 255, 255, 0.95)
```

**UI:**
- Список переменных (name + value)
- Кнопка "Добавить переменную"
- Автокомплит для использования в блоках

---

## 🎯 Приоритизация

### Высокий приоритет (v1.1):
1. ✅ **Цвет и шрифт текста кнопок** (реализовано)
2. **Цветовая палитра** - критично для брендинга
3. **Spacing система** - важно для консистентности
4. **Темная тема** - популярная функция

### Средний приоритет (v1.2):
5. Расширенная типографика
6. Тени и глубина
7. Пресеты дизайн-систем
8. Responsive настройки

### Низкий приоритет (v2.0):
9. Эффекты и анимации (частично есть)
10. Формы и поля ввода
11. Layout настройки
12. Кастомные переменные

---

## 💡 Дополнительные идеи

### A. Библиотека компонентов
- Не только блоки, но и переиспользуемые UI-компоненты
- Кнопки, карточки, бейджи с глобальными стилями
- Drag & drop компонентов в блоки

### B. AI-ассистент дизайна
- "Создай цветовую палитру для кофейни"
- "Подбери шрифты для юридической фирмы"
- Анализ сочетаемости цветов

### C. Accessibility (A11Y)
- Проверка контрастности цветов (WCAG)
- Рекомендации по размеру шрифтов
- Семантические цвета для людей с дальтонизмом

### D. Экспорт дизайн-токенов
- Экспорт в Figma Variables
- Экспорт в JSON для других проектов
- Экспорт в CSS/SCSS/Less

### E. История изменений
- Версионирование дизайн-системы
- Откат к предыдущей версии
- Сравнение версий (diff)

---

## 🔧 Архитектурные решения

### Модульность
Каждая секция дизайн-системы = отдельный компонент модалки:
- `<TypographySettings />`
- `<ColorPaletteSettings />`
- `<SpacingSettings />`
- `<EffectsSettings />`

### Пресеты
Хранить в `frontend/src/presets/`:
```
presets/
├── scandinavian.json
├── minimalist.json
├── vibrant.json
└── corporate.json
```

### Валидация
- Проверка корректности HEX цветов
- Минимальные/максимальные значения для размеров
- Предупреждения о низкой контрастности

### Производительность
- Debounce при изменении настроек
- Ленивая загрузка превью
- Мемоизация компонентов

---

**Последнее обновление:** 11 января 2026  
**Автор:** Nordic Builder Team
