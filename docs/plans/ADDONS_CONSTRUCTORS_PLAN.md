# Конструкторы дополнений (Addons) — план v1

Дата: 25 января 2026
Статус: черновик плана (предлагаемая эволюция поверх текущих Overlays)

## 0) Зачем
Сейчас Overlays уже работают «по-взрослому» (schema-driven настройки, экспорт в статический HTML + runtime, per-instance CSS vars).
Следующий шаг — сделать из Overlays полноценные **конструкторы дополнений**, чтобы:
- добавлять новые типы «дополнений» быстрее (без хаоса в логике и экспорте)
- дать пользователю богатую настройку поведения (таргетинг/триггеры/частота)
- подружить дополнения с экспортом и link-contract (кнопки → открыть попап)
- подготовить основу под “каталог/маркетплейс” дополнений (в будущем)

Под «дополнением» здесь понимаем: функциональность, которая живёт глобально относительно страниц и добавляет UX/маркетинг/утилиты.
Первая очередь — Overlays (popup/sticky/cookie/social), но архитектура должна позволять расширяться.

## 1) Термины
- **Overlay**: глобальный UI слой поверх страниц (popup, sticky, cookie bar…).
- **Addon**: более общий термин. Может быть Overlay, но может быть и не-Overlay (например, интеграция/виджет/скрипт).
- **Instance**: конкретный настроенный экземпляр дополнения в проекте.
- **Definition**: описание типа дополнения/оверлея (schema, defaults, editor preview, export).

## 2) Текущая база (что уже есть и сохраняем)
См. docs/architecture/OVERLAYS.md.
Ключевое, что не ломаем:
- хранение в project.settings.overlays
- реестр типов overlays (frontend/src/overlays/registry.ts)
- экспорт: data-nb-overlay-* + data-nb-overlay-config (encoded JSON)
- runtime (scripts/export-runtime/site.js): DOM-scan и init по type
- per-instance CSS variables (frontend/src/overlays/design.ts)

## 3) Проблемы, которые хочется решить «серьёзной» версией
### 3.1 Поведение/таргетинг сейчас частично разъехалось по data
У popup, sticky и других типов появляется своя логика: autoOnce, scroll percent, exit intent, расписания и т.п.
Это усложняет UX и мешает масштабировать типы.

### 3.2 Хочется конструктор, а не просто “настройки”
Пользователю нужен путь:
- выбрать шаблон (layout)
- настроить контент (текст/картинки/кнопки)
- настроить дизайн (цвета, радиусы, тени)
- настроить поведение (когда/кому показывать)
- протестировать (превью / симуляция триггеров)

### 3.3 Дублирование логики между админкой и экспортом
Часть условий нужно уметь оценивать без React (в exported runtime), иначе экспорт развалится.

## 4) Предлагаемая модель данных v1 (совместима с текущей)
Оставляем overlays как основной storage, но добавляем общие поля.

```ts
type OverlayDevice = 'all' | 'mobile' | 'desktop'

type OverlayTrigger =
  | { type: 'manual' }                          // только по клику/ссылке
  | { type: 'immediate' }                       // сразу
  | { type: 'timeMs'; ms: number }              // через N мс
  | { type: 'scrollPercent'; percent: number }  // 0..100
  | { type: 'exitIntent'; priority?: number }   // desktop only

type OverlayFrequency =
  | { type: 'always' }
  | { type: 'oncePerVersion'; version: string } // localStorage key based
  | { type: 'oncePerDays'; days: number; version?: string }

type OverlayTargeting = {
  // базовое
  device?: OverlayDevice

  // страничный таргетинг
  pages?:
    | { mode: 'all' }
    | { mode: 'include'; slugs: string[] }
    | { mode: 'exclude'; slugs: string[] }

  // маркетинговые параметры (опционально)
  utm?: {
    source?: string[]
    medium?: string[]
    campaign?: string[]
  }
}

type OverlayInstanceV1 = {
  id: string
  type: string
  enabled: boolean
  zIndex?: number

  // новые общие поля
  trigger?: OverlayTrigger
  frequency?: OverlayFrequency
  targeting?: OverlayTargeting

  // типо-специфичные настройки (контент+дизайн)
  data: Record<string, any>
}
```

Совместимость:
- если trigger/frequency/targeting отсутствуют, runtime должен вести себя как сейчас (fallback)
- существующие data-поля остаются, но постепенно переносим общие штуки в trigger/frequency/targeting

## 5) Definition v1 (OverlayDefinition → AddonDefinition)
Вариант A (минимальный): остаёмся в overlays, но расширяем OverlayDefinition.
Вариант B (стратегический): вводим AddonRegistry, а overlays становятся категорией.

Для v1 можно взять вариант A и подготовить путь к B.

Добавления в definition (предлагаемо):
- icon / badge
- template presets (набор стартовых конфигов)
- runtimeRequirements (что нужно экспортному runtime)

Пример:
```ts
export type OverlayDefinition = {
  type: string
  title: string
  category: 'consent' | 'social' | 'promo' | 'utility'
  availability: 'free' | 'paid'

  defaults: Record<string, any>
  presets?: Array<{ id: string; title: string; data: any }>

  schema: any
  Editor: ComponentType<{ data: any }>

  exportHtml: (data: any, ctx: { id: string; instance?: any }) => string
}
```

## 6) Runtime v1: единый “движок условий”
В exported runtime добавляем общий слой:
- shouldShowOnDevice
- shouldShowOnPage (по location.pathname)
- shouldShowOnUtm (по location.search)
- frequency gates (localStorage)
- trigger scheduler (time/scroll/exitIntent)

А типы overlays остаются отвечать за:
- структуру (HTML)
- закрытие/клики
- свою особую логику (если осталась)

Важно: условия должны жить в runtime, иначе экспорт будет зависеть от React.

## 7) UX в админке: «конструктор дополнения»
В SiteSettings → вкладка Overlays превращается в полноценный “конструктор”:
- список дополнений (типы) + кнопка «Добавить»
- у каждого instance: 
  - включен/выключен
  - дублировать
  - порядок/слои (z-index)
  - быстрые пресеты
- справа/ниже: вкладки
  - Контент
  - Дизайн
  - Поведение (trigger + frequency)
  - Таргетинг (pages/device/utm)
  - Превью/тест (симуляция условий)

## 8) MVP для “серьёзных” дополнений (предложение)
### Этап 1: стабилизация платформы
- ввести общие поля trigger/frequency/targeting
- добавить runtime rule-engine (без UI-усложнений)
- миграция: существующие оверлеи продолжают работать

### Этап 2: один “флагманский” конструктор
Выбрать 1 тип (скорее всего popup-modal) и сделать:
- пресеты (2–4 шаблона)
- визуальные настройки дизайна + аккуратные дефолты
- trigger: time/scroll/exitIntent
- frequency: oncePerVersion
- таргетинг по страницам

### Этап 3: расширение линейки
- Sticky CTA: конструктор “липкая кнопка/полоса”
- Cookie bar: более гибкие тексты, версии согласий, ссылки на политику
- Floating socials: позиции/порог скролла/набор кнопок

## 9) Вопросы, которые нужно решить перед «переделкой»
1) Что считаем “дополнением” кроме overlays? (чат-виджет, квизы, формы, интеграции?)
2) Нужны ли платные дополнения/маркетплейс уже в v1, или позже?
3) Какие 3 типа — самые приоритетные?
4) Какие триггеры обязательны (time/scroll/exitIntent/firstVisit/utm)?

---

Если договоримся по приоритетам, следующий шаг — сделать отдельный “rule-engine” для exported runtime и добавить UI-вкладку «Поведение/Таргетинг» в админке.
