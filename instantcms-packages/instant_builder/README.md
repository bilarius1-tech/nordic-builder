# Instant Builder Component

**Конструктор шаблонов для InstantCMS.** Ставится на сайт InstantCMS; в нём собирают макеты страниц (блоки, слоты), в блоки выводятся данные типов контента **этого же сайта** (новости, статьи, каталог и т.д.). Сохранённый макет становится шаблоном для InstantCMS — по нему рендерятся страницы с контентом этой установки.

**Идея:** компонент не «подключает внешний сайт» — он работает там, где установлен. Конструктор = инструмент для сборки шаблона этого сайта; данные в блоках = типы контента этой же установки; результат = шаблон для InstantCMS.

## Что уже заложено

- install package с `manifest.ru.ini`
- нативная структура `system/controllers/instant_builder`
- model/provider слой для registry, demo-data и remote InstantCMS JSON API
- API methods для:
  - `instant_builder.definitions`
  - `instant_builder.content_types`
  - `instant_builder.categories`
  - `instant_builder.query`
- API method для widget/schema слоя:
  - `instant_builder.widget_schema`
- API methods для template persistence:
  - `instant_builder.template_layouts`
  - `instant_builder.template_layout_save`
- backend skeleton с form options
- backend dashboard + test action для проверки API methods
- native backend editor для `template_layouts` и composable `schema_block`
- live validation + runtime preview для каждого `schema_block` в backend editor
- slot-level runtime preview для нескольких components сразу
- template-level preview для нескольких slot-ов как целостной схемы страницы
- page chrome preview с outline зон и desktop/tablet/mobile switcher
- page composer interactions: slot selection, jump-to-editor, add-component from preview
- composer actions: slot reorder, component move up/down, duplicate component
- page-level commands: duplicate/remove slot, slot item presets, drag-and-drop slot reorder
- schema DSL authoring: create slot, edit slot meta, duplicate active area, `schemaContract` + `DSL JSON`
- native schema authoring: `schema sections`, visual `sections/blocks` composer, section library, richer nested contracts, slot-level validators, authoring snapshot import/export foundation for backend <-> builder flow
- builder-side schema roundtrip: canonical snapshot import/export, manual/hybrid `builder_block` support, visual slot/section composer in builder modal
- component widgets:
  - `source`
  - `template_slot`
- отдельные installable widget packages:
  - `instant_builder_source_widget`
  - `instant_builder_template_slot_widget`
- frontend roundtrip flow:
  - import native InstantCMS schema -> builder blocks
  - builder page -> native `template_layouts`

## Структура пакета

```text
instantcms-packages/instant_builder/
  manifest.ru.ini
  install.php
  package/system/controllers/instant_builder/
  package/system/languages/ru/controllers/instant_builder/
```

## Сборка пакетов

```bash
npm run instant:build-package
```

Создаются:
- `dist/instant_builder_beta.zip` — полная установка (v0.2.1)
- `dist/instant_builder_update_0.2.4.zip` — патч «не имеет настроек» (структура backend под ядро InstantCMS)

**Важно:** Ядро InstantCMS ищет класс **backendInstant_builder** (backend + ucfirst). Форма опций — **formInstantBuilderoptions**.

**Если в списке по-прежнему «не имеет настроек»** — откройте вручную:  
`https://ВАШ-САЙТ.ru/admin/controllers/edit/instant_builder`  
или  
`https://ВАШ-САЙТ.ru/admin/controllers/edit/instant_builder/options`

---

## Опции: что писать и что делать дальше

### Что заполнять в опциях (минимально)

| Поле | Что писать | Зачем |
|------|------------|--------|
| **Источник данных** | Выберите **«InstantCMS JSON API»** | Чтобы в блоках показывались реальные новости/статьи/каталог с вашего сайта. Вариант «Демо-данные» — только для проверки интерфейса без контента. |
| **Базовый URL** | **Оставьте пустым** | Подставится адрес текущего сайта (где установлен конструктор). Заполнять нужно только если данные берёте с другого сайта. |
| **Ключ API** | **Оставьте пустым** | Для работы с этим же сайтом обычно не нужен. Заполните только если в настройках JSON API вашего InstantCMS включена обязательная проверка ключа. |
| **Таймаут (сек)** | Можно не менять (8) | Нужен в основном для запросов к внешнему сайту. |
| **Методы: Новости / Статьи / Каталог / Команда** | **Не трогайте**, если у вас стандартные типы контента | Значения по умолчанию (`content.get_items.news` и т.д.) подходят для обычной установки InstantCMS. Меняйте только если названия типов контента на сайте другие. |
| **Дополнительные методы (JSON)** | Оставьте пустым, если нет своих типов | Заполняйте только если на сайте есть свои типы (например, блог, портфолио). Формат: `{"blog":{"query":"content.get_items.blog","categories":"content.get_categories.blog"}}`. |

**Итого:** для работы на своём сайте достаточно выбрать **«InstantCMS JSON API»** и нажать **Сохранить**. Остальное можно не заполнять.

### Что делать после сохранения опций

1. **Откройте «Редактор макетов»**  
   В меню компонента Instant Builder выберите пункт **«Редактор макетов»** (или перейдите в раздел компонента без `/options`).

2. **Проверьте сводку**  
   На странице должны отображаться: источник данных, статус API, количество шаблонов. Если источник «InstantCMS JSON API» и статус в порядке — данные с сайта подтягиваются.

3. **Создайте или отредактируйте макет шаблона**  
   В разделе «Редактор макетов шаблонов» можно:
   - нажать **«Создать слот»**, чтобы добавить зону (слот) в макет;
   - в каждом слоте добавлять компоненты (блоки): новости, статьи, каталог и т.д.;
   - настроить методы, лимиты, сортировку для каждого блока;
   - нажать **«Сохранить layout»**, чтобы сохранить макет.

4. **Выведите макет на страницу сайта**  
   Добавьте на нужную страницу виджет **«Instant Builder: слот шаблона»**, укажите ключ шаблона и ключ слота (те, что задали в редакторе макетов). Контент с вашего сайта будет отображаться в этом блоке.

5. **При использовании визуального конструктора (Nordic Builder)**  
   Собранную в конструкторе страницу можно сохранить в InstantCMS через кнопку публикации в Instant; макет попадёт в компонент и будет доступен для виджета «Слот шаблона».

Если после выбора «InstantCMS JSON API» и сохранения в сводке отображаются ошибки (например, по базовому URL или ключу) — напишите, какие именно, и что видите в блоке «Проверки API».

---

## Как устанавливать

1. Собрать пакет (`npm run instant:build-package`) или заархивировать содержимое папки `instantcms-packages/instant_builder`
2. Установить архив через установщик расширений InstantCMS
3. После установки открыть настройки компонента `instant_builder`
4. Выбрать источник данных:
   - `demo` — без реальных данных (проверка интерфейса);
   - `instant_json_api` — данные с **этого же сайта** (типы контента этой установки). Базовый URL можно не заполнять — подставится текущий сайт.
5. При необходимости уточнить методы для типов контента `news/articles/catalog/team` или добавить свои в поле «Дополнительные методы (JSON)».
6. Открыть backend компонента и проверить:
   - resolved content type methods
   - human-friendly API checks
   - template layouts / widgets / sources
   - backend editor slot/components для `template_layouts`
   - live validation и runtime preview для `schema_block`
   - slot runtime preview для целой зоны template
   - template-level preview для схемы нескольких slot-ов сразу
   - page chrome preview для более редакторского восприятия схемы страницы
   - page composer interactions для быстрого выбора и редактирования slot-ов
   - action `test_api`
7. Затем установить widget packages:
   - `instant_builder_source_widget`
   - `instant_builder_template_slot_widget`
8. В builder-е использовать кнопку `InstantCMS`, чтобы сохранить текущую страницу в native template schema

## Smoke test (на тестовом InstantCMS)

После установки проверить:

- [ ] Компонент установился без ошибок
- [ ] Backend открывается, сводка и API checks отображаются
- [ ] Provider `demo` — definitions, content_types, categories, query возвращают данные
- [ ] Provider `instant_json_api` — при настройке base_url + api_key API checks показывают ok
- [ ] Custom JSON methods — добавить `{"blog":{"query":"content.get_items.blog","categories":"content.get_categories.blog"}}`, проверить что методы резолвятся
- [ ] Template layout — сохранить layout через backend editor, проверить что slot отображается
- [ ] Widget `template_slot` — добавить на страницу, выбрать template/slot, проверить рендер
- [ ] Widget `source` — добавить на страницу, проверить вывод контента

## Что докручивать дальше

- нормализацию `users`, `reviews`, `cases`, `live_feed`
- richer nested contracts, visual section composer UX и двусторонний backend <-> builder authoring flow
- section library и canonical snapshot handshake между backend и builder
- расширение import native layout обратно в builder на более сложные schema contracts
- builder-side visual schema composer и slot semantics
- отдельный guide для развития компонента: `docs/instantcms/INSTANT_BUILDER_DEVELOPMENT_GUIDE.md`

## Боевой сценарий

Для production логика такая:

1. `instant_builder` компонент хранит provider и methods в своих options
2. API actions компонента нормализуют InstantCMS JSON API в единый contract
3. exact method names вычисляются по `contentTypeId` и могут быть переопределены в options
4. widget `source` показывает реальные источники (`news/articles/catalog/team`)
5. widget `template_slot` читает сохраненный slot config и рендерит runtime slot schema
6. dynamic binding blocks могут храниться как `schema_block` components со своими settings, preset и richer runtime
7. новые сущности (`users`, `reviews`, `live_feed`) добавляются через registry + methods + widget/schema definitions

## Builder -> InstantCMS

Теперь есть первый end-to-end flow:

1. страница собирается в visual builder;
2. binding-блоки переводятся в native `source` или `schema_block` components;
3. frontend отправляет layout в `instant_builder.template_layout_save`;
4. компонент сохраняет layout в `template_layouts`;
5. `template_slot` читает и рендерит этот slot runtime внутри InstantCMS.
6. В обратную сторону builder может считать тот же native layout, нормализовать его в canonical snapshot и восстановить editable builder blocks без ручного JSON-import.
