# 🧱 Schema-Driven Architecture

См. также:
- Архитектура настроек (слои, приоритеты, guardrails): [docs/architecture/SETTINGS_ARCHITECTURE.md](SETTINGS_ARCHITECTURE.md)
- Settings Manifest v1 (норматив): [docs/specs/SETTINGS_MANIFEST_V1_SPEC.md](../specs/SETTINGS_MANIFEST_V1_SPEC.md)

> **Главная идея**: Блок = JSON-схема + шаблон + стили + правила, а НЕ "HTML с кучей if"

## ✅ Статус в коде (MVP уже реализован)

В проекте уже есть рабочий MVP, который **автоматически генерирует панель “Контент” в правом PropertiesPanel из `schema` блока**.

- Панель настроек: [frontend/src/components/SchemaBasedSettings.tsx](../../frontend/src/components/SchemaBasedSettings.tsx)
- Рендереры полей: [frontend/src/components/SchemaFields](../../frontend/src/components/SchemaFields)
- Типы schema: [frontend/src/types/index.ts](../../frontend/src/types/index.ts)
- Подключение в UI: [frontend/src/components/PropertiesPanel/PropertiesPanel.tsx](../../frontend/src/components/PropertiesPanel/PropertiesPanel.tsx)
- Дефолты при добавлении блока: [frontend/src/core/BlockRegistry.ts](../../frontend/src/core/BlockRegistry.ts)

### Примеры “как должно быть” (1 Text + 1 Advantages)

- Text: [frontend/src/blocks/text-magazine-01/schema.ts](../../frontend/src/blocks/text-magazine-01/schema.ts)
- Advantages: [frontend/src/blocks/advantages-magazine-01/schema.ts](../../frontend/src/blocks/advantages-magazine-01/schema.ts)

### Как включить schema-driven настройки для нового блока

1) Создайте `schema.ts` и опишите `BlockSchema` (типы полей ограничены и заданы в `SchemaField.type`).
2) Подключите в `index.ts` блока: `schema: <yourSchema>`.
3) Обновите `getDefaultData()` так, чтобы возвращались значения по умолчанию (или используйте `*.Default` из `data.ts`, как в примерах).

После этого, при выборе блока в редакторе, вкладка “Контент” будет генерироваться автоматически.

Это архитектура, которую используют **Tilda / Webflow / Nicepage** - но в упрощённом виде для быстрой реализации.

---

## 🎯 Проблема текущего подхода

❌ **Сейчас:**
- Блок = React компонент с ручным кодом
- Формы редактирования внутри каждого Editor.tsx
- Дублирование логики в каждом блоке
- Сложно масштабировать до 500+ блоков

✅ **Schema-driven:**
- Блок = JSON описание
- Формы генерируются автоматически из schema
- Вся логика редактирования в одном месте
- **Блоки создаются в 3-5 раз быстрее**

---

## 📐 Структура блока (новая модель)

```typescript
{
  "id": "hero_01",
  "category": "hero",
  "name": "Hero с кнопкой",
  "preview": "/previews/hero_01.png",

  "schema": { ... },        // что можно менять
  "defaults": { ... },      // значения по умолчанию
  "template": "...",        // HTML / JSX / Blade
  "styles": "...",          // CSS / Tailwind / tokens
  "rules": { ... }          // ограничения (min/max, required)
}
```

---

## ⚙️ Schema (сердце системы)

**Вся логика редактирования крутится вокруг schema**

### Пример schema блока

```typescript
{
  "title": {
    "type": "text",
    "label": "Заголовок",
    "default": "Мы делаем сайты",
    "placeholder": "Введите заголовок...",
    "maxLength": 80
  },
  
  "subtitle": {
    "type": "textarea",
    "label": "Подзаголовок",
    "default": "",
    "rows": 3
  },
  
  "button": {
    "type": "group",
    "label": "Кнопка",
    "fields": {
      "text": {
        "type": "text",
        "default": "Оставить заявку"
      },
      "url": {
        "type": "link",
        "default": "#"
      },
      "style": {
        "type": "select",
        "options": [
          { "label": "Основная", "value": "primary" },
          { "label": "Контурная", "value": "outline" }
        ],
        "default": "primary"
      }
    }
  },
  
  "background": {
    "type": "background",
    "label": "Фон",
    "modes": ["color", "image", "gradient"],
    "default": {
      "type": "color",
      "value": "#ffffff"
    }
  }
}
```

### Что это даёт

✅ **Автоматическая панель редактирования** - форма генерируется из schema
✅ **Быстрое создание блоков** - описал schema → блок готов
✅ **Масштабируемость** - легко добавлять новые типы полей
✅ **Валидация из коробки** - правила в schema
✅ **Дизайнеры могут создавать блоки** - без программиста

---

## 🧩 Типы полей (ограниченный набор!)

> ❌ Ошибка: делать "свободный HTML"
> ✅ Правильно: **набор примитивов** (90% блоков)

### Базовые типы

| Тип | Назначение | Пример |
|-----|-----------|--------|
| `text` | Заголовки, короткий текст | Заголовок hero |
| `textarea` | Описание, длинный текст | Подзаголовок |
| `image` | Картинка | Фото блока |
| `link` | Ссылка | URL кнопки |
| `button` | Кнопка | CTA |
| `select` | Выбор из списка | Стиль кнопки |
| `switch` | Вкл/выкл | Показать элемент |
| `color` | Цвет | Фон, текст |
| `background` | Фон (цвет/картинка/градиент) | Фон блока |
| `repeater` ⭐ | **Список элементов** | Карточки, галерея |
| `group` | Логическая группа | Настройки кнопки |

---

## ⭐ Repeater - самое важное

**Repeater = массив элементов с одинаковой структурой**

Используется для:
- ✅ Карточки преимуществ (Features)
- ✅ Тарифы (Pricing)
- ✅ Отзывы (Testimonials)
- ✅ Галереи (Gallery)
- ✅ FAQ (Accordion)

### Пример: Features блок с repeater

```typescript
{
  "title": {
    "type": "text",
    "label": "Заголовок секции",
    "default": "Наши преимущества"
  },
  
  "features": {
    "type": "repeater",
    "label": "Преимущества",
    "min": 2,
    "max": 6,
    "default": [
      {
        "icon": "fa-rocket",
        "title": "Быстрая разработка",
        "text": "Создаём сайты за 2 недели"
      },
      {
        "icon": "fa-shield",
        "title": "Надёжность",
        "text": "99.9% uptime гарантия"
      },
      {
        "icon": "fa-star",
        "title": "Качество",
        "text": "Премиум дизайн и код"
      }
    ],
    "fields": {
      "icon": {
        "type": "icon",
        "label": "Иконка"
      },
      "title": {
        "type": "text",
        "label": "Заголовок",
        "maxLength": 50
      },
      "text": {
        "type": "textarea",
        "label": "Описание",
        "rows": 3
      }
    }
  }
}
```

В UI это будет:
- ➕ "Добавить преимущество" (если < max)
- 🗑️ "Удалить" (если > min)
- ⬆️⬇️ Drag & drop для сортировки
- 📝 Редактирование каждого элемента

---

## 🎨 Разделение: контент ≠ дизайн

> ❌ Плохо: Пользователь меняет всё подряд (шрифты, размеры, отступы)
> ✅ Хорошо: **Ограниченный дизайн + гибкий контент**

### Подход: стили блока = варианты (modes)

```typescript
{
  "mode": {
    "type": "select",
    "label": "Стиль блока",
    "options": [
      { "label": "Вариант 1", "value": "style_1", "preview": "/previews/hero_style_1.jpg" },
      { "label": "Вариант 2", "value": "style_2", "preview": "/previews/hero_style_2.jpg" },
      { "label": "Вариант 3", "value": "style_3", "preview": "/previews/hero_style_3.jpg" }
    ],
    "default": "style_1"
  }
}
```

CSS:
```css
.hero.style_1 {
  /* Вариант 1: минимализм */
  padding: 100px 20px;
  text-align: left;
}

.hero.style_2 {
  /* Вариант 2: центрирование */
  padding: 120px 20px;
  text-align: center;
}

.hero.style_3 {
  /* Вариант 3: полноэкранный */
  height: 100vh;
  display: flex;
  align-items: center;
}
```

**Это ускоряет разработку ×10** - не надо делать кастомизацию каждого параметра.

---

## 🧠 Режимы блоков (layout modes)

**Один блок → несколько режимов отображения**

### Пример: Content блок

```typescript
{
  "layout": {
    "type": "select",
    "label": "Расположение",
    "options": [
      { "label": "Текст слева", "value": "left" },
      { "label": "Текст справа", "value": "right" },
      { "label": "Центрировано", "value": "center" },
      { "label": "Стек", "value": "stacked" }
    ],
    "default": "left"
  }
}
```

**Результат:** 1 блок = 4 варианта вместо 4 отдельных блоков!

---

## 🔁 Процесс создания блока (15-30 минут)

1. **Взять готовый дизайн** (Figma/шаблон)
2. **Выделить изменяемые элементы** (что пользователь может редактировать)
3. **Описать schema** (типы полей + defaults; для каждого изображения — отдельное `*Alt` поле, в т.ч. внутри repeater)
4. **Создать template** (JSX с переменными из schema)
5. **Привязать schema → template**
6. **Готово!** 🚀

### До vs После

| Задача | Без schema | Со schema |
|--------|------------|-----------|
| Создать hero блок | **2-3 часа** | **15-30 мин** |
| Форма редактирования | Ручной код | **Автогенерация** |
| Добавить поле | Править Editor.tsx | Добавить в schema |
| Валидация | Ручная проверка | **Из коробки** |
| Создать 50 блоков | **100-150 ч** | **20-30 ч** ⚡ |

---

## 🧰 Техническая реализация

### Frontend (React + TypeScript)

```typescript
// 1. Определяем schema блока
const heroSchema = {
  title: { type: 'text', default: 'Hero Title' },
  subtitle: { type: 'textarea', default: '' },
  button: {
    type: 'group',
    fields: {
      text: { type: 'text', default: 'Button' },
      url: { type: 'link', default: '#' }
    }
  }
}

// 2. SchemaFieldRenderer автоматически генерирует форму
<SchemaFieldRenderer
  schema={heroSchema}
  data={block.data}
  onChange={(updates) => updateBlock(block.id, updates)}
/>

// 3. Template рендерит с данными
<BlockTemplate
  template={heroTemplate}
  data={block.data}
  globalDesign={globalDesign}
/>
```

### Backend (Laravel + JSON)

```php
// Страница = массив блоков
{
  "id": "page_123",
  "blocks": [
    {
      "id": "block_1",
      "type": "hero_01",
      "data": {
        "title": "Мы делаем сайты",
        "subtitle": "Быстро и качественно",
        "button": {
          "text": "Заказать",
          "url": "/contact"
        }
      }
    },
    {
      "id": "block_2",
      "type": "features_grid",
      "data": {
        "features": [
          { "icon": "rocket", "title": "Скорость" },
          { "icon": "shield", "title": "Надёжность" }
        ]
      }
    }
  ]
}
```

---

## 🧨 Главное правило (золотое)

> ❗ **Пользователь НЕ должен создавать дизайн**
> 
> Он **комбинирует готовые решения**

Именно так делают **Tilda / Webflow / Framer / Nicepage**

---

## 🚀 План внедрения

### Phase 1: Основа (2-3 дня)

1. ✅ Расширить `SchemaField` типы:
   - ✅ text, textarea, image, link, boolean, select
   - 🔲 **repeater** (ключевой!)
   - 🔲 group, background, icon

2. 🔲 Создать `SchemaFieldRenderer` компонент:
   - Генерирует форму из schema
   - Обрабатывает изменения
   - Валидация из коробки

3. 🔲 Обновить `BlockRegistry`:
   - ✅ `getDefaultData()` - дефолты из schema
   - 🔲 `validateData()` - проверка по rules
   - 🔲 `getFieldTypes()` - список всех типов

### Phase 2: Repeater (1-2 дня)

4. 🔲 Реализовать `RepeaterField` компонент:
   - ➕ Добавить элемент
   - 🗑️ Удалить элемент
   - ⬆️⬇️ Сортировка (drag & drop)
   - 📝 Редактирование вложенных полей

5. 🔲 Создать блоки с repeater:
   - Features grid (карточки)
   - Pricing table (тарифы)
   - Testimonials (отзывы)

### Phase 3: Автогенерация (1 день)

6. 🔲 Универсальный `BlockEditor`:
   - Читает schema блока
   - Рендерит форму через SchemaFieldRenderer
   - Больше НЕ нужны отдельные Editor.tsx!

7. 🔲 Обновить генератор блоков:
   - Генерирует только schema + template
   - Editor.tsx больше не создаётся
   - Render.tsx → просто BlockTemplate

---

## 📊 Метрики успеха

| Метрика | Сейчас | Цель |
|---------|--------|------|
| Время создания блока | 2-3 часа | **15-30 мин** |
| Количество блоков | 3 | **50+** за месяц |
| Дублирование кода | Высокое | **Минимум** |
| Масштабируемость | Сложно | **Легко** |
| Автоматизация форм | 0% | **100%** |

---

## 🎯 Примеры блоков

### Hero блок (простой)
```typescript
{
  title: { type: 'text' },
  subtitle: { type: 'textarea' },
  button: { type: 'group', fields: {...} },
  image: { type: 'image' },
  layout: { type: 'select', options: ['left', 'center', 'right'] }
}
```

### Features блок (с repeater)
```typescript
{
  title: { type: 'text' },
  subtitle: { type: 'textarea' },
  features: {
    type: 'repeater',
    min: 2,
    max: 6,
    fields: {
      icon: { type: 'icon' },
      title: { type: 'text' },
      text: { type: 'textarea' }
    }
  },
  layout: { type: 'select', options: ['grid-2', 'grid-3', 'grid-4'] }
}
```

### Pricing блок (сложный repeater)
```typescript
{
  title: { type: 'text' },
  plans: {
    type: 'repeater',
    min: 2,
    max: 4,
    fields: {
      name: { type: 'text' },
      price: { type: 'text' },
      currency: { type: 'select', options: ['₽', '$', '€'] },
      features: {
        type: 'repeater',
        fields: {
          text: { type: 'text' },
          included: { type: 'boolean' }
        }
      },
      button: { type: 'group', fields: {...} },
      highlighted: { type: 'boolean' }
    }
  }
}
```

---

## ✅ Преимущества schema-driven

1. **Скорость разработки** - блоки в 3-5 раз быстрее
2. **Масштабируемость** - легко создавать сотни блоков
3. **Единообразие** - все блоки работают одинаково
4. **Автоматизация** - формы генерируются автоматически
5. **Валидация** - из коробки
6. **Версионирование** - schema может эволюционировать
7. **API-friendly** - schema = JSON = легко в БД

---

## 📚 Ссылки

- **Tilda Zero Block** - schema + визуальный редактор
- **Webflow CMS** - structured content + design modes
- **Framer Components** - props = schema fields
- **Nicepage** - template + content separation
- **Easyblocks** - declarative block configuration

---

## 🎓 Выводы

> **Schema-driven = правильное решение для масштабируемого конструктора**

Это не "админка с кучей костылей", а **продуманная архитектура**, которая:
- ✅ Ускоряет разработку
- ✅ Упрощает масштабирование
- ✅ Позволяет дизайнерам создавать блоки
- ✅ Даёт гибкость пользователям БЕЗ хаоса

**Следующий шаг:** Реализовать SchemaFieldRenderer + repeater = 80% работы
