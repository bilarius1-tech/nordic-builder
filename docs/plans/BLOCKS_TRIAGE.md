# Реестр триажа блоков (KEEP/MIGRATE/ARCHIVE/DELETE)

Источник: `frontend/src/core/generatedBlockLoaders.ts` + `frontend/src/blocks/*/index.ts`.

Дата генерации: 2026-03-09.

Правило: этот файл — **источник правды** по статусам. Правим колонку **Status** (KEEP/MIGRATE/ARCHIVE/DELETE) и при необходимости **Notes**.

Процесс и команды: см. [BLOCKS_TRIAGE_WORKFLOW.md](BLOCKS_TRIAGE_WORKFLOW.md).

Подсказка: при первой генерации статусы из секции “30 золотых” в roadmap подставляются автоматически. Далее, если статус уже проставлен вручную — он сохраняется.

## Сводка

Всего блоков: **54**.

| Status | Count |
|---|---:|
| KEEP | 46 |
| TBD | 8 |

## Hero (9)

| BlockId | meta.category | Name | Status | Notes |
|---|---|---|---|---|
| `hero-centered-02` | hero | Hero Centered 02 — Standard with Badge | TBD |  |
| `hero-cover-04` | hero | Обложка — Фото с оверлеем 04 | KEEP |  |
| `hero-magazine-01` | hero | Hero Magazine 01 — Cover | KEEP | используется в клиентском проекте |
| `hero-portfolio-01` | hero | Hero: Портфолио специалиста | TBD |  |
| `hero-reference-01` | hero | Hero — Референс 01 (Sidebar Standard) | KEEP |  |
| `hero-split-illustration-01` | hero | Hero: преимущества + иллюстрация | KEEP |  |
| `hero-split-image-01` | hero | Hero: классический (картинка слева/справа) | KEEP |  |
| `hero-video-01` | hero | Hero — Видео фон 01 (Classic) | KEEP |  |
| `test-kitchen-sink-01` | hero | Test: Kitchen Sink | TBD |  |

## Header+Footer (4)

| BlockId | meta.category | Name | Status | Notes |
|---|---|---|---|---|
| `footer-magazine-01` | footer | Подвал — Магазин | KEEP |  |
| `footer-magazine-03` | footer | Подвал — Центр | KEEP |  |
| `menu-magazine-01` | menu | Меню Magazine 01 — Сквозное | KEEP |  |
| `menu-magazine-02` | menu | Меню Magazine 02 — Минимализм (логотип по центру) | KEEP |  |

## Page (3)

| BlockId | meta.category | Name | Status | Notes |
|---|---|---|---|---|
| `articles-list-01` | page | Articles List 01 | KEEP | dynamic InstantCMS pilot block |
| `page-article-toc-01` | page | Страница — Статья с оглавлением | KEEP |  |
| `page-policy-01` | page | Страница — Политика / Условия (2 версии + оглавление) | KEEP |  |

## Media (5)

| BlockId | meta.category | Name | Status | Notes |
|---|---|---|---|---|
| `gallery-magazine-02` | gallery | Галерея Magazine 02 — Masonry | KEEP |  |
| `gallery-magazine-04` | gallery | Галерея Magazine 04 — Фича + миниатюры | KEEP |  |
| `media-video-grid-01` | media | Медиа — Видео сетка | KEEP |  |
| `media-video-spotlight-01` | media | Медиа — Видео + текст | KEEP |  |
| `media-video-stories-01` | media | Медиа — Видео‑сторис | KEEP |  |

## Forms (2)

| BlockId | meta.category | Name | Status | Notes |
|---|---|---|---|---|
| `estimate-calculator-01` | form | Калькулятор сметы 01 | KEEP |  |
| `form-project-01` | form | Форма (из проекта) — 01 | KEEP |  |

## Card (22)

| BlockId | meta.category | Name | Status | Notes |
|---|---|---|---|---|
| `about-photo-text-01` | about | О компании 02 — Фото + текст | KEEP |  |
| `about-team-spread-01` | about | About Team Spread 01 — Studio Members | TBD |  |
| `advantages-magazine-01` | advantages | Advantages Magazine 01 — Cards | KEEP |  |
| `advantages-magazine-11` | advantages | Advantages Magazine 11 — Proof Tape | KEEP |  |
| `catalog-cards-01` | shop | Catalog Cards 01 | KEEP | dynamic InstantCMS pilot block |
| `contacts-magazine-01` | contacts | Контакты: карта справа | KEEP |  |
| `contacts-magazine-02` | contacts | Контакты: карта слева + карточка | KEEP |  |
| `faq-accordion-01` | faq | FAQ: Аккордеон | KEEP |  |
| `faq-magazine-01` | faq | FAQ Magazine 01 — Минимал аккордеон | KEEP |  |
| `faq-magazine-05` | faq | FAQ Magazine 05 — Sidepanel | KEEP |  |
| `grids-bento-01` | grids | Сетки Bento 01 — 3 колонки | KEEP |  |
| `news-compact-01` | page | News Compact 01 | KEEP | dynamic InstantCMS news preset block |
| `news-featured-01` | grids | News Featured 01 | KEEP | dynamic InstantCMS news preset block |
| `news-grid-01` | grids | News Grid 01 | KEEP | dynamic InstantCMS pilot block |
| `news-timeline-01` | page | News Timeline 01 | KEEP | dynamic InstantCMS news preset block |
| `partners-team-01` | team | Команда 01 (карточки 3) | KEEP |  |
| `partners-team-02` | team | Команда 02 (список 6) | KEEP |  |
| `pricing-calculator-01` | pricing | Прайсы: калькулятор 01 | KEEP |  |
| `pricing-cards-01` | pricing | Прайсы — карточки (Classic) | KEEP |  |
| `pricing-table-01` | pricing | Прайсы — таблица (Classic) | KEEP |  |
| `products-catalog-07` | shop | Товары — Каталог (07) — Фото сверху + контент | KEEP | используется в клиентском проекте |
| `steps-magazine-01` | steps | Этапы Magazine 01 — Карточки | KEEP |  |
| `team-grid-01` | team | Team Grid 01 | KEEP | dynamic InstantCMS pilot block |
| `testimonials-magazine-01` | testimonials | Отзывы Magazine 01 — карточки с рейтингом | KEEP |  |
| `text-accent-01` | text | Акцентный текст — Нестандартная сетка | KEEP |  |

## Misc (9)

| BlockId | meta.category | Name | Status | Notes |
|---|---|---|---|---|
| `code-codepen-01` | code | Код — CodePen | KEEP |  |
| `code-embed-01` | code | Код — Вставка HTML/CSS/JS | KEEP |  |
| `code-inline-01` | code | Код — Inline вставка (без iframe) | KEEP |  |
| `code-widgets-01` | code | Код — Виджеты (2 колонки + пресеты) | KEEP |  |
| `design-block-01` | custom | Дизайн блок | KEEP | zero-block: отдельная система, не мигрируем |
| `divider-marquee-01` | custom | Драйвер — Марки (бегущий текст) | KEEP |  |
| `slider-coverflow-01` | sliders | Слайдер — Coverflow (01) | KEEP |  |
| `slider-splitreveal-01` | sliders | Слайдер — Split reveal (01) | KEEP |  |
| `test-sandbox-01` | custom | Test Sandbox 01 | KEEP |  |

