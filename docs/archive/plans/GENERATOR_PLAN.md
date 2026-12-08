# 🎯 Nordic Builder Generator - Inspired by Easyblocks

## Концепция

**Подход Easyblocks:** Декларативное описание компонентов через конфиг
**Наш подход:** CLI генератор + шаблоны для быстрого создания блоков

---

## 📦 Структура генератора

### Команда
```bash
npm run create-block
```

### Интерактивный режим
```
? Название блока: hero-modern
? Категория: hero
? Какие элементы нужны:
  [x] Заголовок (title)
  [x] Подзаголовок (subtitle)
  [ ] Текст (description)
  [x] Кнопка (button)
  [x] Изображение (image)
  [ ] Иконка (icon)
  [ ] Бейдж (badge)

? Layout:
  [x] Split (50/50)
  [ ] Centered
  [ ] Stacked

✅ Создан блок hero-modern!
📁 frontend/src/blocks/hero-modern/
```

---

## 🛠️ Генератор файлов

### 1. Конфигурация блока (block.config.json)
```json
{
  "id": "hero-modern",
  "name": "Hero Modern",
  "category": "hero",
  "version": "1.0.0",
  "elements": {
    "title": {
      "type": "heading",
      "required": true,
      "default": "Заголовок блока"
    },
    "subtitle": {
      "type": "subheading",
      "required": false,
      "default": "Подзаголовок"
    },
    "button": {
      "type": "button",
      "required": false,
      "fields": [
        "text",
        "icon",
        "iconPosition",
        "link",
        "linkType",
        "size",
        "show"
      ]
    },
    "image": {
      "type": "image",
      "required": false,
      "default": "/placeholder.jpg"
    }
  },
  "layout": {
    "type": "split",
    "contentPosition": "left",
    "imagePosition": "right"
  },
  "styling": {
    "useGlobalDesign": true,
    "customStyles": []
  }
}
```

### 2. Генерация из шаблонов

#### Шаблон meta.ts
```typescript
import { BlockMeta } from '../../types'

export const meta: BlockMeta = {
  id: '{{blockId}}',
  name: '{{blockName}}',
  category: '{{category}}',
  premium: false,
  description: '{{description}}',
  version: '{{version}}',
  tags: {{tags}},
}
```

#### Шаблон schema.ts
```typescript
import { BlockSchema } from '../../types'

export const schema: BlockSchema = {
  {{#each elements}}
  {{#if this.isHeading}}
  '{{this.name}}': {
    name: '{{this.name}}',
    label: '{{this.label}}',
    type: 'textarea',
    default: '{{this.default}}'
  },
  {{/if}}
  {{#if this.isButton}}
  'buttonText': {
    name: 'buttonText',
    label: 'Текст кнопки',
    type: 'text',
    default: 'Кнопка'
  },
  'buttonIcon': {
    name: 'buttonIcon',
    label: 'Иконка',
    type: 'text',
    default: ''
  },
  // ... остальные поля кнопки
  {{/if}}
  {{/each}}
}
```

#### Шаблон Editor.tsx
```typescript
import React from 'react'
import { useEditorStore } from '../../store/editorStore'

interface {{ComponentName}}EditorProps {
  data: any
  blockId: string
}

export const {{ComponentName}}Editor: React.FC<{{ComponentName}}EditorProps> = ({ data, blockId }) => {
  const { updateBlock } = useEditorStore()
  const globalDesign = useEditorStore((state) => state.project?.globalDesign)

  const {
    {{#each elements}}
    {{this.name}} = '{{this.default}}',
    {{/each}}
  } = data

  const onChange = (field: string, value: any) => {
    updateBlock(blockId, { ...data, [field]: value })
  }

  // Layout logic
  {{#if layout.isSplit}}
  return (
    <div className="flex items-center gap-12">
      {{#if layout.contentPosition === 'left'}}
      <div className="flex-1">
        {{> contentBlock}}
      </div>
      <div className="flex-1">
        {{> imageBlock}}
      </div>
      {{else}}
      <div className="flex-1">
        {{> imageBlock}}
      </div>
      <div className="flex-1">
        {{> contentBlock}}
      </div>
      {{/if}}
    </div>
  )
  {{/if}}

  {{#if layout.isCentered}}
  return (
    <div className="text-center max-w-3xl mx-auto">
      {{> contentBlock}}
      {{> imageBlock}}
    </div>
  )
  {{/if}}
}

export default {{ComponentName}}Editor
```

---

## 🎨 Partials (переиспользуемые блоки шаблонов)

### contentBlock.hbs
```handlebars
{{#if elements.title}}
<h1 
  style={{
    fontFamily: globalDesign?.typography?.headingFont,
    color: globalDesign?.typography?.headingColor
  }}
  contentEditable
  onBlur={(e) => onChange('title', e.currentTarget.textContent)}
>
  {title}
</h1>
{{/if}}

{{#if elements.subtitle}}
<h3 
  style={{
    fontFamily: globalDesign?.typography?.subheadingFont,
    color: globalDesign?.typography?.subheadingColor
  }}
  contentEditable
  onBlur={(e) => onChange('subtitle', e.currentTarget.textContent)}
>
  {subtitle}
</h3>
{{/if}}

{{#if elements.button}}
{{> buttonComponent}}
{{/if}}
```

### buttonComponent.hbs
```handlebars
{showButton && (
  <button
    style={{
      backgroundColor: globalDesign?.buttons?.primaryColor,
      color: globalDesign?.buttons?.textColor,
      borderRadius: globalDesign?.buttons?.borderRadius === 'full' ? '9999px' : '8px'
    }}
    className={`inline-flex items-center gap-2 ${buttonSizeClasses[buttonSize]}`}
  >
    {buttonIcon && buttonIconPosition === 'left' && (
      <i className={buttonIcon} />
    )}
    <span 
      contentEditable
      onBlur={(e) => onChange('buttonText', e.currentTarget.textContent)}
    >
      {buttonText}
    </span>
    {buttonIcon && buttonIconPosition === 'right' && (
      <i className={buttonIcon} />
    )}
  </button>
)}
```

---

## 📂 Структура проекта генератора

```
scripts/
  ├── create-block/
  │   ├── index.js           # Главный скрипт
  │   ├── prompts.js         # Интерактивные вопросы
  │   ├── generator.js       # Генерация файлов
  │   ├── templates/         # Шаблоны
  │   │   ├── meta.ts.hbs
  │   │   ├── schema.ts.hbs
  │   │   ├── Editor.tsx.hbs
  │   │   ├── Render.tsx.hbs
  │   │   └── index.ts.hbs
  │   └── partials/          # Переиспользуемые части
  │       ├── contentBlock.hbs
  │       ├── imageBlock.hbs
  │       ├── buttonComponent.hbs
  │       └── iconComponent.hbs
```

---

## 🔧 Технологии

### Пакеты для генератора:
```json
{
  "devDependencies": {
    "inquirer": "^9.2.12",        // Интерактивные вопросы
    "handlebars": "^4.7.8",       // Шаблонизатор
    "chalk": "^5.3.0",            // Цветной вывод
    "ora": "^7.0.1",              // Спиннеры загрузки
    "fs-extra": "^11.2.0"         // Работа с файлами
  }
}
```

---

## 🚀 Примеры использования

### 1. Создать Hero блок
```bash
npm run create-block -- \
  --name=hero-modern \
  --category=hero \
  --with-title \
  --with-subtitle \
  --with-button \
  --with-image \
  --layout=split
```

### 2. Создать Features блок
```bash
npm run create-block -- \
  --name=features-grid-3 \
  --category=features \
  --with-title \
  --with-items \
  --items-count=3 \
  --item-fields=icon,title,text
```

### 3. Создать CTA блок
```bash
npm run create-block -- \
  --name=cta-banner \
  --category=cta \
  --with-title \
  --with-text \
  --with-button \
  --layout=centered \
  --with-background
```

---

## ✨ Преимущества подхода

### От Easyblocks взяли:
✅ **Декларативность** - блоки описываются конфигом
✅ **Separation of Concerns** - общая логика отдельно от контента
✅ **Framework подход** - система расширяема

### Наши улучшения:
✅ **Проще** - не нужно изучать новый синтаксис
✅ **Быстрее** - генератор создаёт всё за секунды
✅ **Знакомо** - обычный React + TypeScript
✅ **Гибко** - можно редактировать сгенерированный код

---

## 🎯 План реализации

### Phase 1: Создать генератор (1 день)
1. Установить зависимости
2. Создать интерактивные prompts
3. Создать шаблоны
4. Создать генератор файлов
5. Протестировать создание 1 блока

### Phase 2: Создать блоки (2 дня)
Используя генератор создать:
- 4 Hero блока
- 3 Features блока
- 3 Content блока
- 2 CTA блока
- 2 Gallery блока
- 3 Other блока

**ИТОГО: 17 блоков за 2 дня!**

### Phase 3: Добавить Drag & Drop (1 день)
Когда блоков много - добавить перетаскивание

---

## 🔮 Будущие улучшения

### Вдохновлённые Easyblocks:
- [ ] Система design tokens (уже есть globalDesign!)
- [ ] Responsive fields (desktop/tablet/mobile)
- [ ] Templates система (избранные блоки)
- [ ] External data integration
- [ ] Server-side rendering (уже работает!)
- [ ] History management (undo/redo)

### Уникальные для Nordic Builder:
- [ ] AI-генерация контента для блоков
- [ ] Automatic semantic HTML
- [ ] Built-in SEO optimization
- [ ] Performance monitoring
- [ ] A/B testing integration

---

## 💎 Ключевая идея

**Easyblocks подход:** Создать универсальный framework
**Nordic Builder подход:** CLI генератор + готовые шаблоны

**Результат:** Лучшее из двух миров!
- Простота и скорость генератора
- Гибкость framework подхода
- Знакомый React код
- Scandinavian дизайн из коробки

---

## 🏁 Next Step

**Создаём генератор блоков прямо сейчас?**

После этого сможем создавать новые блоки за 5 минут каждый! 🚀
