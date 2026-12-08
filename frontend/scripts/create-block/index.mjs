#!/usr/bin/env node

import inquirer from 'inquirer'
import chalk from 'chalk'
import ora from 'ora'
import fs from 'fs-extra'
import path from 'path'
import { fileURLToPath } from 'url'
import Handlebars from 'handlebars'
import { execSync } from 'node:child_process'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Регистрация partials
const partialsDir = path.join(__dirname, 'partials')
const partials = fs.readdirSync(partialsDir)
partials.forEach(file => {
  const name = file.replace('.hbs', '')
  const content = fs.readFileSync(path.join(partialsDir, file), 'utf-8')
  Handlebars.registerPartial(name, content)
})

console.log(chalk.cyan.bold('\n🎨 Nordic Builder - Генератор блоков\n'))

const ALLOW_NEW_CATEGORY = process.argv.includes('--allow-new-category') || process.env.NB_ALLOW_NEW_CATEGORY === '1'

const TEMPLATE_CHOICES = [
  { name: '🎯 Hero (обложка)', value: 'hero' },
  { name: '🧩 Cards (карточки + список/repeater)', value: 'cards' },
  { name: '📝 Text (текстовая секция)', value: 'text' },
]

const TEMPLATE_VALUES = TEMPLATE_CHOICES.map((t) => t.value)

const IMAGE_POOLS = {
  content: [
    '/fotos/1.jpg',
    '/fotos/2.jpg',
    '/fotos/3.jpg',
    '/fotos/4.jpg',
    '/fotos/5.jpg',
    '/fotos/6.jpg',
    '/fotos/7.jpg',
    '/fotos/8.jpg',
    '/fotos/9.jpg',
    '/fotos/10.jpg',
  ],
  team: [
    '/fotos/our-team-01.jpg',
    '/fotos/our-team-02.jpg',
    '/fotos/our-team-03.jpg',
    '/fotos/our-team-04.jpg',
    '/fotos/our-team-05.jpg',
    '/fotos/our-team-06.jpg',
  ],
  logos: [
    '/fotos/placement-logos-01.svg',
    '/fotos/placement-logos-02.svg',
    '/fotos/placement-logos-03.svg',
    '/fotos/placement-logos-04.svg',
    '/fotos/placement-logos-05.svg',
  ],
  persona: [
    '/human1.png',
    '/human2.png',
    '/human3.png',
    '/human4.png',
    '/human5.png',
  ],
  abstract: [
    '/fotos/covers/cover-01.png',
    '/fotos/covers/cover-02.png',
    '/fotos/covers/cover-03.png',
    '/fotos/covers/cover-04.png',
    '/fotos/covers/cover-05.png',
  ],
}

const ALT_BY_POOL = {
  content: 'Контентное изображение',
  team: 'Фото участника команды',
  logos: 'Логотип компании',
  persona: 'Портрет персоны',
  abstract: 'Абстрактный фон',
}

function hashString(s) {
  const v = String(s || '')
  let h = 0
  for (let i = 0; i < v.length; i++) {
    h = (h * 31 + v.charCodeAt(i)) >>> 0
  }
  return h
}

function pickRandom(arr) {
  if (!Array.isArray(arr) || !arr.length) return ''
  return arr[Math.floor(Math.random() * arr.length)]
}

function pickStableByKey(arr, key) {
  if (!Array.isArray(arr) || !arr.length) return ''
  const idx = hashString(key) % arr.length
  return arr[idx]
}

function inferMediaPool({ blockId, category, template }) {
  const id = String(blockId || '').toLowerCase()
  const cat = String(category || '').toLowerCase()
  const tpl = String(template || '').toLowerCase()

  if (/(logo|logos|brand|client|placement|sponsor|partners-logos)/.test(id) || cat === 'clients' || cat === 'brands') {
    return 'logos'
  }
  if (/(team|partner|staff|author|people|member|avatar)/.test(id) || cat === 'team' || cat === 'about') {
    return 'team'
  }
  if (/(persona|human|portrait|speaker|founder)/.test(id)) {
    return 'persona'
  }
  if (/(cover|abstract|gradient|shape|texture)/.test(id)) {
    return 'abstract'
  }
  if (cat === 'hero' && /(hero|persona|portrait|human)/.test(id)) {
    return 'persona'
  }
  if (cat === 'hero' && /(cover|abstract)/.test(id)) {
    return 'abstract'
  }
  if (tpl === 'hero' && /(persona|portrait|human)/.test(id)) {
    return 'persona'
  }

  return 'content'
}

function buildDefaultMediaValues({ blockId, category, template }) {
  const poolKey = inferMediaPool({ blockId, category, template })
  const pool = IMAGE_POOLS[poolKey] || IMAGE_POOLS.content

  const mediaImageDefault = poolKey === 'content'
    ? pickRandom(pool)
    : pickStableByKey(pool, blockId)

  return {
    mediaPoolKey: poolKey,
    mediaImageDefault,
    mediaImageAltDefault: ALT_BY_POOL[poolKey] || ALT_BY_POOL.content,
  }
}

const BLOCK_CATEGORIES_PATH = path.join(__dirname, '../../src/core/blockCategories.ts')
const OVERRIDES_REGISTRY_PATH = path.join(__dirname, '../../src/overrides/blockOverridesRegistry.ts')

function loadCategoriesFromRegistryTs(categoriesPath) {
  const src = fs.readFileSync(categoriesPath, 'utf8')

  // Heuristic parsing of TS array items.
  // Expected shape: { id: 'hero', name: 'Обложки', emoji: '🎯', faIcon: 'fa-flag' },
  const re = /\{\s*id:\s*'([^']+)'\s*,\s*name:\s*'([^']+)'\s*,\s*emoji:\s*'([^']+)'\s*,\s*faIcon:\s*'([^']+)'\s*\}/g
  const out = []
  let m
  while ((m = re.exec(src)) !== null) {
    out.push({ id: m[1], name: m[2], emoji: m[3], faIcon: m[4] })
  }

  if (!out.length) {
    throw new Error(`Не удалось прочитать категории из ${categoriesPath} (проверьте формат BASE_BLOCK_CATEGORIES).`)
  }

  return out
}

const CATEGORY_CHOICES = loadCategoriesFromRegistryTs(BLOCK_CATEGORIES_PATH).map((c) => ({
  name: `${c.emoji} ${c.name} (${c.id})`,
  value: c.id,
}))

if (ALLOW_NEW_CATEGORY) {
  CATEGORY_CHOICES.push({ name: '➕ Новая категория…', value: '__new__' })
}

const CATEGORY_VALUES = CATEGORY_CHOICES.map((c) => c.value).filter((v) => v !== '__new__')

function readArgValue(argv, name) {
  const key = `--${name}`
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === key) return argv[i + 1]
    if (typeof a === 'string' && a.startsWith(key + '=')) return a.slice((key + '=').length)
  }
  return undefined
}

function hasArg(argv, name) {
  const key = `--${name}`
  return argv.includes(key) || argv.some((a) => typeof a === 'string' && a.startsWith(key + '='))
}

function parseNonInteractiveArgs(argv) {
  const rawElements = readArgValue(argv, 'elements')
  const elements = rawElements
    ? String(rawElements)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined

  const regenRegistry = hasArg(argv, 'no-regenRegistry')
    ? false
    : hasArg(argv, 'regenRegistry')
      ? true
      : undefined

  return {
    nonInteractive: hasArg(argv, 'non-interactive') || hasArg(argv, 'nonInteractive'),
    blockId: readArgValue(argv, 'blockId') ?? readArgValue(argv, 'id'),
    blockName: readArgValue(argv, 'blockName') ?? readArgValue(argv, 'name'),
    category: readArgValue(argv, 'category'),
    template: readArgValue(argv, 'template'),
    icon: readArgValue(argv, 'icon'),
    description: readArgValue(argv, 'description'),
    elements,
    regenRegistry,
  }
}

function inferCategoryFromBlockId(blockId) {
  const prefix = String(blockId || '').trim().split('-')[0]
  if (!prefix) return undefined
  // legacy alias: products-* blocks live in 'shop'
  if (prefix === 'products' && CATEGORY_VALUES.includes('shop')) return 'shop'
  return CATEGORY_VALUES.includes(prefix) ? prefix : undefined
}

function normalizeTemplate(value) {
  const t = String(value || '').trim().toLowerCase()
  if (!t) return undefined
  return TEMPLATE_VALUES.includes(t) ? t : undefined
}

function inferTemplateFromCategory(category) {
  const c = String(category || '').trim().toLowerCase()
  if (!c) return undefined
  if (c === 'hero') return 'hero'
  if (c === 'faq') return 'text'
  if (c === 'content') return 'text'
  if (c === 'pricing') return 'cards'
  if (c === 'gallery') return 'cards'
  return undefined
}

function getDefaultElementsForTemplate(template) {
  switch (template) {
    case 'hero':
      return ['title', 'subtitle', 'kicker', 'body', 'media', 'cta']
    case 'cards':
      return ['title', 'subtitle', 'body', 'items', 'cta']
    case 'text':
      return ['title', 'subtitle', 'body', 'cta']
    default:
      return undefined
  }
}

function buildElementChoices(answers) {
  const template = normalizeTemplate(answers?.template)
  const defaults = getDefaultElementsForTemplate(template) || ['title', 'subtitle', 'kicker', 'body', 'media', 'cta']
  const has = (v) => defaults.includes(v)
  return [
    { name: '📝 Заголовок (title)', value: 'title', checked: has('title') },
    { name: '📄 Подзаголовок (subtitle)', value: 'subtitle', checked: has('subtitle') },
    { name: '🏷️ Лейбл (kicker)', value: 'kicker', checked: has('kicker') },
    { name: '🧾 Основной текст (body)', value: 'body', checked: has('body') },
    { name: '🖼️ Медиа (on-canvas image+icon)', value: 'media', checked: has('media') },
    { name: '🧩 Список элементов (items / repeater)', value: 'items', checked: has('items') },
    { name: '🔘 CTA кнопка (cta)', value: 'cta', checked: has('cta') },
  ]
}

function toPascalCase(id) {
  return String(id)
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('')
}

function toCamelCase(id) {
  const p = toPascalCase(id)
  return p ? p.charAt(0).toLowerCase() + p.slice(1) : 'block'
}

function computeTags(answers) {
  const tags = new Set()
  const category = String(answers.category || '').trim()
  if (category) tags.add(category)

  // Contract blocks are validated via overrides manifest and must keep stable on-canvas keys.
  tags.add('contract')

  tags.add('modern')
  tags.add('responsive')

  const elements = Array.isArray(answers.elements) ? answers.elements : []
  if (elements.includes('cta')) tags.add('cta')
  if (elements.includes('items')) tags.add('repeater')
  if (elements.includes('media')) tags.add('media')
  if (elements.includes('title') || elements.includes('subtitle') || elements.includes('body') || elements.includes('kicker')) {
    tags.add('text')
    tags.add('inline-edit')
  }

  return Array.from(tags)
}

function escapeRegExp(s) {
  return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildOverridesEntrySource({ entryFnName, hasKicker, hasBody, hasItems, hasMedia, hasCta, bodyOverrideKey }) {
  const order = []
  if (hasKicker) order.push('kicker')

  // Required contract elements
  order.push('title', 'subtitle')

  // Surfaces used by our template
  order.push('panel')
  if (hasMedia) order.push('mediaSurface')
  if (hasBody) order.push(bodyOverrideKey)

  if (hasItems) {
    order.push('itemSurface', 'itemTitle', 'itemText', 'itemMeta', 'itemButton')
  }

  if (hasCta) order.push('primaryButton', 'secondaryButton')

  const lines = []

  if (hasKicker) {
    lines.push(
      "      kicker: makeTextElement({ key: 'kicker', role: 'caption', label: 'Кикер', group: 'Текст', icon: 'fa-text-height', tags: ['Текст'] }),"
    )
  }

  lines.push(
    "      title: makeTextElement({ key: 'title', role: 'heading', label: 'Заголовок', group: 'Текст', icon: 'fa-heading', tags: ['Текст'] }),",
    "      subtitle: makeTextElement({ key: 'subtitle', role: 'subheading', label: 'Подзаголовок', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),",
    "      panel: makeSurfaceElement({ key: 'panel', role: 'card', label: 'Панель (контейнер)', group: 'Поверхности', icon: 'fa-square', tags: ['Поверхность'] }),"
  )

  if (hasMedia) {
    lines.push(
      "      mediaSurface: makeSurfaceElement({ key: 'mediaSurface', role: 'media', label: 'Медиа: контейнер', group: 'Медиа', icon: 'fa-image', tags: ['Поверхность', 'Медиа'] }),"
    )
  }

  if (hasBody) {
    lines.push(
      `      ${bodyOverrideKey}: makeTextElement({ key: '${bodyOverrideKey}', role: 'body', label: 'Текст', group: 'Текст', icon: 'fa-align-left', tags: ['Текст'] }),`
    )
  }

  if (hasItems) {
    lines.push(
      "      itemSurface: makeSurfaceElement({ key: 'itemSurface', role: 'card', label: 'Элемент: контейнер', group: 'Элементы', icon: 'fa-square', tags: ['Поверхность', 'Элемент'] }),",
      "      itemTitle: makeTextElement({ key: 'itemTitle', role: 'heading', label: 'Элемент: заголовок', group: 'Элементы', icon: 'fa-heading', tags: ['Текст', 'Элемент'] }),",
      "      itemText: makeTextElement({ key: 'itemText', role: 'body', label: 'Элемент: текст', group: 'Элементы', icon: 'fa-align-left', tags: ['Текст', 'Элемент'] }),",
      "      itemMeta: makeTextElement({ key: 'itemMeta', role: 'caption', label: 'Элемент: мета', group: 'Элементы', icon: 'fa-circle-info', tags: ['Текст', 'Элемент'] }),",
      "      itemButton: makeButtonElement({ key: 'itemButton', role: 'buttonPrimary', label: 'Элемент: кнопка', group: 'Элементы', icon: 'fa-link', tags: ['Кнопка', 'Элемент'] }),"
    )
  }

  if (hasCta) {
    lines.push(
      "      primaryButton: makeButtonElement({ key: 'primaryButton', role: 'buttonPrimary', label: 'Кнопка 1', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),",
      "      secondaryButton: makeButtonElement({ key: 'secondaryButton', role: 'buttonSecondary', label: 'Кнопка 2', group: 'Кнопки', icon: 'fa-link', tags: ['Кнопка'] }),"
    )
  }

  return `\nfunction ${entryFnName}(): BlockOverridesRegistryEntry {\n  return {\n    order: ${JSON.stringify(order)},\n    normalize: normalizeElementsOnly,\n    elements: {\n${lines.join('\n')}\n    },\n  }\n}\n\n`
}

function patchOverridesRegistry({ overridesRegistryPath, blockId, entryFnName, hasKicker, hasBody, hasItems, hasMedia, hasCta, bodyOverrideKey }) {
  if (!fs.existsSync(overridesRegistryPath)) return { changed: false, reason: 'missing-file' }

  const src = fs.readFileSync(overridesRegistryPath, 'utf8')
  if (new RegExp(`['"]${escapeRegExp(blockId)}['"]\\s*:`).test(src)) return { changed: false, reason: 'already-exists' }

  const exportKey = 'export const blockOverridesRegistry'
  const exportIdx = src.indexOf(exportKey)
  if (exportIdx === -1) return { changed: false, reason: 'cannot-find-registry-export' }

  // Insert entry function right before the registry export.
  const entryFnSource = buildOverridesEntrySource({ entryFnName, hasKicker, hasBody, hasItems, hasMedia, hasCta, bodyOverrideKey })
  let next = src.slice(0, exportIdx) + entryFnSource + src.slice(exportIdx)

  const anchor = 'export const blockOverridesRegistry: Record<string, BlockOverridesRegistryEntry> = {'
  const anchorIdx = next.indexOf(anchor)
  if (anchorIdx === -1) return { changed: false, reason: 'cannot-find-registry-object-anchor' }

  const insertAt = anchorIdx + anchor.length
  const entryLine = `\n  '${blockId}': ${entryFnName}(),\n`
  next = next.slice(0, insertAt) + entryLine + next.slice(insertAt)

  fs.writeFileSync(overridesRegistryPath, next, 'utf8')
  return { changed: true }
}

function renderPreviewSvg({ blockId, blockName, category }) {
  const safeId = String(blockId || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
  const safeName = String(blockName || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

  const safeCat = String(category || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F6F7F5"/>
      <stop offset="1" stop-color="#E7ECE8"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="1200" height="675" fill="url(#g)"/>
  <rect x="60" y="60" width="1080" height="555" rx="28" fill="#FFFFFF" opacity="0.85"/>
  <text x="120" y="170" font-family="Inter, system-ui, -apple-system, Segoe UI, Roboto" font-size="18" fill="#666">Nordic Builder • preview</text>
  <text x="120" y="245" font-family="Inter, system-ui, -apple-system, Segoe UI, Roboto" font-size="48" font-weight="700" fill="#1A1A1A">${safeName || 'Новый блок'}</text>
  <text x="120" y="295" font-family="Inter, system-ui, -apple-system, Segoe UI, Roboto" font-size="18" fill="#2C5F2D">${safeId}</text>
  <text x="120" y="345" font-family="Inter, system-ui, -apple-system, Segoe UI, Roboto" font-size="16" fill="#666">Категория: ${safeCat || 'custom'}</text>
  <rect x="120" y="410" width="420" height="50" rx="12" fill="#2C5F2D"/>
  <text x="160" y="443" font-family="Inter, system-ui, -apple-system, Segoe UI, Roboto" font-size="16" fill="#FFFFFF">Сгенерируйте превью (admin / авто)</text>
</svg>
`
}

function repoRoot() {
  // frontend/scripts/create-block -> repo root
  return path.resolve(__dirname, '../../..')
}

function patchBlockCategories({ categoriesPath, categoryId, categoryName, emoji, faIcon }) {
  const src = fs.readFileSync(categoriesPath, 'utf8')
  if (src.includes(`{ id: '${categoryId}'`)) return { changed: false, reason: 'already-exists' }

  const start = src.indexOf('export const BASE_BLOCK_CATEGORIES')
  if (start === -1) return { changed: false, reason: 'cannot-find-base-categories-export' }

  // Insert right before the closing bracket of BASE_BLOCK_CATEGORIES array.
  const closeIdx = src.indexOf('\n]', start)
  if (closeIdx === -1) return { changed: false, reason: 'cannot-find-base-categories-end' }

  const line = `  { id: '${categoryId}', name: '${categoryName}', emoji: '${emoji}', faIcon: '${faIcon}' },\n`
  fs.writeFileSync(categoriesPath, src.slice(0, closeIdx) + line + src.slice(closeIdx), 'utf8')
  return { changed: true }
}

function patchBlockCategoryTypeUnion({ typesPath, categoryId }) {
  const src = fs.readFileSync(typesPath, 'utf8')
  if (src.includes(`| '${categoryId}'`)) return { changed: false, reason: 'already-in-union' }

  const needle = `\n\nexport interface BlockSchema`
  const idx = src.indexOf(needle)
  if (idx === -1) return { changed: false, reason: 'cannot-find-blockschema-boundary' }

  // Try to insert before the final "custom" category (so custom stays last).
  const beforeNeedle = src.slice(0, idx)
  const customNeedle = `\n  | 'custom'\n`
  const customIdx = beforeNeedle.lastIndexOf(customNeedle)

  const line = `  | '${categoryId}'\n`

  if (customIdx !== -1) {
    const insertAt = customIdx
    fs.writeFileSync(typesPath, src.slice(0, insertAt) + line + src.slice(insertAt), 'utf8')
    return { changed: true }
  }

  // Fallback: append right before BlockSchema interface.
  fs.writeFileSync(typesPath, beforeNeedle + line + src.slice(idx), 'utf8')
  return { changed: true, reason: 'appended-before-blockschema' }
}

const questions = [
  {
    type: 'input',
    name: 'blockId',
    message: 'ID блока (например: pricing-cards-03):',
    validate: (input) => {
      if (!input) return 'Введите ID блока'
      if (!/^[a-z0-9-]+$/.test(input)) return 'Только латиница, цифры и дефисы'
      return true
    }
  },
  {
    type: 'input',
    name: 'blockName',
    message: 'Название блока (например: Hero Modern):',
    validate: (input) => input ? true : 'Введите название'
  },
  {
    type: 'list',
    name: 'category',
    message: 'Категория блока:',
    choices: CATEGORY_CHOICES,
    default: (answers) => inferCategoryFromBlockId(answers.blockId) || 'custom',
  },
  {
    type: 'list',
    name: 'template',
    message: 'Шаблон блока (влияет на дефолтные элементы):',
    choices: TEMPLATE_CHOICES,
    default: (answers) => inferTemplateFromCategory(answers.category) || 'hero',
  },
  {
    type: 'input',
    name: 'newCategoryId',
    message: 'Новая категория: id (например: testimonials):',
    when: (a) => ALLOW_NEW_CATEGORY && a.category === '__new__',
    validate: (input) => {
      if (!input) return 'Введите id категории'
      if (!/^[a-z0-9-]+$/.test(input)) return 'Только латиница, цифры и дефисы'
      return true
    },
  },
  {
    type: 'input',
    name: 'newCategoryName',
    message: 'Новая категория: название (например: Отзывы):',
    when: (a) => ALLOW_NEW_CATEGORY && a.category === '__new__',
    validate: (input) => (input ? true : 'Введите название'),
  },
  {
    type: 'input',
    name: 'newCategoryEmoji',
    message: 'Новая категория: emoji (например: 💬):',
    when: (a) => ALLOW_NEW_CATEGORY && a.category === '__new__',
    default: '🧩',
    validate: (input) => (input ? true : 'Введите emoji'),
  },
  {
    type: 'input',
    name: 'newCategoryFaIcon',
    message: 'Новая категория: icon ref (например: lucide:layers, nb-asset://brand.svg, fa-comment-dots (legacy)):',
    when: (a) => ALLOW_NEW_CATEGORY && a.category === '__new__',
    default: 'lucide:layers',
    validate: (input) => (input ? true : 'Введите icon ref (например: lucide:layers)'),
  },
  {
    type: 'input',
    name: 'icon',
    message: 'Иконка блока: icon ref (например: lucide:tag, nb-asset://brand.svg, fa-tags (legacy)):',
    default: (answers) => {
      const cat = String(answers.category || '')
      if (cat === 'hero') return 'lucide:flag'
      if (cat === 'pricing') return 'lucide:tag'
      if (cat === 'gallery') return 'lucide:image'
      if (cat === 'faq') return 'lucide:circle-help'
      if (cat === 'form') return 'lucide:file-text'
      if (cat === 'menu') return 'lucide:menu'
      if (cat === 'grids') return 'lucide:layout-grid'
      if (cat === 'shop') return 'lucide:shopping-bag'
      return 'lucide:layers'
    },
    validate: (input) => (input ? true : 'Введите icon ref (например: lucide:tag)'),
  },
  {
    type: 'checkbox',
    name: 'elements',
    message: 'Какие элементы включить:',
    choices: (answers) => buildElementChoices(answers)
  },
  {
    type: 'input',
    name: 'description',
    message: 'Краткое описание блока:',
    default: (answers) => `${answers.blockName} блок`
  },
  {
    type: 'confirm',
    name: 'regenRegistry',
    message: 'Обновить автогенерируемый реестр блоков (generatedBlockLoaders.ts)?',
    default: true,
  },
]

async function runCreateBlock(answers) {
  const spinner = ora('Создаю блок...').start()

  try {
    // Новая категория (опционально)
    if (answers.category === '__new__') {
      if (!ALLOW_NEW_CATEGORY) {
        throw new Error('Создание новых категорий отключено. Запустите генератор с флагом --allow-new-category или NB_ALLOW_NEW_CATEGORY=1')
      }
      const categoriesPath = path.join(__dirname, '../../src/core/blockCategories.ts')
      const typesPath = path.join(__dirname, '../../src/types/index.ts')
      const categoryId = String(answers.newCategoryId || '').trim()
      const categoryName = String(answers.newCategoryName || '').trim()
      const emoji = String(answers.newCategoryEmoji || '🧩').trim() || '🧩'
      const faIcon = String(answers.newCategoryFaIcon || 'lucide:layers').trim() || 'lucide:layers'
      const catRes = patchBlockCategories({ categoriesPath, categoryId, categoryName, emoji, faIcon })

      const typeRes = patchBlockCategoryTypeUnion({ typesPath, categoryId })

      if (typeRes.changed) {
        console.log(chalk.gray(`🧩 Types: добавлена категория ${categoryId} в BlockCategory union`))
      } else {
        console.log(chalk.yellow(`⚠️  Types не изменены (${typeRes.reason || 'unknown'})`))
      }

      if (catRes.changed) {
        console.log(chalk.gray(`\n🗂️  Categories: добавлена категория ${categoryId}`))
      } else {
        console.log(chalk.yellow(`\n⚠️  Categories не изменены (${catRes.reason || 'unknown'})`))
      }

      answers.category = categoryId
    }

    // Enforce minimal contract-required elements for generator output.
    // (CTA can be disabled for blocks that don't need it.)
    const requiredElements = ['title', 'subtitle']
    const rawElements = Array.isArray(answers.elements) ? answers.elements : []
    answers.elements = Array.from(new Set([...rawElements, ...requiredElements]))

    // Подготовка данных для шаблонов
    const exportName = toPascalCase(answers.blockId)
    const baseName = toCamelCase(answers.blockId)

    const templateNormalized = normalizeTemplate(answers.template) || inferTemplateFromCategory(answers.category) || ''
    const defaultTitleTag = templateNormalized === 'hero' ? 'h1' : 'h2'
    const mediaDefaults = buildDefaultMediaValues({
      blockId: answers.blockId,
      category: answers.category,
      template: templateNormalized,
    })

    const templateData = {
      blockId: answers.blockId,
      blockName: answers.blockName,
      ExportName: exportName,
      schemaConst: `${baseName}Schema`,
      defaultConst: `${baseName}Default`,
      category: answers.category,
      description: answers.description,
      icon: String(answers.icon || '').trim(),
      tags: computeTags(answers),
      
      // Элементы
      hasTitle: answers.elements.includes('title'),
      hasSubtitle: answers.elements.includes('subtitle'),
      hasKicker: answers.elements.includes('kicker'),
      hasBody: answers.elements.includes('body'),
      hasMedia: answers.elements.includes('media'),
      hasItems: answers.elements.includes('items'),
      hasCta: answers.elements.includes('cta'),

      mediaPoolKey: mediaDefaults.mediaPoolKey,
      mediaImageDefault: mediaDefaults.mediaImageDefault,
      mediaImageAltDefault: mediaDefaults.mediaImageAltDefault,
      
      // Дефолтные значения
      kickerDefault: 'Короткий лейбл',
      titleDefault: 'Заголовок секции',
      subtitleDefault: 'Короткий подзаголовок с пояснением. На мобилке всё в одну колонку.',
      bodyDefault: 'Пара предложений с пояснением. Это поле редактируется прямо на холсте кликом по тексту — как в magazine-блоках.',
      ctaDefault: 'Оставить заявку',

      // SEO
      titleTagDefault: defaultTitleTag,

      // Template flags
      isHeroTemplate: templateNormalized === 'hero',
    }

    // Путь к новому блоку
    const blockPath = path.join(__dirname, '../../src/blocks', answers.blockId)
    
    // Проверка существования
    if (fs.existsSync(blockPath)) {
      spinner.fail(chalk.red(`Блок ${answers.blockId} уже существует!`))
      process.exit(1)
    }

    // Создание папки
    fs.ensureDirSync(blockPath)

    // Генерация файлов из шаблонов
    const templates = ['data.ts', 'schema.ts', 'Editor.tsx', 'index.ts', 'demo.ts']
    
    for (const template of templates) {
      const templatePath = path.join(__dirname, 'templates', `${template}.hbs`)
      const templateContent = fs.readFileSync(templatePath, 'utf-8')
      const compiled = Handlebars.compile(templateContent)
      const result = compiled(templateData)
      
      const outputPath = path.join(blockPath, template)
      fs.writeFileSync(outputPath, result)
    }

    // Preview placeholder (SVG) to avoid broken images before screenshots are generated.
    const screenshotsDir = path.join(repoRoot(), 'fotos', 'screenshots')
    fs.ensureDirSync(screenshotsDir)
    const previewSvgPath = path.join(screenshotsDir, `${answers.blockId}.svg`)
    fs.writeFileSync(
      previewSvgPath,
      renderPreviewSvg({ blockId: answers.blockId, blockName: answers.blockName, category: answers.category }),
      'utf8'
    )

    // Реестр блоков теперь автогенерируемый: BlockRegistry.ts импортирует BLOCK_LOADERS из generatedBlockLoaders.ts
    // Поэтому после создания блока достаточно перегенерировать generatedBlockLoaders.ts.
    if (answers.regenRegistry) {
      // Contract blocks must have an overrides registry entry + manifest, otherwise strict validation will fail.
      try {
        const entryFnName = `${toCamelCase(answers.blockId)}OverridesEntry`
        const hasKicker = Array.isArray(answers.elements) ? answers.elements.includes('kicker') : false
        const hasBody = Array.isArray(answers.elements) ? answers.elements.includes('body') : false
        const hasItems = Array.isArray(answers.elements) ? answers.elements.includes('items') : false
        const hasMedia = Array.isArray(answers.elements) ? answers.elements.includes('media') : false
        const hasCta = Array.isArray(answers.elements) ? answers.elements.includes('cta') : false
        const bodyOverrideKey = 'body'

        const r = patchOverridesRegistry({
          overridesRegistryPath: OVERRIDES_REGISTRY_PATH,
          blockId: answers.blockId,
          entryFnName,
          hasKicker,
          hasBody,
          hasItems,
          hasMedia,
          hasCta,
          bodyOverrideKey,
        })
        if (r.changed) console.log(chalk.gray(`\n🧩 Overrides registry: добавлена запись для ${answers.blockId}`))

        execSync('node scripts/generate-overrides-manifest.mjs', { cwd: repoRoot(), stdio: 'inherit' })
        console.log(chalk.gray(`\n🧾 Overrides manifest: обновлён generatedOverridesManifest.json`))
      } catch {
        console.log(
          chalk.yellow(
            `\n⚠️  Не удалось обновить overrides manifest автоматически. Запустите вручную: npm run gen:overrides-manifest`
          )
        )
      }

      try {
        execSync('node scripts/generate-block-registry.mjs', { cwd: repoRoot(), stdio: 'inherit' })
        console.log(chalk.gray(`\n🧩 Registry: обновлён generatedBlockLoaders.ts`))
      } catch (e) {
        console.log(chalk.yellow(`\n⚠️  Не удалось обновить реестр блоков автоматически. Запустите вручную: npm run gen:block-registry`))
      }

      try {
        execSync(`node scripts/validate-blocks.mjs --only ${answers.blockId} --strict --guardrails-strict`, { cwd: repoRoot(), stdio: 'inherit' })
        console.log(chalk.gray(`\n✅ validate-blocks: ${answers.blockId} OK`))
      } catch {
        console.log(chalk.yellow(`\n⚠️  validate-blocks нашёл проблемы. Прогоните: npm run validate-blocks -- --only ${answers.blockId} --strict --guardrails-strict`))
      }

      console.log(chalk.gray(`\n📋 Чеклист нового блока: docs/checklists/NEW_BLOCK_CHECKLIST.md`))
    }

    spinner.succeed(chalk.green(`✅ Блок ${answers.blockId} создан!`))
    
    console.log(chalk.cyan('\n📁 Создано:'))
    console.log(chalk.gray(`   ${blockPath}/`))
    templates.forEach(t => console.log(chalk.gray(`   ├── ${t}`)))

    console.log(chalk.gray(`\n🖼️  Preview placeholder (SVG):`))
    console.log(chalk.gray(`   fotos/screenshots/${answers.blockId}.svg`))

    if (templateData.hasMedia) {
      console.log(chalk.gray(`\n🧭 Дефолтное медиа для блока:`))
      console.log(chalk.gray(`   pool: ${templateData.mediaPoolKey}`))
      console.log(chalk.gray(`   image: ${templateData.mediaImageDefault}`))
      console.log(chalk.gray(`   alt: ${templateData.mediaImageAltDefault}`))
    }
    
    console.log(chalk.yellow('\n⚠️  Не забудьте (по Playbook):'))
    console.log(chalk.gray('   1. Проверить Desktop/Mobile Preview (viewMode="mobile")'))
    console.log(chalk.gray(`   2. Сгенерировать админ-превью: npm run previews:auto -- --ids ${answers.blockId} --force`))
    console.log(chalk.gray(`   3. Сгенерировать реальные скриншоты (JPG/PNG): npm run screenshots:auto -- --ids ${answers.blockId}`))
    console.log(chalk.gray('   4. Если есть интерактивность в ZIP/file:// — добавить data-* контракт и runtime в siteZipExport.ts'))
    
    console.log(chalk.green('\n🎉 Готово! Можно тестировать блок!\n'))

  } catch (error) {
    spinner.fail(chalk.red('Ошибка при создании блока'))
    console.error(error)
    process.exit(1)
  }
}

const cli = parseNonInteractiveArgs(process.argv.slice(2))
const shouldRunNonInteractive =
  !!cli.nonInteractive || !!cli.blockId || !!cli.blockName || !!cli.category

if (shouldRunNonInteractive) {
  const blockId = String(cli.blockId || '').trim()
  const blockName = String(cli.blockName || '').trim()
  const category = String(cli.category || inferCategoryFromBlockId(blockId) || '').trim()

  if (!blockId || !/^[a-z0-9-]+$/.test(blockId)) {
    console.error(chalk.red('\n❌ Ошибка: нужно указать валидный --blockId (kebab-case)'))
    process.exit(1)
  }
  if (!blockName) {
    console.error(chalk.red('\n❌ Ошибка: нужно указать --blockName'))
    process.exit(1)
  }
  if (!category || !CATEGORY_VALUES.includes(category)) {
    console.error(chalk.red(`\n❌ Ошибка: нужно указать --category из реестра (например: hero). Получено: ${category || '(empty)'}`))
    process.exit(1)
  }

  const icon = String(cli.icon || '').trim() || 'lucide:layers'
  const description = String(cli.description || '').trim() || `${blockName} блок`

  const template = normalizeTemplate(cli.template) || inferTemplateFromCategory(category)
  const templateElements = getDefaultElementsForTemplate(template)
  const elements = Array.isArray(cli.elements)
    ? cli.elements
    : Array.isArray(templateElements)
      ? templateElements
      : ['title', 'subtitle', 'kicker', 'body', 'media', 'cta']
  const regenRegistry = typeof cli.regenRegistry === 'boolean' ? cli.regenRegistry : true

  runCreateBlock({
    blockId,
    blockName,
    category,
    icon,
    elements,
    description,
    regenRegistry,
  }).catch((error) => {
    console.error(chalk.red('\n❌ Ошибка:'), error)
    process.exit(1)
  })
} else {
  inquirer
    .prompt(questions)
    .then((answers) => runCreateBlock(answers))
    .catch((error) => {
      console.error(chalk.red('\n❌ Ошибка:'), error)
      process.exit(1)
    })
}
