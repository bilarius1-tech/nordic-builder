# Спецификация: BlockMeta и TemplateManifest (v1)

Цель: единый контракт метаданных для (а) библиотеки блоков (300+) и (б) маркетплейса шаблонов.

Документ описывает **обязательные поля** (MUST) и **рекомендуемые поля** (SHOULD). Это намеренно «тонкий» контракт: он должен быть стабильным и подходить как для локального режима, так и для будущего API.

---

## 1) BlockMeta (MUST)

`BlockMeta` — минимальные сведения о блоке для:
- списка/поиска/фильтра в библиотеке;
- маркетплейса (каталог, лицензии/платность);
- аналитики/совместимости;
- генерации превью (fallback пути).

### Обязательные поля

- `id: string`
  - **глобально уникальный** идентификатор
  - **должен совпадать** с именем папки блока: `frontend/src/blocks/<id>`

- `name: string`
  - человекочитаемое название (RU допускается)

- `category: BlockCategory`
  - основная категория (для навигации по библиотеке)

- `description: string`
  - короткое описание (1–2 строки)

- `version: string`
  - semver-подобная строка (`1.0.0`)
  - используется для отображения и будущей совместимости

- `premium: boolean`
  - признак платности/премиальности
  - источник истины для UI-гейтинга (вместе с entitlements)

### Обязательная семантика

- `preview` (если отсутствует) должен иметь **детерминированный fallback**:
  - `/screenshots/<id>.jpg`

- `premium` НЕ означает автоматически «скрыть блок».
  - UI может показать карточку, но заблокировать добавление/экспорт.

---

## 2) BlockMeta (SHOULD)

- `tags?: string[]`
  - для поиска и уточняющих фильтров

- `preview?: string`
  - путь к изображению превью (jpg/png/webp)

- `badges?: { isNew?: boolean; isPopular?: boolean; isPaid?: boolean }`
  - (если нужно) переносим admin-driven флаги из «плоских» полей

- `qualityGate?: 'new' | 'legacy'`
  - позволяет усиливать guardrails для новых блоков без ломания старых

- `capabilities?: string[]`
  - декларативные флаги поведения блока (см. ниже)

- `minBuilderVersion?: string`
  - минимальная версия билдера, на которой блок гарантированно работает

### Рекомендуемый набор capabilities (стартовый)

- `exportSafe`
- `needsAssets`
- `hasVideo`
- `hasForm`
- `hasRichText`
- `hasExternalLinks`
- `hasAnimation`

Примечание: capabilities не должны быть «про реализацию», только про продуктовые свойства.

---

## 3) TemplateManifest (MUST)

`TemplateManifest` — контракт карточки шаблона в маркетплейсе.

Шаблон = (а) архив проекта `.nordic.zip` + (б) манифест.

### Обязательные поля

- `id: string`
  - уникальный id шаблона (например `landing-studio-01`)

- `title: string`
  - название для витрины

- `description: string`
  - краткое описание

- `version: string`
  - версия шаблона (для обновлений)

- `builderCompat: { min: string; max?: string }`
  - диапазон совместимости с версиями конструктора

- `entry: { kind: 'nordicZip'; path: string }`
  - где лежит архив (локально/на CDN/на сервере — пока просто path)

- `preview: { cover: string; gallery?: string[] }`
  - `cover` — обязательная обложка
  - `gallery` — опциональные скриншоты

- `taxonomy: { segment: string; industries?: string[]; tags?: string[] }`
  - сегмент обязателен (см. матрицу)

- `requirements: { blockIds: string[]; features?: string[] }`
  - `blockIds` — список используемых блоков (для проверки наличия в сборке)
  - `features` — опционально: `blog`, `forms`, `shop`, `video` и т.п.

- `licensing: { isPremium: boolean; access: 'free' | 'pro' | 'oneTime' }`
  - базовый gating

---

## 4) TemplateManifest (SHOULD)

- `author?: { name: string; url?: string }`
- `updatedAt?: string` (ISO)
- `locale?: 'ru' | 'en' | string`
- `pages?: Array<{ slug: string; title: string; isHome?: boolean }>`
- `seo?: { title?: string; description?: string }`
- `demo?: { url?: string }`

---

## 5) Источники истины (важно)

- Для BlockMeta источником истины должен быть **генератор** (или файл меты блока), чтобы UI не зависел от импорта всех блоков.
- Для TemplateManifest источником истины должен быть **каталог** (`templates/index.json`) + файлы шаблонов.

---

## 6) Принципы совместимости

- `id` неизменяем.
- Любое изменение schema/data, ломающее старые проекты — требует миграции и bump `builderCompat.min`.
- Любой premium gating должен быть декларативным в манифесте/мете, а не «зашит» в UI.
