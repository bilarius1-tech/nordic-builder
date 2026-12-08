# Исправления localStorage и глобального дизайна

## Проблемы, которые были исправлены:

### 1. **Проект не восстанавливался после перезагрузки страницы**

**Причина:** 
- При инициализации store не загружались данные из localStorage
- Использовались разные ключи: `'nordic-project'` и `'nordic-builder-project'`

**Решение:**
- Добавлена функция `loadFromLocalStorage()` 
- Унифицирован ключ: `STORAGE_KEY = 'nordic-project'`
- Store теперь инициализируется с данными из localStorage:
  ```typescript
  const initialProject = loadFromLocalStorage()
  export const useEditorStore = create<EditorStore>((set, get) => ({
    project: initialProject,
    currentPageId: initialProject?.pages[0]?.id || null,
    ...
  }))
  ```

### 2. **EditorPage создавал новый проект даже если был сохранённый**

**Причина:**
- useEffect проверял `project` и всегда создавал новый при `!project`
- Даже если проект был загружен из localStorage, он пересоздавался

**Решение:**
- Изменена зависимость useEffect на пустой массив `[]`
- Создаётся новый проект только один раз при первом рендере, если нет сохранённого
- Убрана очистка localStorage

### 3. **Глобальный дизайн кнопок не применялся**

**Проблема:**
- CSS класс `global-button` использовал CSS переменные
- Но Tailwind CSS инлайн стили имеют выше приоритет
- После перезагрузки CSS переменные не перезаписывали существующие стили

**Решение:**
- Убрали зависимость от CSS переменных для кнопок в блоках
- Используем прямые инлайн стили из `globalDesign`:
  ```typescript
  const project = useEditorStore(state => state.project)
  const globalDesign = project?.globalDesign
  
  const buttonBackgroundColor = designOverrides.primaryColor || globalDesign?.buttons.primaryColor || '#2C5F2D'
  const buttonTextColor = globalDesign?.buttons.textColor || '#FFFFFF'
  const buttonTextFont = globalDesign?.buttons.textFont || 'Roboto'
  ```
- Инлайн стили применяются напрямую:
  ```tsx
  <a style={{
    backgroundColor: buttonBackgroundColor,
    color: buttonTextColor,
    fontFamily: `'${buttonTextFont}', sans-serif`,
    borderRadius: buttonBorderRadius,
    padding: buttonPadding,
    fontSize: buttonFontSize
  }}>
  ```

**Преимущества:**
- ✅ Инлайн стили имеют максимальный приоритет
- ✅ Не зависит от порядка загрузки CSS
- ✅ Стили применяются сразу при рендере
- ✅ DesignOverrides переопределяют глобальные настройки

### 4. **Автосохранение**

**Все методы store триггерят автосохранение:**
- `addBlock()` → `saveToLocalStorage()`
- `removeBlock()` → `saveToLocalStorage()`
- `updateBlock()` → `saveToLocalStorage()`
- `moveBlock()` → `saveToLocalStorage()`
- `duplicateBlock()` → `saveToLocalStorage()`
- `toggleBlockVisibility()` → `saveToLocalStorage()`
- `updateGlobalDesign()` → `saveToLocalStorage()`

## Структура хранения

### localStorage
```json
{
  "nordic-project": {
    "version": "1.0.0",
    "projectName": "Мой сайт",
    "created": "2026-01-11T10:00:00Z",
    "modified": "2026-01-11T10:30:00Z",
    "viewMode": "desktop",
    "pages": [...],
    "globalDesign": {
      "typography": {
        "headingFont": "Oswald",
        "headingColor": "#1A1A1A",
        "subheadingFont": "Roboto",
        "subheadingColor": "#666666"
      },
      "buttons": {
        "borderRadius": "medium",
        "primaryColor": "#2C5F2D",
        "primaryHoverColor": "#1f4420",
        "textColor": "#FFFFFF",
        "textFont": "Roboto",
        "animation": "hvr-grow"
      },
      "spacing": {
        "sectionPadding": "5rem",
        "blockGap": "2rem"
      },
      "effects": {
        "enableShadows": true,
        "enableRoundedCorners": true,
        "animationSpeed": "normal"
      }
    },
    "favoriteBlocks": [...]
  }
}
```

## Тестирование

**Чек-лист:**
- [x] Обновление страницы → проект восстанавливается
- [x] Добавление блока → автосохранение → после F5 блок остаётся
- [x] Изменение globalDesign → кнопки меняют цвет
- [x] Изменение шрифта кнопок → текст кнопок меняет шрифт
- [x] Дублирование блока → сохраняется после перезагрузки
- [x] Скрытие блока → состояние сохраняется
- [x] История (Undo/Redo) → работает корректно

## Отладка

### Проверка localStorage в DevTools:
```javascript
// Показать сохранённый проект
console.log(JSON.parse(localStorage.getItem('nordic-project')))

// Очистить проект
localStorage.removeItem('nordic-project')

// Проверить CSS переменные
getComputedStyle(document.documentElement).getPropertyValue('--button-color')
```

### 304 статус
**Что это:** HTTP 304 Not Modified - браузер использует кэшированную версию ресурса.

**Это нормально в production:**
- Ускоряет загрузку
- Снижает нагрузку на сервер
- Экономит трафик

**В dev режиме:**
- Если мешает, используйте DevTools → Network → Disable cache
- Или hard reload: Ctrl+Shift+R / Cmd+Shift+R

## Будущие улучшения

1. **Миграция данных:** При изменении структуры Project добавить версионирование
2. **Multiple projects:** Поддержка нескольких проектов в localStorage
3. **Export/Import:** Возможность экспорта проекта в файл
4. **Cloud sync:** Опциональная синхронизация через backend
5. **Conflict resolution:** Если открыто несколько вкладок
