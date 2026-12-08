# Instant Builder Component Logic

## Назначение

**Instant Builder** — это конструктор шаблонов для того же сайта InstantCMS, на котором он установлен.

Идея:

1. Компонент **ставится на сайт InstantCMS** и работает только с этой установкой.
2. В нём **собирают шаблоны**: макеты страниц с блоками (слоты, виджеты).
3. В блоки подставляются **данные типов контента этого сайта** (новости, статьи, каталог, команда и т.д.).
4. Сохранённый макет **становится шаблоном для InstantCMS** — страницы сайта выводятся по нему, контент подставляется из этой же CMS.

То есть конструктор не «ходит на другой сайт»: он строит шаблоны для текущего сайта и выводит в них контент этой же установки. JSON API используется внутри как способ получить данные типов контента; базовый URL по умолчанию — текущий сайт.

Компонент решает три задачи:

1. Нормализует типы контента этой установки InstantCMS в единый контракт для конструктора.
2. Даёт виджеты и слоты для встраивания собранного шаблона в страницы этого же InstantCMS.
3. На runtime отдаёт данные, настройки шаблонов и конфиги слотов внутри самой CMS.

## Логика работы по слоям

### 1. Source registry layer

В компоненте есть registry-описание источников:
- какие сущности доступны;
- какие content types им соответствуют;
- какие категории и sort modes доступны;
- какие поля нормализуются в builder contract.

На этом уровне builder не зависит от конкретной структуры InstantCMS. Он работает с унифицированными сущностями вроде:
- `news`
- `articles`
- `catalog`
- `team`

### 2. Provider layer

Два режима источника данных (оба — данные **этого же сайта** или заглушки):

- `demo`
  - встроенные демо-данные, без обращений к типам контента; для проверки интерфейса и сборки макета без реального контента.
- `instant_json_api`
  - данные с **этой же установки** InstantCMS: компонент запрашивает через JSON API типы контента (новости, статьи, каталог и т.д.) и приводит ответы к общему контракту. Базовый URL по умолчанию — текущий сайт (из настроек CMS).

Конструктор всегда строит шаблон для того сайта, где установлен; «внешний» сайт в настройках нужен только в особых сценариях.

### 3. Unified API layer

Компонент публикует API actions, через которые frontend builder и native widgets получают данные:

- `instant_builder.definitions`
- `instant_builder.content_types`
- `instant_builder.categories`
- `instant_builder.query`
- `instant_builder.widget_schema`

Назначение слоя:
- скрыть детали боевого API;
- дать стабильный JSON contract;
- централизовать нормализацию items, categories и source definitions.

### 4. Widget/schema layer

Поверх API-слоя строится widget/schema contract:

- `source`
  - widget для показа данных из source registry;
- `template_slot`
  - widget-слот, который знает про template key и slot key;
- `widget-definitions.json`
  - реестр доступных widget-типов;
- `template-schema.json`
  - схема шаблонов и допустимых slots.

Это первый шаг к тому, чтобы builder template жил в InstantCMS как нативная схема, а не как внешний HTML-export.

### 5. Template persistence layer

Следующий рабочий слой для компонента:

- хранить template layouts;
- хранить slot configs;
- уметь получать runtime-конфигурацию по `template_key` и `slot_key`;
- рендерить slot через native widget `template_slot`.

На этом этапе builder template становится CMS-сущностью:
- шаблон знает свои зоны;
- каждая зона знает свои элементы;
- каждый элемент знает, откуда берет данные и как должен быть показан.

### 6. Builder publish layer

Поверх template persistence появился рабочий frontend flow:

1. В редакторе пользователь выбирает страницу.
2. Открывает publish-модалку InstantCMS.
3. Builder анализирует blocks текущей страницы.
4. Блоки в режиме `InstantCMS binding` преобразуются в native slot components типа `source` или `schema_block`.
5. Полученный payload сохраняется в `instant_builder.template_layout_save`.
6. `template_slot` внутри InstantCMS читает тот же layout и рендерит runtime-конфигурацию.

Пока это первый production-minded bridge:
- экспортируются именно binding-блоки;
- pilot dynamic blocks и новые news-presets экспортируются как `schema_block` slot items со своими settings, preset и content model;
- manual blocks пока помечаются как skipped;
- layout сохраняется в native storage компонента, а не в отдельный внешний файл.

### 7. Native backend editor layer

Поверх diagnostics и persistence появился backend-редактор внутри самого InstantCMS:

1. Админ открывает backend компонента `instant_builder`.
2. Видит сводку по provider, API checks, methods, templates и widgets.
3. Ниже получает editor по каждому `template_layout`.
4. Внутри editor можно управлять slot components прямо в CMS:
   - менять `type` (`source` / `schema_block`);
   - редактировать `entityType`, `contentTypeId`, `categoryId`, `sort`, `limit`, `view`;
   - настраивать composable-поля `preset`, `contentModel`, `schemaKind`, `blockType`;
   - задавать `settings` через JSON.
5. Для каждого `schema_block` backend умеет live-режим:
   - валидировать конфиг;
   - показать warnings/errors до сохранения;
   - отрендерить runtime preview именно того вида, который затем использует `template_slot`.
6. Для каждого slot backend умеет slot-level preview:
   - собрать runtime сразу для нескольких components;
   - показать итоговую композицию зоны страницы;
   - приблизить backend editor к реальному поведению widget `template_slot`.
7. Для всего template backend умеет template-level preview:
   - пройти по нескольким slot-ам сразу;
   - показать целостную схему страницы на уровне шаблона;
   - приблизить backend editor уже не к одному slot, а к итоговой runtime-композиции template.
8. Поверх template-level preview есть page chrome preview:
   - рамки зон;
   - layout outline;
   - header template;
   - desktop/tablet/mobile frame switcher.
9. Поверх page chrome есть page composer interactions:
   - выделение slot в outline и в canvas;
   - быстрый переход к slot editor;
   - быстрый `add component` прямо из preview;
   - `duplicate slot` и `remove slot`;
   - `create slot item preset` для типовых runtime-блоков;
   - `slot reorder` из editor и из preview;
   - drag-and-drop reorder slot-ов в editor;
   - `component move up/down` и `duplicate` внутри slot editor;
   - синхронизация preview с backend form без отдельного второго редактора.
10. Следующий слой над этим composer: schema authoring:
   - `create slot`;
   - `edit slot meta` (`key`, `label`, `allowedWidgets`);
   - `duplicate active area`;
   - `schemaContract` + `DSL JSON` для low-level block contracts без обязательной привязки к preset;
   - `schema sections` для richer nested contracts;
   - authoring snapshot как foundation для backend <-> builder handoff.
11. В slot/template preview работают slot-level schema validators:
   - duplicate slot key;
   - пустые/meta-проблемные slot-ы;
   - несоответствие `allowedWidgets`;
   - перегруженные runtime-комбинации вроде нескольких `hero_list` в одном slot.
12. После сохранения backend вызывает `saveTemplateLayout()` и перезаписывает native storage компонента.

Это дает важный production-плюс: схема страницы может жить и редактироваться не только из visual builder, но и из административного backend InstantCMS.

## Runtime сценарий

### Сценарий 1. Builder тянет данные

1. Пользователь выбирает block в builder-е.
2. В block settings задается `entityType`, `contentTypeId`, `category`, `sort`, `limit`.
3. Frontend идет в `instant_builder.query`.
4. Компонент либо:
   - берет demo data;
   - либо идет в InstantCMS JSON API.
5. Ответ нормализуется в единый item contract.
6. Block runtime заполняет UI уже нормализованными данными.

### Сценарий 2. CMS widget тянет source напрямую

1. На страницу добавляется widget `source`.
2. В его options задается источник и параметры запроса.
3. Widget вызывает модель компонента.
4. Модель получает items через provider layer.
5. Widget шаблон рендерит уже нормализованные данные.

### Сценарий 3. CMS template slot рендерит схему

1. На страницу ставится widget `template_slot`.
2. Widget получает `template_key` и `slot_key`.
3. Компонент читает template schema и stored slot config.
4. Для каждого slot item собирается runtime payload.
5. Slot выводит связанный набор блоков/источников.

### Сценарий 4. Builder публикует страницу в native schema

1. Пользователь в builder-е собирает страницу из блоков.
2. Dynamic InstantCMS blocks настраиваются через content binding.
3. Модалка publish flow выбирает `templateKey`.
4. Builder распределяет exportable blocks по slot-ам template schema.
5. Dynamic binding blocks могут сохраняться как `schema_block`, а не только как `source`.
6. Слой API сохраняет layout в native `template_layouts`.
7. InstantCMS runtime начинает использовать уже не заглушечную схему, а сохраненный builder-derived layout.

### Сценарий 5. Админ докручивает layout в backend CMS

1. После publish админ открывает backend компонента.
2. Находит нужный template в editor-блоке.
3. Меняет состав slot components или их runtime settings.
4. Сразу видит validation и live runtime preview для каждого `schema_block`.
5. Смотрит slot-level preview, чтобы понять, как зона будет собрана из нескольких компонентов вместе.
6. Смотрит template-level preview, чтобы оценить общую схему нескольких slot-ов как одной страницы.
7. Переключает desktop/tablet/mobile режимы и смотрит page chrome preview почти как в мини-редакторе.
8. Кликает нужный slot в outline/canvas, быстро переходит к форме и может добавить component прямо из preview.
9. При необходимости создает новый slot, меняет его meta, дублирует активную area или переставляет зоны drag-and-drop.
10. Собирает preset-based item либо уходит в low-level `schemaContract + DSL JSON + sections` authoring.
11. Вместо ручного редактирования `Sections JSON` использует visual section composer:
   - собирает sections/blocks tree;
   - применяет section presets;
   - управляет nested blocks через UI;
   - а JSON остается внутренним storage/transport слоем.
12. Использует section library:
   - вставляет reusable section templates;
   - комбинирует их с block palette;
   - собирает richer nested contracts (`variant`, `wrapper`, `children`).
13. Видит slot/template validation ещё до сохранения и получает живой authoring snapshot для будущего handoff в builder.
14. Может экспортировать snapshot и импортировать его обратно в editor как foundation для backend <-> builder schema exchange.
15. Меняет порядок компонентов и дублирует component без ручного переписывания JSON.
16. Сохраняет layout прямо внутри InstantCMS.
17. `template_slot` начинает использовать обновленную схему без участия frontend builder.

### Сценарий 6. Builder импортирует native schema обратно

1. Пользователь в builder-е открывает модалку `InstantCMS`.
2. Выбирает режим `Import from InstantCMS`.
3. Builder запрашивает `template_layouts` и получает текущую native schema.
4. Layout нормализуется в canonical snapshot format:
   - `schemaVersion`
   - `slotOrder`
   - `slots`
   - `components`
5. Snapshot преобразуется в builder blocks.
6. Для каждого импортированного блока builder:
   - восстанавливает `contentMode = binding`;
   - восстанавливает `binding.query`;
   - восстанавливает block data из `settings`;
   - сохраняет `integrationMeta.instant`, чтобы не потерять slot/schema context при обратном publish.
7. Для manual/hybrid scenarios builder может принимать `builder_block` snapshot components:
   - восстанавливает обычный builder block;
   - возвращает `manual` или `binding` mode из snapshot settings;
   - сохраняет raw block data/layout для обратного roundtrip.
8. Поверх import/publish modal в builder есть visual schema composer:
   - меняет порядок slot-ов;
   - редактирует slot semantics (`label`, `layout`, `container`, `emphasis`);
   - перемещает components между slot-ами;
   - умеет создавать и удалять `slot`;
   - меняет section order/layout для `schema_block`;
   - умеет создавать и удалять `section` из preset-ов;
   - редактирует nested block contracts и `children` прямо внутри snapshot hierarchy;
   - показывает live data-aware preview активного slot-а рядом с деревом authoring;
   - умеет брать реальные данные из InstantCMS `query` для `source/schema_block`, а при ошибке мягко откатывается в fallback preview;
   - содержит встроенный русский mini-manual, чтобы новичок мог ориентироваться прямо внутри composer;
   - whole-page preview: показывает все slot-ы template как почти настоящую страницу, клик по зоне фокусирует её в authoring без потери authoring-flow.
9. Пользователь редактирует страницу уже как обычную builder page, но с сохраненным native schema context.
10. При следующем `Publish to InstantCMS` builder использует тот же canonical snapshot contract и отправляет layout обратно без ручных JSON-правок.

## Почему это “по-взрослому”

Подход строится не вокруг временного bridge-а, а вокруг нативной модели InstantCMS:

- installable component;
- installable widgets;
- разделение registry/provider/runtime;
- единый normalized data contract;
- backend diagnostics;
- слой схем и слот-конфигов;
- прямой publish flow из builder в native schema storage;
- builder-side import native schema обратно в editable page state;
- builder-side visual schema composer для slot/section hierarchy;
- возможность расширять новые сущности без перелома архитектуры.

## Как будут добавляться новые сущности

Чтобы добавить новую сущность вроде `users` или `live_feed`, достаточно пройти тот же pipeline:

1. Добавить source definition в registry.
2. Описать content types / categories / supported sorts.
3. Указать exact JSON API methods или стандартный content-type pattern.
4. Добавить нормализацию полей.
5. Добавить widget/schema использование при необходимости.
6. Подключить соответствующие builder blocks.

## Фокус до beta (зафиксировано)

- **InstantCMS JSON API provider** — довести до боевого режима с exact method names.
- **Exact API method mapping** — `contentTypeId -> content.get_items.{ctype}` / `content.get_categories.{ctype}`.
- **Beta install package** — собрать installable package, smoke test на тестовом InstantCMS.

## Запланировано после beta

- точный mapping methods под реальный сайт пользователя;
- удобный backend UI для диагностики и управления схемами;
- runtime-рендер сложных slot items, а не только source-элементов;
- расширение от pilot `builder_block` runtime к composable preset-based `schema_block`;
- production normalization расширенных сущностей (`users`, `reviews`, `cases`, `live_feed`);
- расширение builder schema composer на richer manual/hybrid runtime и полноценный backend <-> builder authoring flow.
