# Nordic Builder — логистика работы с агентом

Этот документ отвечает на 2 вопроса:

1) **Что ты делаешь сам(а)** перед тем как ставить задачу.
2) **Как давать задание агенту**, чтобы результат был предсказуемым и проходил проверки.

Если ты даёшь агенту размытое «сделай красиво/наведи порядок», он будет «догадываться» и расползётся по скоупу. Ниже — короткая логистика и готовые шаблоны.

---

## 0) Супер‑правило

**Одна задача = одна цель = один измеримый результат.**

Плохая задача: «сделай новый блок hero».
Хорошая задача: «создай hero-блок в blockId=hero-wood-01 по референсу, DoD: validate-blocks --strict + build:check + smoke:previews».

---

## 0.4) Start-of-day (старт дня)

Перед тем как брать новую задачу, агент делает быстрый “refresh контекста”:
1) Прочитать [docs/CURRENT_CONTEXT.md](docs/CURRENT_CONTEXT.md).
2) Прочитать последние 1–2 записи в актуальном monthly log `docs/devlog/YYYY-MM.md`.
3) Пробежать глазами последние ADR в `docs/adr/` (если были решения уровня архитектуры/контракта).
4) Если задача про блоки — сразу держать в голове DoD:
   - `npm run validate-blocks -- --only <blockId> --strict`
   - `npm run build:check`
   - `npm run smoke:previews -- --ids <blockId>`
5) Если в дереве есть WIP, создать быстрый checkpoint:
   - `npm run wip:checkpoint -- --label start-of-day`

### 0.4.1) Anti-loss правило (обязательно)

Перед рискованными git-операциями используем только safe-wrapper:

- `npm run git:safe:reset`
- `npm run git:safe:clean`
- `npm run git:safe -- checkout <branch|path>`
- `npm run git:safe -- switch <branch>`

`git:safe` автоматически делает `wip:checkpoint` (diff + staged + untracked archive), если дерево не чистое.

Ловушки, из-за которых «кажется, что всё пропало»:
- `??` (untracked) **не живут в истории git** и легко удаляются `clean/reset/switch` → фикс: `npm run wip:checkpoint` или commit.
- Auto-generated файлы (например, `frontend/src/core/generated*` и `generatedOverridesManifest.json`) **перезаписываются** скриптами при `validate/build` → их руками не редактируем.
- `dist/` в проде может быть webroot для nginx (см. `root .../dist` в конфиге). Если удалить `dist/index.html`, сайт начнёт отдавать `403 Forbidden`.
   - Восстановление: `npm run build` (или `npm run deploy`, если вы им пользуетесь).
- `git worktree` создаёт несколько папок одного репо: легко открыть не ту директорию в VS Code → проверяйте `git worktree list` и текущую ветку.

## 0.5) Быстрый onboarding (для нового агента)

Цель: за 5–10 минут понять “что за проект, какие инварианты, что делали недавно”.

Порядок чтения:
1) Контракт сущностей/overrides: [ENTITY_CONTRACT.md](ENTITY_CONTRACT.md)
2) Текущий срез: [docs/CURRENT_CONTEXT.md](docs/CURRENT_CONTEXT.md)
3) Последние изменения «по дням» (рабочий контекст): актуальный monthly log в `docs/devlog/`
4) Архит‑решения (почему так сделано): [docs/adr/README.md](docs/adr/README.md)
5) Релизные изменения (для пользователей): [CHANGELOG.md](CHANGELOG.md)

Минимальная модель проекта (держать в голове):
- Быстрые правки на холсте работают через override keys + kinds (`text | button | surface`).
- Канонические ключи живут в `scripts/canonical-override-keys.json` и проверяются валидатором.

Если задача касается блоков:
- DoD почти всегда: `npm run validate-blocks -- --only <blockId> --strict` + `npm run build:check` + `npm run smoke:previews -- --ids <blockId>`.

---

## 0.6) End-of-day (закрытие дня)

В конце рабочего дня агент обязан:
1) Обновить [docs/CURRENT_CONTEXT.md](docs/CURRENT_CONTEXT.md).
2) Обновить monthly log за текущий месяц (`docs/devlog/YYYY-MM.md`) секцией текущей даты.
3) Если было принято архитектурное решение (контракт, guardrails, экспорт, формат данных) — оформить ADR:
   - по шаблону [docs/adr/ADR_TEMPLATE.md](docs/adr/ADR_TEMPLATE.md)
   - файл: `docs/adr/ADR-XXXX-<topic>.md`

Шаблон запроса агенту “закрыть день” (copy-paste):

```text
Ты — coding agent в репозитории Nordic Builder.

Задача: закрыть день.

Сделай:
1) Обнови docs/CURRENT_CONTEXT.md.
2) Обнови docs/devlog/YYYY-MM.md: секция YYYY-MM-DD.
   - Сделано (3–8 буллетов)
   - Почему (1–3 буллета)
   - Как проверить (команды/шаги)
   - Дальше (технические хвосты)
3) Если в ходе дня было принято решение уровня архитектуры/контракта — добавь ADR (1 файл) по шаблону.

Definition of Done:
- docs/CURRENT_CONTEXT.md обновлён
- docs/devlog/YYYY-MM.md содержит запись за сегодня
- (если нужно) добавлен ADR
```

---

## 0.7) Режим «один агент» (рекомендуемый production workflow)

Цель: работать одним агентом end-to-end без хаоса и ручных догадок.

Правило цикла (на каждую задачу):
1) Формулируем задачу в админке, таб «Промт агента».
2) Явно выбираем категорию: **Новая** или **Существующая**.
3) Агент делает минимальный патч в рамках скоупа.
4) Агент прогоняет проверки.
5) Если затронут block/UI: агент делает скриншоты и сразу деплой в прод.
6) Агент отдаёт отчёт по файлам/командам/ручной проверке.

Минимальные команды для block/UI задачи:
- `npm run validate-blocks -- --only <blockId> --strict`
- `npm run build:check`
- `npm run screenshots:auto -- --ids <blockId>`
- `npm run deploy`
- `npm run smoke:previews -- --ids <blockId>`

Ускоренный режим “одной командой” для релиза + smoke:
- `NB_DEPLOY_SMOKE_IDS=<blockId> npm run deploy`
- (опционально URL) `NB_DEPLOY_SMOKE_URL=https://nordic-builder.ru/__block-previews NB_DEPLOY_SMOKE_IDS=<blockId> npm run deploy`

Definition of Done (один агент):
- Патч в нужных файлах без лишних правок.
- Проверки зелёные.
- Скриншот(ы) обновлены (для block/UI задач).
- Деплой выполнен.
- После деплоя прошёл preview smoke по `blockId`.
- В отчёте есть: что изменено, какие команды прогнаны, как проверить руками.

---

## 1) Твои действия (чеклист перед тем как писать агенту)

1) **Определи тип работы**
   - Новый блок → создаём сразу в библиотеке блоков по чёткому промту.
   - Правка существующего блока → фикс в текущем блоке.
   - Экспорт/SEO/пути → фикс в экспорте/рендере/настройках.
   - Документация → правка текста + линковка.

2) **Собери входные данные (минимум)**
   - Если про блок: `blockId`, `category`, короткая цель (1 фраза).
   - Контент‑структура: какие поля реально нужны в настройках.
   - Медиа: есть ли картинки/иконки/видео (и откуда).
   - Интерактивность в экспорте: нужна ли (и какая).

3) **Выбери режим**
   - **Direct (сразу в блок)** — основной режим.
   - Для формулировки задачи используй таб «Промт агента» в админке.

4) **Зафиксируй ограничения (обязательно)**
   - «Не добавлять новые npm‑зависимости».
   - «Не подключать внешние картинки/шрифты по умолчанию».
   - «Не трогать файлы вне списка» (если задача узкая).

5) **Запиши Definition of Done (DoD)**
   Минимальный DoD для блоков:
   - `npm run validate-blocks -- --only <blockId> --strict`
   - `npm run build:check`
   - `npm run smoke:previews -- --ids <blockId>`

---

## 2) Точки входа (куда агенту смотреть)

- Контракт сущностей (ключи/роли/быстрые правки, desktop+mobile): [ENTITY_CONTRACT.md](ENTITY_CONTRACT.md)
- Быстрый фундамент по блокам: [docs/core/BLOCKS_FOUNDATION.md](docs/core/BLOCKS_FOUNDATION.md)
- Основной playbook по блокам: [docs/blocks/BLOCKS_PLAYBOOK.md](docs/blocks/BLOCKS_PLAYBOOK.md)
- Copy‑paste промт “новый блок”: [docs/guides/NEW_BLOCK_PROMPT.md](docs/guides/NEW_BLOCK_PROMPT.md)
- Админка (таб «Промт агента»): [docs/admin/ADMIN_PANEL.md](docs/admin/ADMIN_PANEL.md)

---

## 3) Коротко про инварианты проекта (то, что чаще всего ломают)

### 3.1 Генерация блока

- Канонический генератор: `npm run gen:block -- ...`
- Для агента/CI без интерактивных вопросов: `npm run gen:block -- --non-interactive --...`
- Безопасная генерация (рекомендуется): `npm run gen:block:safe -- --...`
   - Скрипт проверяет чистоту git-дерева и останавливает генерацию при смешанном WIP.
   - Временный override: `--allow-dirty` (или `NB_ALLOW_DIRTY_BLOCK_GEN=1`) — только осознанно.

### 3.1.1 Safe Staging по blockId (рекомендуется)

Чтобы не утянуть чужие правки при большом WIP, используйте scoped staging:

- Проверка скоупа: `npm run block:scope:stage -- --id <blockId> --check`
- Стадия только блока: `npm run block:scope:stage -- --id <blockId> --block-only`
- Стадия блока + связанных registry-файлов: `npm run block:scope:stage -- --id <blockId>`

Практика:
- Перед созданием/правкой блока держать index пустым (`git diff --cached --name-only` == пусто).
- Коммитить отдельными пакетами: 1) block files, 2) generated/registry (если нужно).

### 3.2 Schema контракт (жёстко)

- `tab` допустим только: `content | layout`
- `section` допустим только: `background | content | media | links | other`
- `links` — это **section**, не tab

### 3.3 Layout / ширина

- Блок обязан учитывать `props.layout`.
- Внутри блока нельзя дополнительно зажимать контент через Tailwind `max-w-*` поверх `layout.contentWidth`.

### 3.4 CTA

- CTA‑кнопки обязаны использовать `global-button` (и при необходимости `global-button--secondary`).

### 3.5 TOKENS / Role Slots (обязательно для новых блоков)

- Для текстовых/кнопочных элементов в новых блоках используем role-class из `getStyleSlotRoleClassName(...)`.
- Inline-стиль роли применяем через `resolveRoleElementStyle(...)` (или `buildStyleSlotInlineStyle(...)` для сервисных/вспомогательных экранов).
- Не хардкодим цвета/типографику там, где роль уже покрывает сценарий (`heading/subheading/body/caption/buttonPrimary/buttonSecondary`).
### 3.6 EditableText и on-canvas редактирование

- Любой текстовый контент в блоке (заголовки, абзацы, подписи) **обязан** выводиться через компонент `<EditableText>`.
- Для каждого текста необходимо передавать проп `miniToolbar` для отображения popover-бара с настройками (жирность, курсив, цвет).
- Включайте `richText` для многострочных текстов или заголовков, где может потребоваться форматирование.

---

## 4) Как формулировать задачу агенту (структура сообщения)

Копируй структуру:

1) **Кто ты/где ты**: “Ты — coding agent в репозитории Nordic Builder”.
2) **Цель** (1–2 предложения): что получить на выходе.
3) **Входные данные**: blockId/category/контент/ограничения.
4) **Жёсткие правила**: что нельзя.
5) **Порядок действий**: A/B/C.
6) **DoD**: какие команды должны пройти.
7) **Что отчитаться**: список файлов + короткий summary.

---

## 5) Шаблоны задач (copy‑paste)

### 5.1 Новый блок сразу (основной режим)

```text
Ты — coding agent в репозитории Nordic Builder.

Задача: создать новый блок.

Входные данные:
- blockId: <block-id>
- blockName: <Название>
- category: <category>
- template: <hero|cards|text>
- elements (опционально): <title,subtitle,body,media,items,cta>

Жёсткие правила:
1) Не добавлять новые npm‑зависимости.
2) Schema контракт: tab только content|layout; section только background|content|media|links|other.
3) CTA через global-button.
4) Ширина: не зажимать max-w-* поверх layout.contentWidth.
5) Тексты: использовать только <EditableText> с пропом miniToolbar.

Порядок:
A) npm run gen:block -- --non-interactive --blockId=<blockId> --blockName="<blockName>" --category=<category> --template=<template>
B) Довести schema/data/editor до состояния “готовая демо-секция”.
C) Прогнать проверки.

Definition of Done:
- npm run validate-blocks -- --only <blockId> --strict
- npm run build:check
- npm run smoke:previews -- --ids <blockId>
```

---

### 5.2 Правка существующего блока (фикс/улучшение)

```text
Ты — coding agent в репозитории Nordic Builder.

Задача: внести правку в существующий блок.

Входные данные:
- blockId: <block-id>
- что сейчас не так (1-3 пункта): <...>
- что должно стать (1-3 пункта): <...>
- ограничения: <не менять API/не трогать другие блоки/не менять дизайн>

Жёсткие правила:
- Не добавлять новые npm‑зависимости.
- Не ломать строгую валидацию.

Definition of Done:
- npm run validate-blocks -- --only <blockId> --strict
- npm run build:check
- npm run smoke:previews -- --ids <blockId>
```

---

### 5.3 Экспорт / SEO / пути (важна воспроизводимость)

```text
Ты — coding agent в репозитории Nordic Builder.

Задача: починить проблему экспорта.

Симптом:
- что не так: <...>
- где видно: <ZIP preview / экспорт / static export>

Условия:
- exportMode: <portable|pretty>
- siteUrl: <есть/нет>
- страницы: <published/all>

Ожидаемое поведение:
- <конкретно>

Definition of Done:
- указать причину (где именно ломалось)
- исправление минимальным патчем
- smoke-check: экспорт проходит и проблема исчезла
```

---

## 6) Как принимать результат от агента (чтобы не спорить “готово/не готово”)

Попроси в ответе:

1) **Что изменено** (1–2 предложения) и **где** (список файлов).
2) Какие проверки прогнаны (или почему не прогнаны).
3) Если UI — как проверить руками (маршрут/ссылка/скрин).

---

## 7) Команды, которые удобно просить/использовать

- Один блок (строго): `npm run validate-blocks -- --only <blockId> --strict`
- Весь проект: `npm run build:check`
- Smoke preview блока (fail-fast): `npm run smoke:previews -- --ids <blockId>`
- Генерация блока без вопросов: `npm run gen:block -- --non-interactive --blockId=...`

---

## 8) Эталонный промт: новый блок по картинке

Ниже — **готовый copy‑paste промт**. Прикрепи агенту референс‑картинку (как в этом чате) и вставь текст:

```text
Ты — coding agent в репозитории Nordic Builder.

Задача: создать новый блок “hero” по приложенной картинке (референс):
- слева: крупный заголовок в 3 строки, ниже абзац текста, ниже CTA‑кнопка
- справа: иллюстрация/картинка персонажа (media)
- фон светлый, много воздуха

Цель: получить готовый блок в библиотеке, который в редакторе визуально повторяет компоновку референса и корректно работает в экспорте.

Входные данные:
- blockId: <например: hero-split-illustration-01>
- blockName: <например: Hero: преимущества + иллюстрация>
- category: hero
- template: hero
- элементы: title, body (или subtitle+body), cta, media
- картинка: использовать локальный ассет проекта (или аккуратный плейсхолдер из уже существующих), без внешних URL по умолчанию

Жёсткие правила проекта (обязательно):
1) Не добавлять новые npm‑зависимости.
2) Schema контракт:
   - tab допустим только: content | layout
   - section допустим только: background | content | media | links | other
3) CTA‑кнопка: только через классы `global-button` (и при необходимости `global-button--secondary`).
4) Ширина/контейнер:
   - блок обязан учитывать `props.layout`
   - внутри блока нельзя зажимать контент Tailwind `max-w-*` поверх `layout.contentWidth`
5) Не придумывать “улучшений” UX: без дополнительных кнопок/иконок/вторых CTA/анимаций/новых секций.
6) Не хардкодить новые цвета/шрифты/тени: использовать только существующие Tailwind токены/примитивы проекта.
7) Экспорт: итоговая разметка должна быть статичной и предсказуемой (без JS-интерактива в блоке).
8) Global Design → «Роли»: для текста/кнопок использовать `resolveRoleElementStyle(...)` (или `buildStyleSlotInlineStyle(...)`), чтобы роли реально влияли на блок.
9) EditableText: весь текст (заголовки, абзацы) должен использовать компонент <EditableText miniToolbar /> для on-canvas редактирования.

Ожидаемая адаптивность (минимум):
- Desktop: 2 колонки (текст слева, media справа), вертикально выровнены по центру.
- Mobile: колонки стакаются (сначала текст+кнопка, затем картинка), отступы сохраняются.

Порядок работ:
1) Сгенерируй каркас блока:
   npm run gen:block -- --non-interactive --blockId=<blockId> --blockName="<blockName>" --category=hero --template=hero
2) Реализуй `schema.ts`:
   - tab content:
     - Заголовок (обязательный)
     - Текст (короткий абзац)
     - CTA: label + href (href может быть пустым/"#" по умолчанию)
       - Media: `mediaSrc` + `mediaSrcAlt` (ALT обязателен по чеклисту для image‑полей)
   - tab layout:
     - минимально необходимые настройки (если без них нельзя); не раздувать схему
3) Обнови `data.ts`:
   - задай демо‑контент как на референсе (русский текст)
   - поставь безопасный плейсхолдер изображения из локальных ресурсов
4) Реализуй `Editor.tsx`:
   - сетка/флекс на 2 колонки на desktop, стек на mobile
   - слева: title, текст, CTA (CTA визуально как на референсе)
   - справа: <img> с корректными размерами/обрезкой (без растяжения, без выхода за контейнер)
   - уважай `props.layout` и не используй внутренние `max-w-*` поверх `layout.contentWidth`
   - для heading/body/button применяй роли (Style Slots) через `resolveRoleElementStyle(...)`
5) Прогони проверки и исправь всё, что нужно, чтобы они прошли:
   - npm run validate-blocks -- --only <blockId> --strict
   - npm run build:check

Что отчитаться в ответе:
- Список изменённых файлов блока
- Подтверждение, что обе команды DoD прошли
- Коротко: как блок выглядит (desktop/mobile) и где проверить в редакторе
```

---

## 9) Справочник API-паттернов (Шпаргалка заклинаний)

Строго копируйте эти сниппеты, чтобы избежать ошибок TypeScript и падений `validate-blocks`. Все они уже учтены в сгенерированном `Editor.tsx`, но если вам нужно добавить новые элементы — используйте этот формат.

### 9.1. Текст с inline-редактированием (EditableText)
```tsx
import { EditableText } from '@/components/EditableText/EditableText'
import { getStyleSlotRoleClassName } from '@/utils/styleSlots'
import { resolveRoleElementStyle } from '@/blocks/_shared/resolveRoleElementStyle'

// Использование внутри return:
<EditableText
  enabled={isEditorMode}
  value={d.title}
  richText
  miniToolbar
  className={clsx('mb-6', getStyleSlotRoleClassName('heading'))}
  style={resolveRoleElementStyle(globalDesign, elements, 'title', 'text', 'heading', skin.titleStyle)}
  dataNbOverrideKey="title"
/>
```

### 9.2. Кнопка и нормализация ссылки (normalizeLink)
```tsx
import { normalizeLink } from '@/utils/linkContract'
import { stopNavInEditor } from '@/utils/inlineEdit'

// Вычисление перед return:
const primaryButtonLink = normalizeLink(elements['primaryButton']?.link || d.primaryLink)

// Использование внутри return:
<a 
  href={primaryButtonLink.href || '#'}
  target={primaryButtonLink.target || '_self'}
  rel={primaryButtonLink.rel}
  onClick={(e) => stopNavInEditor(e as any, isEditorMode)}
  className={clsx('global-button', getStyleSlotRoleClassName('buttonPrimary'))}
  style={resolveRoleElementStyle(globalDesign, elements, 'primaryButton', 'button', 'buttonPrimary')}
  data-nb-override-key="primaryButton"
>
  {d.primaryText}
</a>
```

### 9.3. Тени и рамки (Card Surface / Подложки)
```tsx
import { computeCardSurfaceStyle } from '@/blocks/_shared/cardSurfaceStyle'

// Вычисление перед return:
// d - это данные блока из props (const d = data || {})
const { cssVars, dataNbCardBg, borderStyle, surfaceModeClassName } = computeCardSurfaceStyle(d)

// Использование внутри return (НИКАКИХ Tailwind rounded-* / shadow-*):
<div 
  className={clsx("...", surfaceModeClassName, borderStyle?.className)}
  style={{ ...cssVars, ...borderStyle?.style }}
  data-nb-card-bg={dataNbCardBg}
  data-nb-override-key="mediaSurface"
>
  ...
</div>
```

### 9.4. Извлечение элементов и ViewMode (Boilerplate)
```tsx
const isEditorMode = typeof onUpdate === 'function'
const overrides = Array.isArray(d.overrides) ? d.overrides : []
// Для получения стилей элементов текущего вида (mobile/desktop):
const elements = getElementOverridesMapByView(overrides, viewMode)
const globalDesign = project?.globalDesign
```

---

## 10) Pre-flight Checks (Защита от зомби-кода)
Если процесс сборки (`npm run build:check` или `npx tsc --noEmit`) падает **ДО** ваших изменений, или сыплет ошибками из соседних папок/блоков:
1. Вы обязаны найти сломанную директорию (другой блок).
2. Выяснить, критично ли это. Если это чужой заброшенный блок с ошибками — **удалите папку сломанного блока** (например, `rm -rf frontend/src/blocks/old-broken-block`), либо исправьте его.
3. Ваш рабочий код не должен быть заблокирован чужими ошибками типов.
