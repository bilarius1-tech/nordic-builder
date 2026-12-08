# HTML → Block: единое ТЗ для Reverse Engineering UI

Цель: прислать HTML так, чтобы блок в Nordic Builder собирался с **минимумом переделок**.

---

## 1) Что присылать (минимальный пакет)

1. `blockId`, `blockName`, `category`.
2. HTML одного блока (только секция блока, без всей страницы).
3. Короткая карта редактируемых полей (что именно должно редактироваться).
4. Порядок адаптива (что на mobile идет первым).
5. Медиа-источники (локальные ассеты/плейсхолдеры).

---

## 2) Обязательные ограничения (чтобы не ломать контракт)

- Без внешних CDN (иконки/шрифты/JS/CSS библиотеки).
- Без новых npm-зависимостей.
- Без внешних картинок «по умолчанию» (лучше локальные пути или явный placeholder).
- Без JS-интерактива в самом блоке, если это не оговорено отдельно.
- Не зажимать контент `max-w-*` поверх `layout.contentWidth`.
- CTA — только как 1–2 кнопки (primary/secondary).

---

## 2.1) Визуальные guardrails (чтобы блок был реально применим)

- По умолчанию стиль блока должен быть **нейтральным** и совместимым с разными проектами.
- Не делать «жёсткий арт-дирекшн» без явного запроса (кибер-неон, сильные свечения, агрессивные градиенты, шумовые фоны).
- Не хардкодить брендовые цвета в основных текстах/кнопках/карточках, если можно взять роль или токен.
- Любая «вау-стилистика» только как опциональный режим (через отдельные поля), а дефолт — спокойный.

Рекомендуемый baseline по умолчанию:
- Радиусы: использовать системные переменные (`--button-radius`, `--surface-radius`, `--media-radius`), а не случайные значения.
- Кнопки: только `global-button` / `global-button--secondary`.
- Контраст: текст и CTA должны быть читаемы без glow-эффектов.
- Тени: мягкие и умеренные, без «неонового ореола».

---

## 3) Как размечать тексты (чтобы сразу стало EditableText)

Вставляй комментарии перед узлом:

```html
<!-- nb:editable key=title type=text required=1 -->
<h2>Заголовок блока</h2>

<!-- nb:editable key=subtitle type=textarea -->
<p>Подзаголовок или лид-абзац.</p>

<!-- nb:editable key=cta.primaryText type=text -->
<a href="#">Оставить заявку</a>
```

Рекомендация по `type`:
- `text` — короткие строки (заголовки/лейблы/кнопки)
- `textarea` — абзацы и многострочный текст

---

## 4) Как размечать repeat-группы (карточки, пункты, шаги)

```html
<!-- nb:repeat key=items min=2 max=8 -->
<article>
  <!-- nb:editable key=items[].title type=text -->
  <h3>Заголовок карточки</h3>

  <!-- nb:editable key=items[].text type=textarea -->
  <p>Описание карточки</p>
</article>
<!-- nb:/repeat key=items -->
```

Используй `items[]`, `steps[]`, `features[]` — любую понятную коллекцию.

---

## 5) Как обозначать иконки (самое важное)

### 5.1 Иконка в элементе (простая)

```html
<!-- nb:media type=icon key=items[].icon role=decorative icon=star size=16 -->
<span class="icon"></span>
```

Важно про иконки:
- Не используем внешние font-иконки (FontAwesome/CDN) в HTML.
- В ТЗ указываем `icon` как **id из нашего набора** (компонент `NbIcon`, основан на `lucide-react`).
- Если прислали legacy `fa-*` — это переживём (есть маппинг), но для новых задач используем lucide id.

### 5.2 Служебные иконки контактов (адрес/телефон/почта/часы)

```html
<!-- nb:media type=icon key=addressIcon role=decorative icon=map-pin size=16 -->
<span class="icon">...</span>

<!-- nb:media type=icon key=phoneIcon role=decorative icon=phone size=16 -->
<span class="icon">...</span>

<!-- nb:media type=icon key=emailIcon role=decorative icon=mail size=16 -->
<span class="icon">...</span>

<!-- nb:media type=icon key=workHoursIcon role=decorative icon=history size=16 -->
<span class="icon">...</span>
```

### 5.3 Что указывать для иконки в ТЗ-таблице

Для каждого `key`:
- `default.icon` (например `phone`, `mail`, `map-pin`, `history`)
- `default.color` (можно пусто, если от роли/токена)
- `default.size` (число в px, обычно 16/20/24)

Пример:

```text
icon key: phoneIcon
default: { icon: phone, color: "", size: 16 }
```

Подсказка: если не уверен в точном `icon` id — укажи семантику (`phone/email/address/time`), я подберу ближайшее соответствие из `NbIcon`.

---

## 6) Как обозначать картинки

### 6.1 Обычное изображение

```html
<!-- nb:media type=image key=heroImage altKey=heroImageAlt fit=cover ratio=16/9 -->
<img src="/fotos/covers/cover-01.png" alt="Команда в офисе" />
```

### 6.2 Повторяющиеся изображения

```html
<!-- nb:media type=image key=items[].image altKey=items[].imageAlt fit=cover ratio=1/1 -->
<img src="/fotos/covers/cover-02.png" alt="Название продукта" />
```

### 6.3 Если финального фото/картинки пока нет

Есть 2 нормальных режима — выбери один и явно укажи в ТЗ:

1) **Плейсхолдер (рекомендовано по умолчанию)** — чтобы верстка/экспорт были предсказуемыми, а место под медиа сохранялось:

```html
<!-- nb:media type=image key=heroImage altKey=heroImageAlt fit=cover ratio=16/9 optional=1 -->
<img src="/fotos/covers/cover-01.png" alt="" />
```

2) **Опционально и скрывать, если пусто** — если в дизайне допустимо, что блока с медиа может не быть:

```text
Media policy: hideIfEmpty
```

В обоих случаях `key/altKey/fit/ratio` всё равно нужны — иначе при появлении реального фото придётся менять схему.

Поля, которые важно передавать:
- `key` — куда сохраняется путь
- `altKey` — отдельный alt
- `fit` — `cover` или `contain`
- `ratio` — `1/1`, `4/3`, `16/9`, `3/4`

---

## 7) Как обозначать шрифты и типографику

Главное правило: **не привязываться к конкретному внешнему шрифту в HTML**.

Передавай роль текста, а не название шрифта:

```html
<!-- nb:typo role=h1 -->
<h2>Заголовок</h2>

<!-- nb:typo role=h2 -->
<p>Подзаголовок</p>

<!-- nb:typo role=body -->
<p>Основной текст</p>

<!-- nb:typo role=caption -->
<span>Подпись</span>

<!-- nb:typo role=buttonPrimary -->
<a>Кнопка</a>
```

Если нужен «особый» шрифт, укажи это отдельно в ТЗ, но как пожелание:

```text
font hint for heading: condensed / editorial / serif-like
```

Итоговую привязку я делаю через роли дизайн-системы, чтобы global design влиял на блок корректно.

---

## 7.1) Токены и дизайн-система (обязательно для переносимости)

В ТЗ лучше сразу писать: «использовать токены/роли, без хардкода».
Минимальный набор, который ожидается в блоках:

- Цвета: `var(--color-text)`, `var(--color-text-muted)`, `var(--color-background)`, `var(--color-surface)`, `var(--color-border)`, `var(--color-primary)`, `var(--color-secondary)`, `var(--color-accent)`.
- Типографика: через роли (`heading`, `subheading`, `body`, `caption`, `buttonPrimary`, `buttonSecondary`).
- Радиусы/масштаб: через системные переменные (`--button-radius`, `--surface-radius`, `--media-radius`, `--card-scale`).

Короткая формулировка для ТЗ:

```text
Style contract: token-first, role-driven typography, no hardcoded neon/brand palette by default.
```

---

## 7.2) Плашки / поверхности / карточки (чтобы не было хардкода)

Если в блоке есть «плашка», «карточка», «панель», «контейнер с бордером» — это почти всегда **surface**.

Правило:
- фон/бордер/радиус/тень должны наследоваться из Global Design (CSS vars), без жёстких `#hex` и случайных `px` по умолчанию.

Как описывать в HTML:

```html
<!-- nb:surface key=cardSurface preset=card -->
<div class="nb-card">
  <!-- nb:editable key=title type=text -->
  <h3>Заголовок</h3>
  <p>Текст</p>
</div>
```

Что это означает при конвертации:
- в `schema.ts` добавляется preset для surface (на базе `makeCardSurfaceSchema`), чтобы в сайдбаре можно было включить `custom` и переопределить бордер/фон/тень;
- в `Editor.tsx` поверхность собирается через `.nb-card/.nb-surface` + (если `custom`) `computeCardSurfaceStyle(...)`.

Минимальные ожидаемые токены для surfaces:
- `border: var(--color-border)`
- `background: var(--color-surface)`
- `radius: var(--surface-radius)`

## 7.3) Интерактив и анимации: только production-safe

Если хочешь интерактив, указывай **уровень сложности** сразу:

```text
Motion profile: none | safe | enhanced
```

Где:
- `none` — статичный блок (дефолт для строгих лендингов).
- `safe` — лёгкие hover/scroll-эффекты, которые не ломают экспорт.
- `enhanced` — только если отдельно согласовано и есть runtime-контракт.

### Что обычно можно (safe)

- Hover: `opacity`, `transform` (до `translateY(-4px)`/`scale(1.02)`), `border-color`, `background-color`.
- Scroll reveal: мягкое `fade-up`/`fade-in` (дистанция 12–24px, длительность 200–500ms).
- Stagger у повторителей: 40–120ms между элементами.
- Автопрокрутка/слайдер — только через существующий runtime-контракт (`data-nb-*`), без произвольного JS в блоке.

### Что лучше НЕ делать по умолчанию

- Постоянные бесконечные анимации на крупных слоях.
- Тяжёлые blur/glow, многослойные свечения у кнопок/текста.
- Параллакс на скролле с сильным смещением.
- Canvas/WebGL/внешние анимационные библиотеки.
- Анимации, требующие сложной ручной настройки для каждого проекта.

### Обязательная доступность для motion

Добавляй правило «reduce motion»: при `prefers-reduced-motion: reduce` отключать или упрощать анимации.

---

## 7.4) Текстовые маски и декоративные эффекты текста

Разрешено (и применимо):
- Градиентный текст как опция для 1 акцентного фрагмента заголовка.
- Лёгкий letter-spacing/uppercase для captions.

Не рекомендовано по умолчанию:
- Сложные текстовые маски через видео/clip-path/filter-цепочки.
- «Бегущий» шейдер/сканирующие полосы поверх большого текста.
- Эффекты, где без анимации текст выглядит плохо.

Правило: любой эффект текста должен иметь читаемый fallback (обычный цвет роли `heading`/`body`).

---

## 8) Кнопки и ссылки

```html
<!-- nb:editable key=cta.primaryText type=text -->
<!-- nb:link key=cta.primaryLink -->
<a href="#">Оставить заявку</a>

<!-- nb:editable key=cta.secondaryText type=text -->
<!-- nb:link key=cta.secondaryLink -->
<a href="#">Подробнее</a>
```

Ограничение: максимум 2 CTA (primary/secondary), без «третьих» кнопок без отдельной задачи.

---

## 9) Mobile-правило (обязательно в ТЗ)

Добавь одной строкой:

```text
Mobile order: title -> text -> cta -> media
```

Или для карточек:

```text
Mobile: 1 column, cards stacked, gap 16px
```

---

## 10) Готовый шаблон ТЗ (копипаст)

```text
Ты — coding agent в репозитории Nordic Builder.

Задача: конвертировать приложенный HTML в блок конструктора.

Метаданные:
- blockId: <block-id>
- blockName: <Название>
- category: <hero|cards|contacts|...>

Контент-карта:
- editable поля: <список>
- repeat группы: <items[] / steps[] ...>
- media:
  - image keys: <...>
  - icon keys: <...>
- links: <...>

Адаптив:
- Mobile order: <...>
- Desktop layout: <...>

Motion & style:
- Motion profile: <none|safe|enhanced>
- Hover effects: <list or none>
- Scroll effects: <list or none>
- Style contract: token-first, no hardcoded heavy glow/gradients by default

Ограничения:
1) Без новых npm-зависимостей.
2) Без внешних CDN/шрифтов/картинок по умолчанию.
3) Все тексты — через EditableText + miniToolbar.
4) CTA через global-button / global-button--secondary.
5) Учитывать props.layout, не зажимать max-w-* поверх layout.contentWidth.
6) Анимации только production-safe; при `prefers-reduced-motion` — упрощать/отключать.
7) Не использовать «жёсткий неон»/агрессивные свечения без прямого запроса.

Definition of Done:
- npm run validate-blocks -- --only <blockId> --strict
- npm run build:check
- npm run smoke:previews -- --ids <blockId>
```

---

## 11) Анти-паттерны (что НЕ присылать)

- «Плоский» HTML без разметки `nb:*` (editable/repeat/media/link/typo).
- SVG/иконки с внешними URL.
- Полная страница с хедером/футером вместо одного блока.
- Pixel-perfect абсолюты везде, где можно сделать flex/grid.
- 10+ уникальных текстовых стилей без ролей (это ломает глобальный дизайн).
- «Dribbble-демо» эффекты без fallback (неон, постоянные glow, тяжёлые маски текста).
- Сложный JS-motion, который не переживёт экспорт/preview без отдельного runtime-контракта.

---

## 12) Быстрый ответ на вопрос «достаточно ли этого?»

Да. Этого документа достаточно, чтобы делать конвертацию HTML → Block быстро и предсказуемо.
Если хочешь ещё быстрее, просто всегда добавляй комментарии формата:
-- `nb:*` (строгий мини‑DSL, см. ниже)

Этого уже хватает для почти автоматической сборки блока под контракт Nordic Builder.

---

## 12.1) Рекомендуемый workflow команды (фиксируем)

Рабочий режим по умолчанию:

1. Агент готовит референсный HTML одного блока + комментарии `editable/repeat/media/link/typo`.
  - Для новых задач используем строгий формат `nb:*`.
2. Ты даёшь быстрый визуальный фидбек по композиции и контенту.
3. Coding agent конвертирует HTML в блок Nordic Builder по контракту.
4. Прогоняются проверки и деплой.
5. Делается точечная полировка (если нужна) без расползания скоупа.

Минимальный вход на каждую новую задачу:

1. `blockId`
2. `category`
3. HTML блока
4. `Mobile order`
5. media-источники (локальные)

Короткий handoff-шаблон:

```text
Pipeline mode: html-first
blockId: <...>
category: <...>
mobile order: <...>
media sources: <...>
```

---

## 13) Preset: Cyber Hero (production-safe)

Если присылаешь cyber/ref-style HTML (как `hero-cyber-01`), лучше сразу давать агенту этот пресет.

### 13.1 Copy-paste вводные для агента

```text
Visual preset: cyber-minimal (production-safe)
Motion profile: safe

Сохранить стиль:
- тёмный фон + лёгкий акцент (cyan/violet)
- техно-композиция (метрики, статус, карточки)
- асимметрия desktop, стек mobile

Обязательные ограничения:
1) Без постоянных тяжёлых glow/blur слоёв на весь экран.
2) Без бесконечных анимаций крупных декоративных элементов.
3) Без сложных текстовых масок; только простой gradient-текст как опция для 1 акцентного слова.
4) Кнопки только global-button / global-button--secondary.
5) Цвета и типографика через токены и роли, без жёсткого хардкода под один бренд.
6) Любая анимация должна отключаться/упрощаться через prefers-reduced-motion.
7) Экспорт должен быть предсказуемым: без внешних библиотек и без JS, который не поддержан runtime-контрактом.

Разрешённые эффекты (safe):
- hover: translateY(-2..-4px), opacity, border-color
- reveal on scroll: fade/slide 12–24px, 200–500ms
- stagger для списков: 40–120ms

Запрещено по умолчанию:
- scanline/fullscreen noise animation
- неоновые ореолы на CTA
- сложный parallax и canvas/webgl
```

### 13.2 Практичный набор полей для cyber-hero

Используй минимум полей, чтобы блок оставался удобным:

- `statusText`, `statusTime`
- `title`, `subtitle`
- `metrics[]` (`value`, `label`) — 3–4 элемента
- `primaryText`, `primaryLink`, `secondaryText`, `secondaryLink`
- `tech[]` (`icon`) — 4–6 элементов
- `clients[]` (`name`) — 4–8 элементов
- опционально: `accentMode` (`subtle`/`vivid`), `showDecor` (boolean)

Избегай добавления декоративных «технических» полей, которые пользователь не будет настраивать.

### 13.3 Базовые значения по умолчанию (рекомендуемые)

- Радиусы:
  - кнопки: `var(--button-radius)`
  - карточки: `var(--surface-radius)`
  - медиа: `var(--media-radius)`
- Контраст:
  - основной текст: `var(--color-text)`
  - вторичный: `var(--color-text-muted)`
- Акцент:
  - использовать `var(--color-primary)` / `var(--color-accent)`
  - без жёсткой привязки к `#00c8ff`/`#a855f7` в обязательных стилях

### 13.4 Короткий anti-overdesign чеклист

Перед сдачей блока агент проверяет:

- Можно ли читать блок, если убрать анимацию? (должно быть «да»)
- Можно ли сменить global design и сохранить аккуратный вид? (должно быть «да»)
- Не выглядит ли CTA как «эффект ради эффекта»? (должно быть «нет»)
- Не требует ли блок ручной доводки в каждом проекте? (должно быть «нет»)

### 13.5 Замена `decor-orb` на большую PNG (конкретно для твоего кейса)

Если в референсе есть декоративный круг/орб, в этом проекте для данного кейса используем **большую PNG** вместо CSS-круга.

Источник файла:
- `public/sool.png`

Путь в блоке:
- `/sool.png`

Как размечать в HTML для агента:

```html
<!-- nb:media type=image key=visualImage altKey=visualImageAlt fit=contain ratio=free -->
<img src="/sool.png" alt="Декоративная иллюстрация" class="visual-image" />
```

Правила:
- `visualImage` — отдельное поле в schema/data (чтобы можно было заменить картинку).
- По умолчанию ставить `"/sool.png"`.
- На mobile не обрезать агрессивно: приоритет `contain`, центрирование.

---

## 14) UI-части (формы/таблицы/уведомления/подсказки) — как давать HTML верстальщику

Если в блоке есть не только «текст+кнопка+картинка», а полноценный UI (формы, таблицы, уведомления, подсказки), то это нужно **явно** размечать.

Почему это важно:
- Эти элементы чаще всего ломаются при смене Global Design (контраст, бордеры, фон, шрифты).
- Их сложнее конвертировать «на глаз» без комментариев, и легко получить хардкод.

### 14.1 Канонические роли типографики (актуально для дизайн-системы)

Если можешь — используй новые роли: `h0`, `h1`, `h2`, `h3`, `body`, `caption`.

Пример:

```html
<!-- nb:typo role=h0 -->
<h1>Hero заголовок</h1>

<!-- nb:typo role=h2 -->
<p>Лид/подзаголовок</p>

<!-- nb:typo role=body -->
<p>Основной текст</p>
```

Если в исходнике уже есть `heading/subheading` — можно оставить, но тогда:
- `heading` ≈ `h1`
- `subheading` ≈ `h2`

### 14.2 Сигнальные цвета (токены «будут потом», но разметка нужна уже сейчас)

Если есть статусы/валидация/состояния — размечай их как intent, а не как конкретный hex.

Рекомендуемые будущие токены (семантика):
- `--color-success`
- `--color-warning`
- `--color-danger`
- `--color-info`

Пока токенов нет, в коде используем safe-fallback:

```css
/* пример принципа: сначала семантический токен, потом fallback */
color: var(--color-success, var(--color-accent));
```

### 14.3 Формы: что важно указать в HTML

1) Какие поля есть и какие из них обязательные.
2) Какие тексты редактируются (label, placeholder, helperText).
3) Состояния: `default`, `focus`, `error`, `success`, `disabled`.

Пример разметки (как комментарии для конвертации):

```html
<!-- nb:form.field key=email type=email required=1 -->
<!-- nb:editable key=emailLabel type=text -->
<label>Email</label>

<!-- nb:editable key=emailPlaceholder type=text -->
<input type="email" placeholder="you@company.com" />

<!-- nb:hint key=emailHelp intent=info token=--color-info -->
<div class="help">Мы не шлём спам</div>
```

Если нужен чекбокс/радио:

```html
<!-- nb:form.field key=terms type=checkbox required=1 -->
<!-- nb:editable key=termsText type=textarea -->
<label><input type="checkbox" /> Я согласен с условиями</label>
```

### 14.4 Таблицы: как обозначать (если это часть блока)

Таблица должна быть переносимой: бордеры и фон — из токенов.

```html
<!-- nb:table key=pricing -->
<table>
  <thead>
    <tr>
      <!-- nb:editable key=pricingHead1 type=text -->
      <th>Тариф</th>
      <!-- nb:editable key=pricingHead2 type=text -->
      <th>Цена</th>
    </tr>
  </thead>

  <!-- nb:repeat key=pricingRows min=2 max=10 -->
  <tbody>
    <tr>
      <!-- nb:editable key=pricingRows[].name type=text -->
      <td>Starter</td>
      <!-- nb:editable key=pricingRows[].price type=text -->
      <td>0 ₽</td>
    </tr>
  </tbody>
  <!-- nb:/repeat key=pricingRows -->
</table>
```

### 14.5 Уведомления и подсказки

Если есть alert/toast/notice — размечай intent:

```html
<!-- nb:alert key=formNotice intent=success token=--color-success -->
<div class="alert">Заявка отправлена</div>

<!-- nb:alert key=formError intent=danger token=--color-danger -->
<div class="alert">Проверьте email</div>

<!-- nb:tooltip key=emailTip intent=info token=--color-info -->
<div class="tooltip">Мы пришлём чек-лист</div>
```

---

## 15) «Подсказки по коду»: как комментировать, чтобы не потерять токены

Если верстальщик готов оставить подсказки прямо в HTML — это ускоряет конвертацию.

Шаблон короткой подсказки:

```html
<!-- NB: token-first. border -> var(--color-border), text -> var(--color-text), radius -> var(--surface-radius) -->
```

Шаблон подсказки для состояния:

```html
<!-- NB: intent=success. token: --color-success (fallback to --color-accent until token exists) -->
```

Если подсказки ставятся уже в TSX при переносе — формат такой:

```tsx
// NB: token-first. Avoid hex/px. Keep styles on CSS vars so Global Design applies.
```

---

## 16) Строгий mini‑DSL для HTML‑комментариев (чтобы это можно было парсить)

Это рекомендуемый формат разметки. Он специально сделан так, чтобы:
- верстальщик мог быстро помечать HTML;
- агент мог почти автоматически собрать `schema.ts`/`data.ts`/`Editor.tsx` без гаданий;
- в будущем можно было написать парсер комментариев (без NLP).

### 16.1 Общие правила

1) Все “машинные” комментарии начинаются с `nb:`.
2) Формат: `<!-- nb:<kind> key=value key=value ... -->`
3) Пары `key=value` разделяются пробелами.
4) Значения **без пробелов**. Если очень нужно — используйте кавычки (лучше избегать).
5) Булевы флаги — как `required=1`, `disabled=1`.
6) Пути ключей:
   - вложенность через точку: `cta.primaryText`
   - массивы через `[]`: `items[].title`

### 16.2 Справочник kinds

**Контент и структура**

```html
<!-- nb:editable key=title type=text required=1 -->
<!-- nb:repeat key=items min=2 max=8 -->
<!-- nb:/repeat key=items -->
```

**Медиа**

```html
<!-- nb:media type=image key=heroImage altKey=heroImageAlt fit=cover ratio=16/9 -->
<!-- nb:media type=icon key=items[].icon role=decorative icon=star size=16 -->
```

**Поверхности (плашки/карточки)**

```html
<!-- nb:surface key=cardSurface preset=card -->
```

**Ссылки и типографика**

```html
<!-- nb:link key=cta.primaryLink -->
<!-- nb:typo role=h2 -->
```

**Формы / UI**

```html
<!-- nb:form.field key=email type=email required=1 -->
<!-- nb:hint key=emailHelp intent=info token=--color-info -->
<!-- nb:alert key=formError intent=danger token=--color-danger -->
<!-- nb:tooltip key=emailTip intent=info token=--color-info -->
<!-- nb:table key=pricing -->
```

### 16.3 Рекомендованные значения type/intent

`nb:editable type=`:
- `text` — короткая строка (заголовок/лейбл/кнопка)
- `textarea` — абзац

`intent=`:
- `info | success | warning | danger`

`nb:media type=icon` (рекомендация):
- `icon=` — id иконки из `NbIcon` (lucide). Частые: `phone`, `mail`, `map-pin`, `history`, `check`, `info`, `arrow-right`.
- `size=` — размер в px (обычно 16/20/24).

`role=` (типографика):
- `h0 | h1 | h2 | h3 | body | caption | buttonPrimary | buttonSecondary`

### 16.4 Пример полного “кусочка” блока (как должен выглядеть HTML от верстальщика)

```html
<section>
  <!-- nb:editable key=title type=text required=1 -->
  <!-- nb:typo role=h1 -->
  <h2>Заголовок</h2>

  <!-- nb:editable key=body type=textarea -->
  <!-- nb:typo role=body -->
  <p>Абзац текста</p>

  <!-- nb:editable key=cta.primaryText type=text -->
  <!-- nb:link key=cta.primaryLink -->
  <!-- nb:typo role=buttonPrimary -->
  <a href="#">Кнопка</a>

  <!-- nb:media type=image key=heroImage altKey=heroImageAlt fit=cover ratio=16/9 -->
  <img src="/fotos/1.jpg" alt="ALT" />
</section>
```

---

## 17) Чеклист для верстальщика (перед тем как отправить HTML)

- Тексты размечены `nb:editable` и `nb:typo` (лучше роли `h0/h1/h2/h3/body/caption`).
- Повторители размечены `nb:repeat`.
- Картинки размечены `nb:media type=image` + обязательно `altKey`.
- Иконки размечены `nb:media type=icon`.
- Ссылки размечены `nb:link`.
- Нет внешних CDN/JS/CSS.
- Нет «жёсткого» хардкода цветов/шрифтов для дефолта (hex допустим только как опциональный режим по ТЗ).
- Для карточек/плашек/контейнеров помечены поверхности (`nb:surface`) и ожидаемые токены бордера/фона.
- Отступы/радиусы не должны «залипать» на случайных px: лучше обозначать intent (small/medium/large), чтобы дальше маппилось на `--space-*` и `--radius-*`.
- Если есть формы/таблицы/уведомления — они явно обозначены комментариями (`nb:form.field`, `nb:table`, `nb:alert`, `nb:tooltip`, `nb:hint`).

Примечание: legacy форматы (`editable:*`, `repeat:*`, `media:*`, `link:*`, `typo role:*`) допустимы для старых задач, но для новых используем только `nb:*`.

