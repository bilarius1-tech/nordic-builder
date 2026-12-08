# Аудит блоков: Editable foundation (автоотчёт)

Дата: 2026-03-02

Что проверяем (быстрые эвристики по Editor.tsx):
- Есть ли `<EditableText>`
- Есть ли `miniToolbar` (для on-canvas форматирования)
- Есть ли якоря `data-nb-override-key` / `dataNbOverrideKey`
- Нет ли raw `contentEditable=` (должны использоваться общие компоненты)

Примечание: это не «идеальная» проверка (не гарантирует, что *весь* текст в блоке покрыт), но хорошо ловит несоответствия быстро.

## Сводка

- Всего блоков: 46
- Ок по фундаменту (эвристика): 35
- Требуют внимания: 11

## Таблица

| BlockId | EditableText | miniToolbar | override key | no raw contentEditable | Notes |
|---|---:|---:|---:|---:|---|
| about-photo-text-01 | ✅ | ✅ | ✅ | ✅ |  |
| advantages-magazine-01 | ✅ | ✅ | ✅ | ✅ |  |
| advantages-magazine-11 | ✅ | ✅ | ✅ | ✅ |  |
| code-codepen-01 | ❌ | ❌ | ❌ | ✅ | Нет EditableText; Нет якорей data-nb-override-key |
| code-embed-01 | ❌ | ❌ | ❌ | ✅ | Нет EditableText; Нет якорей data-nb-override-key |
| code-inline-01 | ❌ | ❌ | ❌ | ✅ | Нет EditableText; Нет якорей data-nb-override-key |
| code-widgets-01 | ❌ | ❌ | ❌ | ✅ | Нет EditableText; Нет якорей data-nb-override-key |
| contacts-magazine-01 | ❌ | ❌ | ❌ | ✅ | Нет EditableText; Нет якорей data-nb-override-key |
| contacts-magazine-02 | ❌ | ❌ | ❌ | ✅ | Нет EditableText; Нет якорей data-nb-override-key |
| design-block-01 | ✅ | ✅ | ✅ | ✅ |  |
| divider-marquee-01 | ✅ | ✅ | ✅ | ✅ |  |
| estimate-calculator-01 | ✅ | ✅ | ✅ | ✅ |  |
| faq-accordion-01 | ✅ | ✅ | ✅ | ✅ |  |
| faq-magazine-01 | ✅ | ✅ | ✅ | ✅ |  |
| faq-magazine-05 | ✅ | ✅ | ✅ | ✅ |  |
| footer-magazine-01 | ✅ | ✅ | ✅ | ✅ |  |
| footer-magazine-03 | ✅ | ✅ | ✅ | ✅ |  |
| form-project-01 | ✅ | ✅ | ✅ | ✅ |  |
| gallery-magazine-02 | ❌ | ❌ | ❌ | ✅ | Нет EditableText; Нет якорей data-nb-override-key |
| gallery-magazine-04 | ❌ | ❌ | ❌ | ✅ | Нет EditableText; Нет якорей data-nb-override-key |
| grids-bento-01 | ❌ | ❌ | ❌ | ✅ | Нет EditableText; Нет якорей data-nb-override-key |
| hero-cover-04 | ✅ | ✅ | ✅ | ✅ |  |
| hero-magazine-01 | ✅ | ✅ | ✅ | ✅ |  |
| hero-reference-01 | ✅ | ✅ | ✅ | ✅ |  |
| hero-split-illustration-01 | ✅ | ✅ | ✅ | ✅ |  |
| hero-split-image-01 | ✅ | ✅ | ✅ | ✅ |  |
| hero-video-01 | ✅ | ✅ | ✅ | ✅ |  |
| media-video-grid-01 | ✅ | ✅ | ✅ | ✅ |  |
| media-video-spotlight-01 | ✅ | ✅ | ✅ | ✅ |  |
| media-video-stories-01 | ✅ | ✅ | ✅ | ✅ |  |
| menu-magazine-01 | ❌ | ❌ | ❌ | ✅ | Нет EditableText; Нет якорей data-nb-override-key |
| menu-magazine-02 | ✅ | ✅ | ✅ | ✅ |  |
| page-article-toc-01 | ✅ | ✅ | ✅ | ✅ |  |
| page-policy-01 | ✅ | ✅ | ✅ | ✅ |  |
| partners-team-01 | ✅ | ✅ | ✅ | ✅ |  |
| partners-team-02 | ✅ | ✅ | ✅ | ✅ |  |
| pricing-calculator-01 | ✅ | ✅ | ✅ | ✅ |  |
| pricing-cards-01 | ✅ | ✅ | ✅ | ✅ |  |
| pricing-table-01 | ✅ | ✅ | ✅ | ✅ |  |
| products-catalog-07 | ✅ | ✅ | ✅ | ✅ |  |
| slider-coverflow-01 | ✅ | ✅ | ✅ | ✅ |  |
| slider-splitreveal-01 | ✅ | ✅ | ✅ | ✅ |  |
| steps-magazine-01 | ❌ | ❌ | ❌ | ✅ | Нет EditableText; Нет якорей data-nb-override-key |
| test-sandbox-01 | ✅ | ✅ | ✅ | ✅ |  |
| testimonials-magazine-01 | ✅ | ✅ | ✅ | ✅ |  |
| text-accent-01 | ✅ | ✅ | ✅ | ✅ |  |
