/**
 * Базовый класс для экспортёра блока
 * Каждый блок должен наследоваться от этого класса
 */

export class BlockExporter {
  /**
   * @param {string} blockType - тип блока (например, 'hero-magazine-01')
   */
  constructor(blockType) {
    this.blockType = blockType
  }

  /**
   * Рендерит блок в HTML
   * @param {Object} block - данные блока
   * @returns {string} - HTML строка
   */
  render(block) {
    throw new Error(`render() must be implemented for ${this.blockType}`)
  }

  /**
   * Проверяет, может ли экспортёр обработать этот блок
   * @param {Object} block - данные блока  
   * @returns {boolean}
   */
  canHandle(block) {
    return block?.type === this.blockType
  }
}

/**
 * Реестр экспортёров блоков
 * Автоматически регистрирует и находит нужный экспортёр
 */
class BlockExporterRegistry {
  constructor() {
    /** @type {Map<string, BlockExporter>} */
    this.exporters = new Map()
  }

  /**
   * Регистрирует экспортёр для типа блока
   * @param {BlockExporter} exporter 
   */
  register(exporter) {
    if (!(exporter instanceof BlockExporter)) {
      throw new Error('Exporter must extend BlockExporter class')
    }
    this.exporters.set(exporter.blockType, exporter)
    return this // для chaining
  }

  /**
   * Регистрирует несколько экспортёров
   * @param {BlockExporter[]} exporters 
   */
  registerAll(exporters) {
    for (const exporter of exporters) {
      this.register(exporter)
    }
    return this
  }

  /**
   * Получает экспортёр для типа блока
   * @param {string} blockType 
   * @returns {BlockExporter|null}
   */
  get(blockType) {
    return this.exporters.get(blockType) || null
  }

  /**
   * Проверяет, зарегистрирован ли экспортёр
   * @param {string} blockType 
   * @returns {boolean}
   */
  has(blockType) {
    return this.exporters.has(blockType)
  }

  /**
   * Рендерит блок, автоматически находя нужный экспортёр
   * @param {Object} block 
   * @returns {string|null} - HTML строка или null если экспортёр не найден
   */
  render(block) {
    if (block?.visible === false) return ''
    
    const exporter = this.get(block?.type)
    if (!exporter) {
      // Возвращаем null чтобы export-site.mjs мог fallback на legacy
      return null
    }
    
    try {
      return exporter.render(block)
    } catch (err) {
      console.error(`Error rendering block ${block?.type}:`, err)
      return `<!-- Error rendering ${block?.type}: ${err.message} -->`
    }
  }

  /**
   * Возвращает список всех зарегистрированных типов блоков
   * @returns {string[]}
   */
  getRegisteredTypes() {
    return Array.from(this.exporters.keys())
  }

  /**
   * Возвращает количество зарегистрированных экспортёров
   * @returns {number}
   */
  get size() {
    return this.exporters.size
  }
}

// Singleton instance
export const registry = new BlockExporterRegistry()

// Экспорт класса для use в модулях блоков
export { BlockExporterRegistry }

/**
 * Декоратор для быстрой регистрации экспортёра
 * @param {string} blockType 
 * @param {function} renderFn 
 */
export function registerExporter(blockType, renderFn) {
  const exporter = new class extends BlockExporter {
    constructor() {
      super(blockType)
    }
    render(block) {
      return renderFn(block)
    }
  }()
  registry.register(exporter)
  return exporter
}

/**
 * Главная функция рендеринга блока
 * @param {Object} block 
 * @returns {string}
 */
export function renderBlock(block) {
  return registry.render(block)
}
