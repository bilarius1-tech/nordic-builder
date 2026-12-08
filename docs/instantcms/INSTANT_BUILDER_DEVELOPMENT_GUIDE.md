# Instant Builder Development Guide

## Назначение

Этот документ нужен как рабочая опора для дальнейшего развития `instant_builder`:

- добавление новых block presets;
- добавление новых `schemaContract`;
- развитие `schema sections` и nested authoring;
- развитие backend composer;
- подготовка двустороннего flow между backend InstantCMS и visual builder.

## Актуальная модель

Сейчас native authoring держится на четырех уровнях:

1. `template layout`
   - хранит `templateKey`, `slots`, `updatedAt`.
2. `slot`
   - хранит `key`, `label`, `allowedWidgets`, `components`.
3. `component`
   - обычно это `source` или `schema_block`.
4. `schema_block`
   - может жить в preset-mode или в low-level authoring-mode.

## Текущий contract `schema_block`

`schema_block` сейчас может содержать:

- `preset`
- `schemaKind`
- `schemaContract`
- `contentModel`
- `entityType`
- `contentTypeId`
- `categoryId`
- `limit`
- `sort`
- `view`
- `featuredOnly`
- `settings`
- `dsl`
- `sections`

Практический смысл:

- `preset` нужен для back-compat и быстрых библиотечных сценариев;
- `schemaContract` описывает тип runtime-контракта;
- `dsl` хранит плоский render profile;
- `sections` хранит более authoring-oriented nested structure;
- внутри `sections.blocks` теперь можно хранить richer nested contract поля:
  - `variant`
  - `wrapper`
  - `children`
- runtime сейчас может резолвить итоговый render profile из `sections` с fallback на `dsl`.

## Canonical authoring snapshot

Текущий foundation-формат для handoff:

```json
{
  "schemaVersion": "1.1",
  "source": "instant_builder_backend",
  "key": "landing_home",
  "title": "Landing home",
  "slotOrder": ["hero", "content"],
  "slots": {
    "hero": {
      "key": "hero",
      "label": "Hero",
      "allowedWidgets": ["source", "schema_block"],
      "components": []
    }
  }
}
```

Это пока foundation, а не финальный production protocol, но именно его теперь нужно считать базой для будущего `backend <-> builder` обмена.

На frontend builder теперь тоже должен работать именно этот формат:

- import из InstantCMS сначала нормализуется в canonical snapshot;
- builder blocks хранят `integrationMeta.instant`, чтобы не терять `slotKey` и исходный schema component;
- manual/hybrid blocks могут ехать как `builder_block` snapshot components;
- publish обратно в InstantCMS должен собираться из builder state через этот же snapshot contract, а не через отдельный ad-hoc payload.

## Slot-level semantics

В snapshot slot теперь может хранить:

- `label`
- `layout`
- `container`
- `emphasis`
- `allowedWidgets`

Это пока не финальная дизайн-система slot-ов, но уже рабочий contract для builder-side schema composer и backend storage.

## Section library

Поверх visual section composer теперь есть `section library`.

Ее задача:

- давать reusable section templates;
- ускорять authoring типовых runtime-схем;
- не заставлять админа собирать каждый section с нуля;
- стать переходным слоем между backend editor и builder-side pattern library.

Сейчас section library живет как curated presets внутри backend editor. Дальше она должна перейти к registry-driven модели.

## Когда что использовать

Используй `preset`, если:

- нужен быстрый reusable block;
- логика близка к уже существующим блокам;
- важна совместимость с builder export.

Используй `schemaContract + sections`, если:

- нужен новый layout без жёсткой привязки к preset;
- нужен nested authoring;
- нужно готовить richer visual section composer;
- нужно закладывать будущий builder import/export flow.

## Как добавлять новый preset block

1. Добавить frontend block в builder.
2. Добавить export mapping в publish/export слой.
3. Добавить preset/runtime mapping в `model.php`.
4. Добавить preset rendering fallback в `template_slot.tpl.php`, если нужен отдельный special-case.
5. Добавить preset payload в backend composer presets.
6. Обновить документы:
   - `docs/instantcms/INSTANT_BUILDER_STATUS.md`
   - `docs/instantcms/INSTANT_BUILDER_COMPONENT_LOGIC.md`
   - `instantcms-packages/instant_builder/README.md`
   - этот guide, если preset влияет на contract model.

## Как добавлять новый low-level contract

1. Решить, это новый `schemaContract` или вариация существующего.
2. Если нужен новый contract:
   - расширить `schemaContractForPreset()` при необходимости;
   - добавить default `dsl`;
   - добавить default `sections`;
   - расширить slot/template validators;
   - расширить generic runtime rendering.
3. Если contract требует новых block types внутри `sections.blocks`:
   - добавить новый `type` в visual section composer;
   - при необходимости добавить его в block palette и section library templates;
   - описать `source` поле;
   - описать `variant`, `wrapper` и возможность использования в `children`, если это nested contract;
   - научить runtime интерпретировать этот block type.
4. Если contract требует новых item fields:
   - расширить `mapSchemaBlockItem()`;
   - при необходимости расширить source normalization.

## Как добавлять новые source fields

Если новому contract нужны поля вроде:

- `rating`
- `buttonText`
- `city`
- `tags`

то pipeline такой:

1. найти provider normalization;
2. расширить normalized item contract;
3. расширить `mapSchemaBlockItem()`;
4. при необходимости расширить `sections.blocks[].source`;
5. обновить preview/runtime rendering.

## Что обязательно документировать после каждого большого шага

После значимого изменения обновляй:

1. `docs/instantcms/INSTANT_BUILDER_STATUS.md`
2. `docs/instantcms/INSTANT_BUILDER_COMPONENT_LOGIC.md`
3. `instantcms-packages/instant_builder/README.md`

И дополнительно обновляй этот guide, если меняется хотя бы одно из:

- authoring model;
- storage format;
- schema contract;
- runtime contract;
- extension workflow.

## Правило развития без хаоса

При добавлении нового слоя нельзя делать только UI или только runtime.

Каждый взрослый шаг должен проходить минимум через такую цепочку:

1. editor fields / authoring UX
2. POST extraction
3. normalize
4. validate
5. preview
6. runtime render
7. storage
8. docs
9. backend-builder roundtrip

Если хотя бы один слой не обновлён, фича считается незавершённой.

## Что теперь обязательно проверять у section library изменений

1. Новый section template можно вставить в composer без ручного JSON.
2. Snapshot после этого остается валидным JSON.
3. Import того же snapshot обратно восстанавливает editor state.
4. Preview не ломается на nested `children`.
5. Validators дают понятные warnings, если структура перегружена или неполна.

## Что теперь обязательно проверять у builder roundtrip изменений

1. Import из `template_layouts` создает editable builder blocks, а не только readonly snapshot.
2. Повторный publish не теряет `slotKey` и schema metadata.
3. Canonical snapshot после import/edit/publish остается структурно совместим.
4. Block settings builder-а действительно влияют на повторно публикуемый schema component.
5. Manual/hybrid blocks не теряются и не схлопываются в skip без явного предупреждения.
6. Builder-side schema composer действительно меняет slot/section hierarchy до publish/import.

## Следующие большие направления

1. Визуальный section composer без ручного JSON.
2. Richer nested contracts и section presets.
3. Template-level authoring commands.
4. Export/import authoring snapshot между backend InstantCMS и builder.
5. Mapping реального боевого сайта пользователя.
