# PROTO Handoff (дизайн → promote)

> Этот файл создан Агентом B как контракт для promote (по согласованию в чате).

---

## 1) Идентификаторы

- protoId: `hero-video-mask-01`
- chosenVariant: `v1`
- promoteToBlockId: `hero-video-mask-dark-01`
- status: `ready`

---

## 2) Ссылки на проверку

- Desktop: `/__proto?proto=hero-video-mask-01&v=v1&vp=desktop`
- Mobile: `/__proto?proto=hero-video-mask-01&v=v1&vp=mobile`
- Compare (v1/v2/v3): `/__proto?proto=hero-video-mask-01&vp=desktop&cmp=1`

---

## 3) Визуальные решения (коротко)

- Сетка/структура: фуллскрин hero с фоновым видео/постером, поверх — большой центрированный заголовок (капсом, с переносами), сверху — кикер, снизу — подзаголовок + primary CTA.
- Важные акценты: ощущение «киноминимализма» за счёт крупной типографики, строгих отступов и контраста (dark tone).
- Что обязательно сохранить при promote:
  - Большой заголовок по центру (multiline) с экстремальным масштабом.
  - Фоновое видео (если включено) + постер fallback.
  - На mobile: видео по умолчанию выключено, показываем постер.
  - Уважать `prefers-reduced-motion` и режим static export: видео не обязательно.
  - Кикер сверху слева.
  - Подзаголовок и CTA снизу; на mobile — в колонку, CTA `w-full`.
  - Иконка у CTA: `NbIcon` (lucide:play).

---

## 4) Адаптив и состояния

### Breakpoints / поведение

- Desktop: min-height секции 90–100vh (настраивается), контент в max-width контейнере, CTA справа от подзаголовка.
- Tablet: отступы уменьшаются, нижняя зона может переходить в колонку.
- Mobile: видео отключено, показывается постер; нижняя зона строго колонкой, CTA `w-full`.

### UI-состояния

- Hover/Active/Focus:
  - CTA: стандартные состояния `global-button`.
  - Видео: не зависит от hover.
- Пустые/длинные тексты:
  - Title: допускает переносы `\n`, не должен вызывать горизонтальный скролл.
  - Subtitle: может быть пустым (тогда показываем только CTA).
- Медиа отсутствует:
  - Если нет `videoPoster`, секция остаётся на фоне `skin.background`.

---

## 5) Контент‑модель (что будет в schema/data)

Поля:
- `backgroundPreset` — скин секции (dark/light) — select — `dark` — стандартный section skin.
- `autoTone` — авто-тон текста — boolean — `true`.

- `videoEnabled` — включает видео слой — boolean — `true`.
- `videoSrc` — видео файл (mp4/webm) — file — `''` — опционально.
- `videoPoster` — постер (fallback) — image — `/1.jpg`.
- `videoPosterAlt` — alt постера — string — `''`.

- `minHeightVh` — высота секции — number — `95` — диапазон 70–100.

- `kicker` — верхний лейбл — string — `NORDIC BUILDER`.
- `title` — главный заголовок (multiline) — textarea — `CINEMATIC\nVISION`.
- `subtitle` — нижний текст — textarea — как в PROTO.

- `primaryText` — CTA текст — string — `Смотреть шоурил`.
- `primaryLink` — CTA ссылка — link — `/editor`.

---

## 6) Ссылки / CTA

- Только primary CTA.
- Правило: CTA всегда есть (текст/ссылка редактируемые).

---

## 7) Интерактив (если есть)

- Нужен ли JS в экспорте: `нет`
- Описание поведения:
  - Видео autoplay loop muted playsInline; при `prefers-reduced-motion` и на mobile — показываем постер.

---

## 8) Ассеты (только локальные)

- `/1.jpg` — постер/fallback фон.
- `/videos.mp4` — пример видео.
- Иконка: `lucide:play` через `NbIcon`.

---

## 9) Definition of Done для promote (что должен выполнить Агент B)

- [ ] Создан полноценный блок `hero-video-mask-dark-01` по стандарту проекта.
- [ ] Настройки (schema) покрывают перечисленные поля.
- [ ] Визуал совпадает с chosenVariant на desktop/mobile.
- [ ] Проходит `npm run validate-blocks -- --only hero-video-mask-dark-01 --strict`.
- [ ] Проходит `npm run build:check`.
- [ ] Сгенерирован и опубликован реальный скриншот: `npm run screenshots:auto -- --ids hero-video-mask-dark-01`.
- [ ] В экспорте нет внешних зависимостей/ресурсов.
