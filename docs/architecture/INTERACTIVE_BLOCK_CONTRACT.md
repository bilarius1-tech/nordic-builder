# Контракт интерактивных блоков (export runtime)

Цель: поддерживать «сложные» блоки (калькуляторы, витрины, табы/аккордеоны, меню, оверлеи) так, чтобы **экспортированный сайт оставался статическим** (без React), а интерактивность работала через **предсказуемый DOM‑контракт `data-nb-*` + runtime `site.js`**.

См. runtime: [scripts/export-runtime/site.js](../../scripts/export-runtime/site.js)

---

## 1) Принципы

- Экспортированный сайт не зависит от React.
- Блок в экспорте отдаёт **HTML + data‑атрибуты** (контракт).
- Runtime (`site.js`) делает **DOM‑scan** и навешивает обработчики.
- Контракт должен работать в `file://` и при размещении в подпапке.
- Контракт должен быть стабильным: не завязываемся на классы/структуру/текст.

Техническая проверка runtime: `npm run runtime:check`.

---

## 2) Когда блок “статический”, а когда “runtime”

### Статический (предпочтительно)

Выбираем статический подход, если:

- можно отрендерить всё как обычный HTML (текст, списки, карточки, кнопки, таблицы),
- интерактива нет или она не критична.

### Runtime (когда нужна интерактивность)

Выбираем runtime, если:

- есть состояния на клиенте (переключатели/табы/аккордеоны),
- есть расчёты (калькуляторы),
- есть “псевдо‑приложение” на странице (простая витрина с фильтрами/сортировкой без сервера).

Важно: “настоящий магазин” (оплата, склад, личный кабинет) обычно требует сервер/платёжную систему — это не решается одним runtime. В таких случаях блоки дают UI и ссылки/встраивания, а бизнес‑логика живёт вне экспортируемого статика.

---

## 3) Контракт discovery: как runtime находит блок

### 3.1 Root‑маркер

У корневого DOM‑элемента (или ближайшей обёртки) должен быть атрибут‑маркер:

- `data-nb-<feature>`

Примеры из текущего runtime:

- `data-nb-pricing-calc`
- `data-nb-stairs-calc`
- `data-nb-overlay-type="..."`

Рекомендации:

- `<feature>` — короткий, “плоский”, без версий в имени.
- Для нескольких экземпляров на странице контракт должен работать независимо.

### 3.2 Избежать повторной инициализации

Runtime должен помечать root флагом, чтобы не вешать обработчики повторно:

- `root.__nb<Feature>Bound = true`

Это уже используется в `site.js` (например `__nbPricingCalcBound`).

---

## 4) Передача конфигурации

Есть 2 основных варианта.

### 4.1 Через `data-nb-<feature>-config` (рекомендуется)

На root кладём сериализованную конфигурацию:

- `data-nb-<feature>-config="${encodeURIComponent(JSON.stringify(cfg))}"`

Паттерн уже используется у оверлеев (`data-nb-overlay-config`).

Плюсы:

- runtime не зависит от React,
- конфиг “едет” вместе с HTML,
- легко поддерживать несколько инстансов.

Минусы:

- нельзя раздувать конфиг до мегабайт (держим компактно).

### 4.2 Через “атомарные” data‑атрибуты

Подходит, когда данных мало и их удобно читать без JSON.

Пример: `data-period`, `data-currency`, `data-price-monthly`, и т.д.

---

## 5) Контракт элементов внутри блока

Правило: runtime должен находить элементы **селектором по `data-nb-*`**, а не по классам.

### 5.1 Идентификаторы и повторяющиеся строки

Для повторяющихся элементов используем идентификатор:

- `data-nb-<feature>-item="<id>"`

А дочерние элементы для этого id:

- `data-nb-<feature>-qty="<id>"`
- `data-nb-<feature>-subtotal="<id>"`

Пример из текущего калькулятора:

- `data-nb-calc-item="id"`
- `data-nb-calc-qty="id"`
- `data-nb-calc-subtotal="id"`

### 5.2 Вывод результата

Для итогов допускаем несколько “точек вывода”:

- `data-nb-<feature>-total`

Runtime обновляет все найденные.

### 5.3 Управляющие элементы

Кнопки/переключатели маркируем так, чтобы runtime мог:

- однозначно найти кнопку,
- понять, какую “команду” она делает (id/тип).

Примеры:

- `data-nb-calc-inc="id"`, `data-nb-calc-dec="id"`
- `data-nb-calc-period-btn="monthly"`

---

## 6) Мини‑пример: pricing calc (как в runtime сейчас)

Разметка (схема, не 1:1 по стилям):

```html
<section
  data-nb-pricing-calc
  data-period="oneTime"
  data-currency="₽"
>
  <div>
    <button data-nb-calc-period-btn="oneTime" aria-pressed="true">Разово</button>
    <button data-nb-calc-period-btn="monthly" aria-pressed="false">В месяц</button>
  </div>

  <div data-nb-calc-item="design" data-price-oneTime="9900" data-price-monthly="1900">
    <label>
      <input type="checkbox" data-nb-calc-check="design" checked /> Дизайн
    </label>

    <button data-nb-calc-dec="design">-</button>
    <input type="number" data-nb-calc-qty="design" value="1" min="0" />
    <button data-nb-calc-inc="design">+</button>

    <div>Подытог: <span data-nb-calc-subtotal="design">9 900 ₽</span></div>
  </div>

  <div>
    Итого: <strong data-nb-calc-total>9 900 ₽</strong>
  </div>
</section>
```

Что важно:

- discovery идёт по `data-nb-pricing-calc`;
- расчёт читает цены из `data-price-<period>` или `data-price`;
- обновление UI идёт через `data-nb-calc-*` узлы.

---

## 7) Checklist для нового интерактива

- [ ] В блоке есть root‑маркер `data-nb-<feature>`.
- [ ] Все элементы, которые трогает runtime, адресуются через `data-nb-*`.
- [ ] Есть защита от double‑bind (`__nb<Feature>Bound`).
- [ ] Экспорт не зависит от React/стора редактора.
- [ ] Есть деградация без JS (по возможности): контент остаётся читаемым.
- [ ] Пройдены проверки:
  - `npm run runtime:check`
  - `npm run build:check`

---

## 8) Где добавлять/править runtime

- Единственный источник runtime экспортируемого сайта: [scripts/export-runtime/site.js](../../scripts/export-runtime/site.js)
- Он подключается в ZIP/экспорт через: [frontend/src/runtime/siteRuntime.ts](../../frontend/src/runtime/siteRuntime.ts)

Правило: новые интерактивы добавляем как новую `init<Feature>()` функцию + вызов внутри общего `onReady(...)` пайплайна.
