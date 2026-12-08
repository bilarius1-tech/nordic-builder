# Автосохранение и История Действий

## Реализованные функции

### 1. **Автосохранение (Auto-Save)**

Все изменения проекта автоматически сохраняются в `localStorage`:

- **Триггеры автосохранения:**
  - Добавление блока (`addBlock`)
  - Удаление блока (`removeBlock`)
  - Обновление контента блока (`updateBlock`)
  - Перемещение блока (`moveBlock`)
  - Изменение глобального дизайна (`updateGlobalDesign`)
  - Дублирование блока (`duplicateBlock`)
  - Скрытие/показ блока (`toggleBlockVisibility`)
  - Добавление в избранное (`addToFavorites`)

- **Индикация:** В header отображается "✓ Автосохранение"
- **Toast-уведомления:** При каждом действии появляется уведомление

### 2. **История действий (Undo/Redo)**

Реализована система отмены и повтора действий:

- **Лимит:** Хранится до 50 состояний в памяти
- **Клавиатурные сокращения:**
  - `Ctrl+Z` (или `Cmd+Z` на Mac) — отмена
  - `Ctrl+Shift+Z` (или `Cmd+Shift+Z`) — повтор
- **UI:** Кнопки Undo/Redo в header с индикацией доступности
- **Механизм:** Deep clone проекта для предотвращения мутаций

### 2.1 **История проекта (Снапшоты / точки восстановления)**

Это отдельная функция от Undo/Redo.

- **Undo/Redo** — быстрый откат нескольких последних действий *в рамках текущей сессии редактора*.
- **Снапшоты** — сохранённые «точки восстановления» проекта (полный JSON проекта), чтобы можно было безопасно откатываться даже после импорта/миграций/экспорта.

**Где хранятся снапшоты**

- Локально в браузере в IndexedDB.
- Не отправляются на сервер.
- Храним последние ~80 снапшотов (старые удаляются автоматически).

**Когда создаются авто-снапшоты**

- при старте сессии (первое открытие редактора в текущей вкладке),
- перед экспортом и предпросмотром,
- при импорте проекта,
- перед миграцией формата проекта (safety-backup → импорт в снапшоты после запуска UI).

**Откат к снапшоту (UX)**

При нажатии «Откатить» открывается подтверждение, где показывается «что изменится» (например, имя проекта и количество страниц),
и есть кнопка **«Сделать снапшот перед откатом»** — создаёт точку восстановления текущего состояния *в один клик*, без prompt.

### 3. **Desktop/Mobile просмотр**

Переключение между режимами просмотра:

- **Desktop:** Canvas шириной до 1280px (max-w-6xl)
- **Mobile:** Canvas шириной 375px (iPhone стандарт)
- **Переключатель:** В header, сохраняется в проекте
- **Плавная анимация:** transition-all для смены режимов

### 4. **Дублирование блоков**

Быстрое копирование блоков:

- **Где:** Кнопка "Дублировать блок" в PropertiesPanel (вкладка "Контент")
- **Поведение:** 
  - Создаётся точная копия с новым UUID
  - Вставляется сразу после оригинала
  - Автоматически выбирается новый блок
- **Deep copy:** Данные клонируются через JSON для независимости

### 5. **Система избранного (Favorites/Templates)**

Сохранение блоков как шаблонов:

- **Сохранение:** Кнопка "Сохранить в избранное" в PropertiesPanel
  - При клике — запрос названия шаблона
  - Сохраняет тип блока и все данные
- **Просмотр:** Кнопка со звездой в header
  - Бейдж с количеством избранных блоков
  - Модальное окно с grid-карточками
- **Использование:** 
  - Добавление блока из избранного на страницу
  - Удаление из избранного

### 6. **Скрытие блоков (Visibility Toggle)**

Временное скрытие блоков без удаления:

- **Где:** Checkbox в PropertiesPanel (вкладка "Контент")
- **Индикация:** 
  - 👁️ Блок виден
  - 🙈 Блок скрыт
- **Поведение:** 
  - Скрытые блоки не отображаются в Canvas
  - Данные сохраняются в проекте
  - Можно в любой момент восстановить
- **Default:** Все блоки по умолчанию видимы (`visible: true`)

## Архитектура

### Store Structure (editorStore.ts)

```typescript
interface EditorState {
  // История
  history: HistoryState[]     // Массив состояний (max 50)
  historyIndex: number         // Текущая позиция в истории
  
  // Методы
  autoSave: () => void
  undo: () => void
  redo: () => void
  canUndo: () => boolean
  canRedo: () => boolean
  setViewMode: (mode: 'desktop' | 'mobile') => void
  duplicateBlock: (blockId: string) => void
  toggleBlockVisibility: (blockId: string) => void
  addToFavorites: (blockId: string, name: string) => void
  removeFromFavorites: (favoriteId: string) => void
  addBlockFromFavorite: (favoriteId: string) => void
}
```

### Helper Functions

```typescript
// Сохранение в localStorage с обработкой ошибок
const saveToLocalStorage = (project: Project) => {
  try {
    localStorage.setItem('nordic-builder-project', JSON.stringify(project))
  } catch (error) {
    console.error('Failed to save to localStorage:', error)
  }
}

// Добавление состояния в историю с лимитом
const addToHistory = (project: Project, history: HistoryState[], historyIndex: number) => {
  const newState: HistoryState = {
    project: JSON.parse(JSON.stringify(project)), // Deep clone
    timestamp: Date.now()
  }
  
  // Обрезаем "будущее" если делали undo
  const newHistory = history.slice(0, historyIndex + 1)
  newHistory.push(newState)
  
  // Лимит 50 состояний
  if (newHistory.length > MAX_HISTORY) {
    newHistory.shift()
  }
  
  return {
    history: newHistory,
    historyIndex: newHistory.length - 1
  }
}
```

## Type Definitions

```typescript
// Block с новыми полями
interface Block {
  id: string
  type: string
  version: string
  data: any
  visible?: boolean              // NEW: Видимость блока
  savedAsTemplate?: boolean      // NEW: Сохранён как шаблон
}

// Project с новыми полями
interface Project {
  id: string
  projectName: string
  created: string
  modified: string
  pages: Page[]
  globalDesign?: GlobalDesign
  viewMode?: 'desktop' | 'mobile'     // NEW: Режим просмотра
  favoriteBlocks?: FavoriteBlock[]    // NEW: Избранные блоки
}

// Избранный блок (шаблон)
interface FavoriteBlock {
  id: string
  name: string
  type: string
  data: any
  thumbnail?: string
  createdAt: string
}

// Состояние в истории
interface HistoryState {
  project: Project
  timestamp: number
}
```

## UI Components Updated

1. **Header.tsx**
   - Undo/Redo buttons с индикацией доступности
   - Desktop/Mobile toggle
   - Favorites button с бейджем
   - Keyboard shortcuts listener

2. **Canvas.tsx**
   - Responsive width на основе viewMode
   - Фильтрация visible blocks

3. **PropertiesPanel.tsx**
   - "Дублировать блок" button
   - "Сохранить в избранное" button
   - Visibility checkbox с иконками

4. **FavoritesModal.tsx** (NEW)
   - Grid layout для шаблонов
   - Add/Delete actions
   - Empty state

## localStorage Structure

```json
{
  "nordic-builder-project": {
    "id": "uuid",
    "projectName": "My Project",
    "viewMode": "desktop",
    "favoriteBlocks": [
      {
        "id": "fav-uuid",
        "name": "Hero Template",
        "type": "hero-classic",
        "data": {...},
        "createdAt": "2024-01-10T12:00:00Z"
      }
    ],
    "pages": [
      {
        "id": "page-uuid",
        "blocks": [
          {
            "id": "block-uuid",
            "type": "hero-classic",
            "visible": true,
            "data": {...}
          }
        ]
      }
    ]
  }
}
```

## Performance Considerations

- **History в памяти:** Не сохраняется в localStorage для избежания раздувания
- **Deep clone:** Используется `JSON.parse(JSON.stringify())` для простоты (подходит для сериализуемых данных)
- **Throttling:** Рассмотреть debounce для updateBlock при частых изменениях (будущая оптимизация)
- **Лимит истории:** 50 состояний — компромисс между функциональностью и памятью

## Future Improvements

1. **Thumbnails для избранного:** Генерация preview-изображений блоков
2. **Export/Import favorites:** Обмен шаблонами между проектами
3. **Categories для favorites:** Группировка по типам блоков
4. **History persistence:** Опциональное сохранение истории в localStorage
5. **Optimistic updates:** UI реагирует до завершения save
6. **Conflict resolution:** Для multi-tab editing
7. **Cloud sync:** Синхронизация между устройствами

## Testing Checklist

- [x] Auto-save on block add/remove/update
- [x] Undo/Redo with keyboard shortcuts
- [x] Desktop/Mobile toggle changes canvas width
- [x] Duplicate creates independent copy
- [x] Favorites save/restore block data
- [x] Visibility toggle hides blocks in preview
- [x] Toast notifications for all actions
- [x] History limit enforced (50 states)
- [x] localStorage persistence across page reloads
- [ ] Multi-tab synchronization (future)
- [ ] Large project performance (>100 blocks)
