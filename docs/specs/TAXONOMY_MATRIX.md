# Матрица таксономии для 300+ блоков и шаблонов (v1)

Цель: чтобы библиотека из 300+ блоков и маркетплейс шаблонов оставались **находимыми**.

Три уровня:
1) **Category** — навигационный раздел (уже есть `BlockCategory`).
2) **Tags** — короткие маркеры для поиска/фильтра.
3) **Segments** — продуктовые “витрины” (подборки), одинаково применимы к блокам и шаблонам.

---

## 1) Categories (блоки)

Это ваш текущий список `BlockCategory` (стабильный):
- hero, menu, about, advantages, features, grids, steps, team, partners, testimonials,
  text, page, gallery, sliders, media, code, shop, pricing, divider, form, faq, contacts, footer, custom

Правило:
- Категория — ровно одна.
- Если блок мульти-доменный (например, hero+form), категория выбирается по **главной цели** блока.

---

## 2) Tags (общие для блоков и шаблонов)

### 2.1 Layout-теги (композиция)
- `split`
- `centered`
- `fullscreen`
- `grid`
- `masonry`
- `carousel`
- `sticky`
- `timeline`
- `bento`
- `cards`
- `tabs`
- `accordion`

### 2.2 Content-теги (типы контента)
- `richtext`
- `list`
- `table`
- `kpi`
- `logos`
- `testimonials`
- `gallery`

### 2.3 Media-теги
- `image`
- `video`
- `background-video`
- `icons`

### 2.4 Conversion/CTA
- `cta`
- `lead-form`
- `pricing`
- `calculator`

### 2.5 Commerce
- `catalog`
- `product-card`
- `cart`

### 2.6 SEO/Content platform
- `seo`
- `blog`
- `toc`
- `policy`

### 2.7 Design-language
- `magazine`
- `swiss`
- `minimal`

Правила к тегам:
- 0–8 тегов на блок/шаблон.
- Теги — короткие, без пробелов, в kebab-case.
- Не плодим “синонимы”: если есть `carousel`, не добавляем `slider` как тег.

---

## 3) Segments (витрины)

Сегмент — это “кто покупает/использует” (или “что строим”).
Сегменты применяются к шаблонам обязательно, к блокам — опционально (через подборки).

### Базовый набор сегментов (старт для маркетплейса)
- `landing` — одностраничники
- `company` — корпоративные сайты
- `portfolio` — портфолио/витрина работ
- `services` — услуги (юристы, ремонт, медицина, консалтинг)
- `restaurant` — рестораны/кафе
- `real-estate` — недвижимость
- `education` — школы/курсы
- `event` — мероприятия
- `ecommerce` — магазины
- `saas` — IT/продукты
- `blog` — медиа/статьи

Правило:
- У шаблона должен быть ровно 1 основной сегмент.
- Доп. сегменты (если нужно) выражаются тегами.

---

## 4) Industries (опциональный слой)

Для точного попадания “под нишу” (в шаблонах):
- `construction`
- `beauty`
- `law`
- `medical`
- `it`
- `fitness`
- `travel`
- `auto`

Не делаем индустрии обязательными, чтобы не раздуть каталог.

---

## 5) Применение к 300+ блокам

Практика, чтобы не утонуть:
- Category — обязателен и уже работает.
- Tags — обязательны только для `qualityGate: 'new'` блоков.
- Segments — не вешаем на каждый блок; делаем **подборки** (curated collections) на стороне UI/каталога.

Подборка = список blockIds + описание (можно хранить в `admin-state` или отдельном json).

---

## 6) Применение к шаблонам

Для каждого шаблона MUST:
- segment
- 6–12 tags
- 0–3 industries
- requirements.blockIds
- requirements.features
