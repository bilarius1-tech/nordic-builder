# Instant Builder Registry

Слой `server/instant_builder` — это server-side registry и provider-bridge для CMS-aware блоков.

## Что здесь есть

- `registry.json` — нативный registry источников данных для builder
- `demo-data.json` — live demo dataset для локального режима
- `lib.php` — общие функции для endpoint-слоя

## Endpoint-слой

В проекте публикуются endpoints:

- `/api/instant-builder/definitions`
- `/api/instant-builder/content-types`
- `/api/instant-builder/categories`
- `/api/instant-builder/query`

Во время `vite dev` те же URL обслуживаются middleware из `scripts/vite-instant-builder-api.mjs`.

## Режимы provider

### 1. `demo`

Режим по умолчанию для этого репозитория.
Данные берутся из `demo-data.json`, поэтому dynamic blocks работают без fallback даже локально.

### 2. `instant_json_api`

Режим для реального сайта на InstantCMS. Серверный слой будет проксировать и нормализовать ответы InstantCMS JSON API.

Нужные env-переменные:

- `NB_INSTANT_PROVIDER=instant_json_api`
- `NB_INSTANTCMS_API_BASE=https://example.com`
- `NB_INSTANTCMS_API_KEY=your_key`

Для каждой сущности можно задать методы InstantCMS:

- `NB_INSTANTCMS_NEWS_QUERY_METHOD`
- `NB_INSTANTCMS_NEWS_CATEGORIES_METHOD`
- `NB_INSTANTCMS_ARTICLES_QUERY_METHOD`
- `NB_INSTANTCMS_ARTICLES_CATEGORIES_METHOD`
- `NB_INSTANTCMS_CATALOG_QUERY_METHOD`
- `NB_INSTANTCMS_CATALOG_CATEGORIES_METHOD`
- `NB_INSTANTCMS_TEAM_QUERY_METHOD`
- `NB_INSTANTCMS_TEAM_CATEGORIES_METHOD`

Пример:

```env
NB_INSTANT_PROVIDER=instant_json_api
NB_INSTANTCMS_API_BASE=https://site.example
NB_INSTANTCMS_API_KEY=secret_api_key
NB_INSTANTCMS_NEWS_QUERY_METHOD=content.get_items.news
NB_INSTANTCMS_NEWS_CATEGORIES_METHOD=content.get_categories.news
NB_INSTANTCMS_ARTICLES_QUERY_METHOD=content.get_items.articles
NB_INSTANTCMS_ARTICLES_CATEGORIES_METHOD=content.get_categories.articles
```

## Как добавлять новую сущность

1. Добавить source definition в `registry.json`
2. Добавить demo-данные в `demo-data.json`
3. При необходимости добавить новый block preset и mapping preset на фронте
4. Для production указать соответствующие InstantCMS API methods через env
