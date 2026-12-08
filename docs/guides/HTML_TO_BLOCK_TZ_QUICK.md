# Prompt template: HTML → Block (для AI-агента)

Полный гайд: [docs/guides/HTML_TO_BLOCK_TZ.md](docs/guides/HTML_TO_BLOCK_TZ.md)

Скопируй блок ниже и заполни плейсхолдеры.

```text
Ты — coding agent в репозитории Nordic Builder.

Задача: конвертировать приложенный HTML одного блока в новый/существующий блок конструктора.

Входные данные:
- blockId: <block-id>
- blockName: <Название>
- category: <hero|cards|contacts|...>
- HTML: <вставь HTML секции блока (без хедера/футера)>
  - можно положить файл в docs/_inbox/html/<name>.html и указать путь
- Mobile order: <например: title -> text -> cta -> media>
- Media sources:
  - images: <локальные пути или "использовать /fotos/covers/cover-01.png как плейсхолдер">
  - icons: <lucide ids для NbIcon или семантика>

Жёсткие правила проекта (обязательно):
1) Не добавлять новые npm-зависимости.
2) Без внешних CDN/шрифтов/иконок/картинок по умолчанию.
3) Тексты в блоке: только через EditableText + miniToolbar.
4) CTA-кнопки: только классы global-button / global-button--secondary.
5) Учитывать props.layout, не зажимать контент max-w-* поверх layout.contentWidth.
6) По умолчанию token-first: не хардкодить hex/px там, где можно через роли/токены.

Разметка HTML (строгий mini-DSL):
- Формат комментария: <!-- nb:<kind> key=value key=value ... -->
- Пути: cta.primaryText, items[].title
- Булевы флаги: required=1 disabled=1 optional=1

База kinds (ориентир):
- editable:
  <!-- nb:editable key=title type=text required=1 -->
- repeat:
  <!-- nb:repeat key=items min=2 max=8 --> ... <!-- nb:/repeat key=items -->
- media (image):
  <!-- nb:media type=image key=heroImage altKey=heroImageAlt fit=cover ratio=16/9 -->
- media (icon):
  <!-- nb:media type=icon key=items[].icon role=decorative icon=star size=16 -->
- link:
  <!-- nb:link key=cta.primaryLink -->
- typography:
  <!-- nb:typo role=h1 -->
- surface (плашки/карточки):
  <!-- nb:surface key=cardSurface preset=card -->

Иконки:
- Не использовать FontAwesome/CDN в HTML.
- icon=... — это id для NbIcon (lucide). Частые: phone, mail, map-pin, history, check, info, arrow-right.
- size=16/20/24.
- Если пришёл legacy fa-* — можно принять, но для новых задач использовать lucide id.

Фото/картинки:
- Если финального фото нет: по умолчанию использовать плейсхолдер /fotos/covers/cover-01.png и пометить optional=1.
- Если по дизайну можно скрывать медиа при пустом значении: указать Media policy: hideIfEmpty.

Плашки/поверхности:
- Любой контейнер с фоном/бордером считаем surface.
- По умолчанию фон/бордер/радиус/тень должны наследоваться из Global Design (CSS vars), без случайных hex/px.

Порядок работ:
1) Сгенерировать/обновить блок (если новый — через gen:block) и подготовить schema.ts / data.ts / Editor.tsx.
2) Сопоставить все nb:* комментарии в HTML с полями schema/data и override keys.
3) Для surfaces использовать nb-card/nb-surface и, если нужен custom-режим, computeCardSurfaceStyle + schema preset.
4) Прогнать проверки и исправить ошибки до зелёного.

Definition of Done (обязательно):
- npm run validate-blocks -- --only <blockId> --strict
- npm run build:check
- npm run smoke:previews -- --ids <blockId>

Что отчитаться:
- Список изменённых файлов
- Какие команды DoD прогнаны (и результат)
- Коротко: как выглядит desktop/mobile и что где редактируется
```

---

## Короткий справочник (если нужно быстро вспомнить)

- nb:editable: тексты/лейблы/кнопки
- nb:repeat: карточки/пункты
- nb:media image: всегда с altKey
- nb:media icon: icon=<lucide-id> size=<px>
- nb:surface: все плашки/карточки (token-first)
