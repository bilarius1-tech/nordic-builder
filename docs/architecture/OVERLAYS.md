# Оверлеи (Overlays): архитектура

Оверлеи — это глобальный слой интерфейса поверх страниц сайта (cookie bar, floating buttons, popup, sticky CTA). Они **не являются блоками страницы**, но редактируются «как блоки» — через schema-driven форму.

Ключевые цели:
- единая модель данных в `project.settings.overlays`
- единый реестр типов (как у блоков)
- корректная работа в экспорте: статический HTML + runtime `site.js`
- дизайн «по‑взрослому»: **per-instance CSS variables**, чтобы несколько оверлеев одного типа не конфликтовали

---

## 1) Оверлей ≠ блок

- Блоки живут внутри страниц и управляются page-структурой.
- Оверлеи живут глобально и рендерятся отдельно (обычно в конце `body`).
- В экспортируемом сайте интерактивность оверлеев реализуется через `data-nb-*` атрибуты + runtime.


## 2) Модель данных

Оверлеи хранятся в настройках проекта:

```ts
type OverlayInstance = {
  id: string
  type: string
  enabled: boolean
  device?: 'all' | 'mobile' | 'desktop'
  zIndex?: number
  data: Record<string, any>
}

type ProjectSettings = {
  overlays?: OverlayInstance[]
}
```

Примечание:
- часть логики показа/триггеров сейчас является **типо‑специфичной** и лежит в `data` (например у popup).
- в будущем можно унифицировать триггеры в общий `trigger`, но экспорт/runtime не должен зависеть от React‑состояния.


## 3) Реестр типов (OverlayRegistry)

Оверлей описывается так же, как блок:

- `meta`: `type`, `title`, `category`
- `defaults`: значения по умолчанию
- `schema`: schema-driven настройки
- `Editor`: превью/редактор в админке (React)
- `exportHtml`: генерация HTML строки (без React)

Ссылка на код:
- `frontend/src/overlays/registry.ts`

Важно:
- `exportHtml` должен генерировать **самодостаточный** HTML фрагмент (строку).
- runtime на сайте должен находить оверлеи только через `data-nb-*` атрибуты.


## 4) Экспорт: HTML + runtime

### 4.1 HTML слой

При экспорте страниц в `body` добавляется общий контейнер оверлеев (или просто конкатенация фрагментов), внутри которого находятся корневые элементы каждого оверлея.

Контракт для runtime:
- у корня должен быть `data-nb-overlay-type="..."`
- у корня должен быть `data-nb-overlay-id="..."`
- конфиг оверлея прокидывается как `data-nb-overlay-config` (encoded JSON)

Это обеспечивает:
- discovery оверлеев на экспортируемом сайте (DOM-scan)
- возможность runtime инициализировать нужное поведение без React

Ссылки на код:
- генерация HTML: `frontend/src/overlays/export.ts`
- runtime экспортированного сайта: `scripts/export-runtime/site.js`


### 4.2 Runtime слой

Runtime делает:
- находит оверлеи в DOM
- декодирует `data-nb-overlay-config`
- инициализирует поведение по `data-nb-overlay-type`

Принципиально:
- никаких зависимостей от React
- только безопасный DOM-scan и обработчики событий


## 5) Popup link contract

Открытие конкретного попапа снаружи делается через link contract.

Текущий контракт:
- `LinkKind = 'popup'`
- `href = "#nb-popup:<overlayId>"`

Это позволяет:
- навесить на кнопку/ссылку открытие выбранного попапа
- переносить это поведение в экспорт (runtime понимает этот hash)


## 6) Дизайн “по‑взрослому”: per-instance CSS variables

### 6.1 Проблема

На сайте может существовать несколько оверлеев одного типа (например 2–10 попапов). Если стилизовать их глобально «по типу» (через общие CSS правила), разные инстансы начинают конфликтовать: один попап перекрашивает другой.

### 6.2 Решение

В экспорте каждый оверлей получает inline CSS variables на **root конкретного инстанса**:

- `style="--nb-ov-...: ...; --nb-ov-btn-bg: ...;"`

А внутренняя разметка/классы используют `var(--nb-ov-...)`.

Ключевое свойство: CSS vars живут в области видимости конкретного root → стили становятся **per-instance**.

### 6.3 Хелпер и набор переменных

Для генерации inline vars используется общий helper:
- `frontend/src/overlays/design.ts`

Он решает две важные задачи:
- безопасно собирает `style="..."` для переменных (`buildCssVarsStyle`)
- корректно делает rgba из `#RRGGBB + opacity` (`cssColorWithOpacity`)

Минимальный общий набор переменных, который используют текущие оверлеи:
- `--nb-ov-panel-bg`, `--nb-ov-panel-color`, `--nb-ov-panel-border`
- `--nb-ov-btn-bg`, `--nb-ov-btn-color`
- `--nb-ov-btn2-bg`, `--nb-ov-btn2-color`, `--nb-ov-btn2-border`
- `--nb-ov-accent-bg`, `--nb-ov-accent-color` (где требуется)

Правило: если добавляем новую дизайн-настройку, сначала решаем — это:
- общая переменная `--nb-ov-*` (предпочтительно)
- или специфичная для типа (допустимо, но лучше избегать)


## 7) Где править существующие оверлеи

- Cookie bar: `frontend/src/overlays/cookie-bar/definition.tsx`
- Floating social: `frontend/src/overlays/floating-social/definition.tsx`
- Popup modal: `frontend/src/overlays/popup-modal/definition.tsx`
- Sticky CTA: `frontend/src/overlays/sticky-cta/definition.tsx`

