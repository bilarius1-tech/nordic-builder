/**
 * Модульная система экспорта блоков
 * 
 * Вместо гигантского switch-case, экспортёры регистрируются автоматически
 * при импорте этого модуля.
 * 
 * Использование:
 *   import { renderBlock, registry } from './export/index.mjs'
 *   const html = renderBlock(block)
 */

import { registry, registerExporter, renderBlock } from './registry.mjs'
import * as utils from './utils.mjs'

// Re-export utilities
export * from './utils.mjs'
export { registry, registerExporter, renderBlock }

/**
 * Автоматическая загрузка всех экспортёров из категорий
 * 
 * Структура:
 *   /export/blocks/hero.mjs       - hero-magazine-01..09
 *   /export/blocks/advantages.mjs - advantages-magazine-01..06
 *   /export/blocks/text.mjs       - text-magazine, text-rich, text-accent
 *   /export/blocks/steps.mjs      - steps-magazine-01..06
 *   /export/blocks/faq.mjs        - faq-magazine-01..06
 *   /export/blocks/products.mjs   - product-card, products-catalog
 *   /export/blocks/misc.mjs       - heading-magazine и др.
 */

// Пока экспортёры не выделены в отдельные файлы,
// используем обратную совместимость через registerFromLegacy

/**
 * Регистрирует экспортёр из legacy-функции
 * @param {string} blockType 
 * @param {Function} renderFn 
 */
export function registerFromLegacy(blockType, renderFn) {
  return registerExporter(blockType, renderFn)
}

/**
 * Массовая регистрация из объекта { blockType: renderFn }
 * @param {Object.<string, Function>} mapping 
 */
export function registerMultiple(mapping) {
  for (const [blockType, renderFn] of Object.entries(mapping)) {
    registerExporter(blockType, renderFn)
  }
}

/**
 * Вывод информации о зарегистрированных экспортёрах
 */
export function printRegistryInfo() {
  console.log(`\n📦 Block Exporter Registry`)
  console.log(`   Registered: ${registry.size} block types\n`)
  
  const types = registry.getRegisteredTypes().sort()
  const categories = {}
  
  for (const type of types) {
    const cat = type.split('-')[0]
    if (!categories[cat]) categories[cat] = []
    categories[cat].push(type)
  }
  
  for (const [cat, blocks] of Object.entries(categories)) {
    console.log(`   ${cat}: ${blocks.length} blocks`)
  }
  console.log('')
}

// =============================================
// Загрузка экспортёров из отдельных файлов (когда они будут созданы)
// =============================================

async function loadExporters() {
  try {
    // Экспортёры автоматически регистрируются при импорте
    await import('./blocks/hero.mjs')
    await import('./blocks/advantages.mjs')
    await import('./blocks/steps.mjs')
    await import('./blocks/faq.mjs')
    await import('./blocks/text.mjs')
    await import('./blocks/gallery.mjs')
    await import('./blocks/sliders.mjs')
    await import('./blocks/products.mjs')
    await import('./blocks/pricing.mjs')
    await import('./blocks/misc.mjs')
  } catch (err) {
    console.warn('Could not load block exporters:', err.message)
  }
}

// Автозагрузка при импорте
await loadExporters()
