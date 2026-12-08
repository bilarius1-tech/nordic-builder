import fs from 'node:fs/promises'
import path from 'node:path'

function normalizeBool(value, fallback = false) {
  if (typeof value === 'boolean') return value
  const raw = String(value || '').trim().toLowerCase()
  if (raw === '1' || raw === 'true' || raw === 'yes') return true
  if (raw === '0' || raw === 'false' || raw === 'no') return false
  return fallback
}

async function readJson(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8')
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

function sortItems(items, sort) {
  const list = [...items]
  if (sort === 'manual') {
    list.sort((a, b) => Number(a?.manualOrder || 0) - Number(b?.manualOrder || 0))
    return list
  }
  if (sort === 'popular') {
    list.sort((a, b) => Number(b?.popularity || 0) - Number(a?.popularity || 0))
    return list
  }
  list.sort((a, b) => {
    const left = new Date(String(a?.publishedAt || '')).getTime() || 0
    const right = new Date(String(b?.publishedAt || '')).getTime() || 0
    return sort === 'date_asc' ? left - right : right - left
  })
  return list
}

function extractRemoteItems(payload) {
  if (Array.isArray(payload?.items)) return payload.items
  if (Array.isArray(payload?.list)) return payload.list
  if (Array.isArray(payload)) return payload
  return []
}

function normalizeRemoteItem(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = String(raw.id || raw.slug || '').trim()
  const title = String(raw.title || raw.name || '').trim()
  const url = String(raw.url || raw.href || (raw.slug ? `/${String(raw.slug).trim()}` : '')).trim()
  if (!id || !title || !url) return null
  return {
    id,
    title,
    excerpt: String(raw.excerpt || raw.summary || raw.description || '').trim(),
    image: String(raw.image || raw.cover || raw.photo || raw.image_url || '').trim(),
    url,
    publishedAt: String(raw.publishedAt || raw.date || raw.pubdate || raw.created_at || '').trim(),
    category: raw.category && typeof raw.category === 'object'
      ? {
          id: String(raw.category.id || raw.category.slug || '').trim(),
          label: String(raw.category.label || raw.category.title || raw.category.name || '').trim(),
          slug: String(raw.category.slug || '').trim() || undefined,
        }
      : undefined,
    badges: Array.isArray(raw.badges) ? raw.badges.map((value) => String(value || '').trim()).filter(Boolean) : [],
    extra: ['price', 'priceText', 'role', 'author', 'readingTime'].reduce((acc, key) => {
      if (raw[key] !== undefined && raw[key] !== '') acc[key] = raw[key]
      return acc
    }, {}),
  }
}

async function remoteRequest({ base, apiKey, timeoutMs, methodName, params }) {
  if (!base || !apiKey || !methodName) throw new Error('InstantCMS remote provider is not configured')
  const search = new URLSearchParams()
  search.set('api_key', apiKey)
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    search.set(key, String(value))
  })

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(`${base}/api/method/${encodeURIComponent(methodName)}?${search.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    const payload = await response.json().catch(() => ({}))
    if (payload?.error) {
      throw new Error(String(payload?.error?.error_msg || 'InstantCMS API error'))
    }
    return payload?.response ?? payload
  } finally {
    clearTimeout(timer)
  }
}

export function instantBuilderApiPlugin({ rootDir, env }) {
  const registryPath = path.resolve(rootDir, 'server/instant_builder/registry.json')
  const demoDataPath = path.resolve(rootDir, 'server/instant_builder/demo-data.json')
  const templateLayoutsPath = path.resolve(rootDir, 'server/instant_builder/template-layouts.json')

  const provider = String(env.NB_INSTANT_PROVIDER || env.VITE_INSTANT_PROVIDER || 'demo').trim() || 'demo'
  const remoteBase = String(env.NB_INSTANTCMS_API_BASE || env.VITE_INSTANTCMS_API_BASE || '').trim().replace(/\/+$/, '')
  const remoteApiKey = String(env.NB_INSTANTCMS_API_KEY || env.VITE_INSTANTCMS_API_KEY || '').trim()
  const timeoutMs = Number(env.NB_INSTANTCMS_API_TIMEOUT || 8000)

  const remoteMethods = {
    news: {
      query: String(env.NB_INSTANTCMS_NEWS_QUERY_METHOD || '').trim(),
      categories: String(env.NB_INSTANTCMS_NEWS_CATEGORIES_METHOD || '').trim(),
    },
    articles: {
      query: String(env.NB_INSTANTCMS_ARTICLES_QUERY_METHOD || '').trim(),
      categories: String(env.NB_INSTANTCMS_ARTICLES_CATEGORIES_METHOD || '').trim(),
    },
    catalog: {
      query: String(env.NB_INSTANTCMS_CATALOG_QUERY_METHOD || '').trim(),
      categories: String(env.NB_INSTANTCMS_CATALOG_CATEGORIES_METHOD || '').trim(),
    },
    team: {
      query: String(env.NB_INSTANTCMS_TEAM_QUERY_METHOD || '').trim(),
      categories: String(env.NB_INSTANTCMS_TEAM_CATEGORIES_METHOD || '').trim(),
    },
  }

  function resolveContentTypeMethod(contentTypeId, kind) {
    const contentTypeKey = String(contentTypeId || '').trim()
    if (!contentTypeKey) return ''
    if (kind === 'query') return `content.get_items.${contentTypeKey}`
    if (kind === 'categories') return `content.get_categories.${contentTypeKey}`
    return ''
  }

  function resolveRemoteMethod(entityType, contentTypeId, kind) {
    return resolveContentTypeMethod(contentTypeId, kind) || String(remoteMethods?.[entityType]?.[kind] || '').trim()
  }

  function contentModelForEntityType(entityType) {
    const value = String(entityType || '').trim()
    if (value === 'articles') return 'article'
    if (value === 'team') return 'person'
    return value || 'news'
  }

  function legacySchemaPresetForBlockType(blockType) {
    const value = String(blockType || '').trim()
    if (value === 'news-grid-01') return 'news_grid'
    if (value === 'news-featured-01') return 'news_featured'
    if (value === 'news-timeline-01') return 'news_timeline'
    if (value === 'news-compact-01') return 'news_compact'
    if (value === 'articles-list-01') return 'articles_list'
    if (value === 'catalog-cards-01') return 'catalog_cards'
    if (value === 'team-grid-01') return 'team_grid'
    return 'news_grid'
  }

  async function loadRegistry() {
    const registry = await readJson(registryPath)
    return Array.isArray(registry?.sources) ? registry.sources : []
  }

  async function loadDemoItems() {
    const payload = await readJson(demoDataPath)
    return Array.isArray(payload?.items) ? payload.items : []
  }

  async function loadTemplateLayouts() {
    const payload = await readJson(templateLayoutsPath)
    return Array.isArray(payload?.templates) ? payload.templates : []
  }

  async function writeTemplateLayouts(templates) {
    const payload = { templates: Array.isArray(templates) ? templates : [] }
    await fs.writeFile(templateLayoutsPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
  }

  function normalizeTemplateComponent(component) {
    const type = String(component?.type || 'source').trim() || 'source'
    if (type === 'schema_block') {
      const entityType = String(component?.entityType || 'news').trim() || 'news'
      return {
        type: 'schema_block',
        title: String(component?.title || '').trim(),
        blockType: String(component?.blockType || '').trim(),
        schemaKind: String(component?.schemaKind || 'collection').trim() || 'collection',
        preset: String(component?.preset || '').trim(),
        contentModel: String(component?.contentModel || contentModelForEntityType(entityType)).trim() || contentModelForEntityType(entityType),
        entityType,
        contentTypeId: String(component?.contentTypeId || component?.entityType || 'news').trim() || 'news',
        categoryId: String(component?.categoryId || '').trim(),
        limit: Number(component?.limit || 3) || 3,
        sort: String(component?.sort || 'date_desc').trim() || 'date_desc',
        view: String(component?.view || 'cards').trim() || 'cards',
        featuredOnly: normalizeBool(component?.featuredOnly, false),
        settings: component?.settings && typeof component.settings === 'object' ? component.settings : {},
      }
    }
    if (type === 'builder_block') {
      const entityType = String(component?.entityType || 'news').trim() || 'news'
      return {
        type: 'schema_block',
        title: String(component?.title || '').trim(),
        blockType: String(component?.blockType || '').trim(),
        schemaKind: 'collection',
        preset: legacySchemaPresetForBlockType(component?.blockType),
        contentModel: contentModelForEntityType(entityType),
        entityType,
        contentTypeId: String(component?.contentTypeId || component?.entityType || 'news').trim() || 'news',
        categoryId: String(component?.categoryId || '').trim(),
        limit: Number(component?.limit || 3) || 3,
        sort: String(component?.sort || 'date_desc').trim() || 'date_desc',
        view: String(component?.view || 'cards').trim() || 'cards',
        featuredOnly: normalizeBool(component?.featuredOnly, false),
        settings: component?.settings && typeof component.settings === 'object' ? component.settings : {},
      }
    }
    if (type !== 'source') {
      return {
        type,
        title: String(component?.title || '').trim(),
      }
    }

    return {
      type: 'source',
      title: String(component?.title || '').trim(),
      entityType: String(component?.entityType || 'news').trim() || 'news',
      contentTypeId: String(component?.contentTypeId || component?.entityType || 'news').trim() || 'news',
      categoryId: String(component?.categoryId || '').trim(),
      limit: Number(component?.limit || 3) || 3,
      sort: String(component?.sort || 'date_desc').trim() || 'date_desc',
      view: String(component?.view || 'cards').trim() || 'cards',
      featuredOnly: normalizeBool(component?.featuredOnly, false),
    }
  }

  function normalizeTemplateLayout(layout, templateKey) {
    return {
      templateKey: String(templateKey || layout?.templateKey || '').trim(),
      updatedAt: String(layout?.updatedAt || '').trim() || new Date().toISOString(),
      slots: Array.isArray(layout?.slots)
        ? layout.slots.map((slot) => ({
            key: String(slot?.key || '').trim(),
            components: Array.isArray(slot?.components) ? slot.components.map(normalizeTemplateComponent) : [],
          }))
        : [],
    }
  }

  async function buildTemplateCatalog() {
    const sources = await loadRegistry()
    const templateSchema = await readJson(path.resolve(rootDir, 'instantcms-packages/instant_builder/package/system/controllers/instant_builder/data/template-schema.json'))
    const layouts = await loadTemplateLayouts()
    const layoutsMap = new Map(layouts.map((entry) => [String(entry?.templateKey || '').trim(), normalizeTemplateLayout(entry)]))
    const templates = Array.isArray(templateSchema?.templates) ? templateSchema.templates : []

    return templates.map((template) => {
      const templateKey = String(template?.key || '').trim()
      const layout = layoutsMap.get(templateKey)
      const slotMap = new Map(
        Array.isArray(layout?.slots)
          ? layout.slots.map((slot) => [String(slot?.key || '').trim(), slot])
          : [],
      )

      return {
        key: templateKey,
        title: String(template?.title || templateKey).trim(),
        updatedAt: String(layout?.updatedAt || '').trim(),
        slots: Array.isArray(template?.slots)
          ? template.slots.map((slot) => {
              const slotKey = String(slot?.key || '').trim()
              const saved = slotMap.get(slotKey)
              const components = Array.isArray(saved?.components) ? saved.components : []
              return {
                key: slotKey,
                label: String(slot?.label || slotKey).trim(),
                allowedWidgets: Array.isArray(slot?.allowedWidgets) ? slot.allowedWidgets : ['source', 'template_slot'],
                components,
                componentsCount: components.length,
              }
            })
          : [],
      }
    })
  }

  async function listCategories(entityType, contentTypeId) {
    const registry = await loadRegistry()
    const source = registry.find((entry) => String(entry?.entityType || '').trim() === entityType)
    const baseCategories = Array.isArray(source?.categories) ? source.categories : []

    const currentProvider = provider === 'instant_json_api' && remoteBase && remoteApiKey ? 'instant_json_api' : 'demo'
    const methodName = resolveRemoteMethod(entityType, contentTypeId, 'categories')
    if (currentProvider === 'instant_json_api' && methodName) {
      const payload = await remoteRequest({
        base: remoteBase,
        apiKey: remoteApiKey,
        timeoutMs: Number.isFinite(timeoutMs) ? timeoutMs : 8000,
        methodName,
        params: {
          content_type_id: contentTypeId,
          contentTypeId: contentTypeId,
        },
      })
      const items = extractRemoteItems(payload)
      const normalized = items
        .map((item) => {
          const id = String(item?.id || item?.slug || '').trim()
          const label = String(item?.label || item?.title || item?.name || '').trim()
          if (!id || !label) return null
          return {
            id,
            label,
            entityType,
            contentTypeId: contentTypeId || undefined,
          }
        })
        .filter(Boolean)
      if (normalized.length > 0) return normalized
    }

    return baseCategories.filter((entry) => {
      if (contentTypeId && entry?.contentTypeId && String(entry.contentTypeId) !== contentTypeId) return false
      return true
    })
  }

  async function queryItems(body) {
    const entityType = String(body?.entityType || '').trim()
    const contentTypeId = String(body?.contentTypeId || '').trim()
    const currentProvider = provider === 'instant_json_api' && remoteBase && remoteApiKey ? 'instant_json_api' : 'demo'
    const methodName = resolveRemoteMethod(entityType, contentTypeId, 'query')

    if (currentProvider === 'instant_json_api' && methodName) {
      const categoryIds = Array.isArray(body?.categoryIds) ? body.categoryIds.map((value) => String(value || '').trim()).filter(Boolean) : []
      const payload = await remoteRequest({
        base: remoteBase,
        apiKey: remoteApiKey,
        timeoutMs: Number.isFinite(timeoutMs) ? timeoutMs : 8000,
        methodName,
        params: {
          content_type_id: contentTypeId,
          contentTypeId: contentTypeId,
          category_id: categoryIds[0] || '',
          category_ids: categoryIds.join(','),
          limit: body?.limit || '',
          per_page: body?.limit || '',
          sort: body?.sort || '',
          featured_only: body?.featuredOnly ? 1 : 0,
          featuredOnly: body?.featuredOnly ? 1 : 0,
          ...(body?.filters && typeof body.filters === 'object' ? body.filters : {}),
        },
      })
      const normalizedItems = extractRemoteItems(payload).map(normalizeRemoteItem).filter(Boolean)
      return {
        provider: currentProvider,
        items: normalizedItems,
        total: Number(payload?.total || normalizedItems.length),
      }
    }

    const demoItems = await loadDemoItems()
    const filtered = demoItems.filter((item) => {
      if (String(item?.entityType || '').trim() !== entityType) return false
      if (body?.contentTypeId && String(item?.contentTypeId || '').trim() !== String(body.contentTypeId).trim()) return false
      if (body?.featuredOnly && !normalizeBool(item?.featured, false)) return false
      const categoryIds = Array.isArray(body?.categoryIds) ? body.categoryIds.map((value) => String(value || '').trim()).filter(Boolean) : []
      if (categoryIds.length > 0 && !categoryIds.includes(String(item?.categoryId || '').trim())) return false
      return true
    })

    const sorted = sortItems(filtered, String(body?.sort || 'date_desc').trim() || 'date_desc')
    const total = sorted.length
    const limit = Number(body?.limit || 0)
    const items = (limit > 0 ? sorted.slice(0, limit) : sorted).map((item) => ({
      id: String(item?.id || '').trim(),
      title: String(item?.title || '').trim(),
      excerpt: String(item?.excerpt || '').trim(),
      image: String(item?.image || '').trim(),
      url: String(item?.url || '').trim(),
      publishedAt: String(item?.publishedAt || '').trim(),
      category: item?.category || undefined,
      badges: Array.isArray(item?.badges) ? item.badges : [],
      extra: item?.extra || {},
    }))

    return {
      provider: currentProvider,
      items,
      total,
    }
  }

  return {
    name: 'nb-instant-builder-api',
    configureServer(server) {
      server.middlewares.use('/api/instant-builder', async (req, res, next) => {
        try {
          const pathname = String(req.url || '').split('?')[0]
          const url = new URL(req.url || '/', 'http://localhost')
          const sources = await loadRegistry()
          const currentProvider = provider === 'instant_json_api' && remoteBase && remoteApiKey ? 'instant_json_api' : 'demo'

          if (pathname === '/definitions') {
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ ok: true, provider: currentProvider, sources }))
            return
          }

          if (pathname === '/content-types') {
            const items = sources.flatMap((source) => (Array.isArray(source?.contentTypes) ? source.contentTypes : []))
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ ok: true, provider: currentProvider, items }))
            return
          }

          if (pathname === '/categories') {
            const entityType = String(url.searchParams.get('entityType') || '').trim()
            if (!entityType) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              res.end(JSON.stringify({ ok: false, error: 'The entityType parameter is required.' }))
              return
            }
            const contentTypeId = String(url.searchParams.get('contentTypeId') || '').trim()
            const items = await listCategories(entityType, contentTypeId)
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ ok: true, provider: currentProvider, items }))
            return
          }

          if (pathname === '/query' && String(req.method || 'GET').toUpperCase() === 'POST') {
            const chunks = []
            for await (const chunk of req) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
            }
            const body = chunks.length > 0 ? JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') : {}
            if (!body?.entityType) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              res.end(JSON.stringify({ ok: false, error: 'The entityType field is required.' }))
              return
            }
            const result = await queryItems(body)
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ ok: true, provider: result.provider, items: result.items, total: result.total }))
            return
          }

          if (pathname === '/template-layouts') {
            const templates = await buildTemplateCatalog()
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ ok: true, templates }))
            return
          }

          if (pathname === '/template-layout-save' && String(req.method || 'GET').toUpperCase() === 'POST') {
            const chunks = []
            for await (const chunk of req) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
            }
            const body = chunks.length > 0 ? JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') : {}
            const templateKey = String(body?.templateKey || '').trim()
            if (!templateKey) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              res.end(JSON.stringify({ ok: false, error: 'templateKey is required.' }))
              return
            }

            const layout = normalizeTemplateLayout(body?.layout || {}, templateKey)
            const current = await loadTemplateLayouts()
            const next = current.filter((entry) => String(entry?.templateKey || '').trim() !== templateKey)
            next.push(layout)
            await writeTemplateLayouts(next)

            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ ok: true, template: layout, templates: await buildTemplateCatalog() }))
            return
          }
        } catch (error) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : 'Instant builder API failed.' }))
          return
        }

        next()
      })
    },
  }
}
