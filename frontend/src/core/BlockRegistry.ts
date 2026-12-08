import { BlockMeta, BlockDefinition } from '@/types'
import { makeCardSurfaceSchema } from '@/blocks/_shared/schemaPresets'

const CARD_SURFACE_PRESET_SCHEMA = makeCardSurfaceSchema()

function injectCardSurfacePresetSchema(schema: any): any {
  if (!schema || typeof schema !== 'object') return schema

  // Add standard card surface keys only if the block schema doesn't define them.
  // This keeps legacy/custom blocks intact while providing a unified UX.
  const next = { ...schema }
  for (const [key, field] of Object.entries(CARD_SURFACE_PRESET_SCHEMA)) {
    if (!(key in next)) (next as any)[key] = field
  }
  return next
}

class BlockRegistry {
  private blocks: Map<string, BlockDefinition> = new Map()
  private allBlocksMetaCache: BlockMeta[] | null = null
  private allBlocksMetaPromise: Promise<BlockMeta[]> | null = null

  private allBlocksMetaFastCache: BlockMeta[] | null = null
  private allBlocksMetaFastPromise: Promise<BlockMeta[]> | null = null

  private blockLoadersCache: Record<string, () => Promise<BlockDefinition>> | null = null
  private blockLoadersPromise: Promise<Record<string, () => Promise<BlockDefinition>>> | null = null

  private blockMetaCache: Record<string, BlockMeta> | null = null
  private blockMetaPromise: Promise<Record<string, BlockMeta>> | null = null

  invalidateCaches(): void {
    this.blocks.clear()
    this.allBlocksMetaCache = null
    this.allBlocksMetaPromise = null
    this.allBlocksMetaFastCache = null
    this.allBlocksMetaFastPromise = null
    this.blockLoadersCache = null
    this.blockLoadersPromise = null
    this.blockMetaCache = null
    this.blockMetaPromise = null
  }

  private async getBlockLoaders(): Promise<Record<string, () => Promise<BlockDefinition>>> {
    if (this.blockLoadersCache) return this.blockLoadersCache
    if (this.blockLoadersPromise) return this.blockLoadersPromise

    this.blockLoadersPromise = import('./generatedBlockLoaders').then((m) => m.BLOCK_LOADERS)
    try {
      this.blockLoadersCache = await this.blockLoadersPromise
      return this.blockLoadersCache
    } finally {
      this.blockLoadersPromise = null
    }
  }

  private async getBlockMetaMap(): Promise<Record<string, BlockMeta>> {
    if (this.blockMetaCache) return this.blockMetaCache
    if (this.blockMetaPromise) return this.blockMetaPromise

    this.blockMetaPromise = import('./generatedBlockMeta').then((m) => m.BLOCK_META)
    try {
      this.blockMetaCache = await this.blockMetaPromise
      return this.blockMetaCache
    } finally {
      this.blockMetaPromise = null
    }
  }

  async loadBlock(blockId: string): Promise<BlockDefinition | null> {
    try {
      const existing = this.blocks.get(blockId)
      if (existing) return existing

      const loaders = await this.getBlockLoaders()
      const loader = loaders[blockId]
      if (!loader) {
        console.warn(`⚠️ Block "${blockId}" не найден в реестре. Возможно, блок был удален.`)
        return null
      }

      const block = await loader()

      if (block && typeof block === 'object' && (block as any).schema) {
        (block as any).schema = injectCardSurfacePresetSchema((block as any).schema)
      }

      this.blocks.set(blockId, block)
      return block
    } catch (error) {
      console.error(`Failed to load block ${blockId}:`, error)
      return null
    }
  }

  getBlock(blockId: string): BlockDefinition | undefined {
    return this.blocks.get(blockId)
  }

  async loadAllBlocks(): Promise<BlockMeta[]> {
    if (this.allBlocksMetaCache) return this.allBlocksMetaCache
    if (this.allBlocksMetaPromise) return this.allBlocksMetaPromise

    this.allBlocksMetaPromise = this.loadAllBlocksInternal()
    try {
      this.allBlocksMetaCache = await this.allBlocksMetaPromise
      return this.allBlocksMetaCache
    } finally {
      this.allBlocksMetaPromise = null
    }
  }

  // Fast path: returns block metadata without importing every block module.
  // Intended for UI lists (Sidebar/Library/Gallery/Admin). For previews/usage that relies
  // on loaded modules/defaults, use loadAllBlocks() or loadBlock().
  async loadAllBlockMetas(): Promise<BlockMeta[]> {
    if (this.allBlocksMetaFastCache) return this.allBlocksMetaFastCache
    if (this.allBlocksMetaFastPromise) return this.allBlocksMetaFastPromise

    this.allBlocksMetaFastPromise = (async () => {
      // Meta-first strategy: не тянем loaders (и сотни import-функций) ради списка.
      // Это позволяет держать стартовый chunk компактнее при 300+ блоках.
      try {
        const metaMap = await this.getBlockMetaMap()
        const knownBlocks: string[] = Object.keys(metaMap).sort((a, b) => a.localeCompare(b))
        const out: BlockMeta[] = knownBlocks.map((id) => {
          const m = metaMap[id]
          if (m && typeof m === 'object') {
            return {
              ...m,
              preview: m.preview || `/screenshots/${id}.jpg`,
              version: m.version || '1.0.0',
            }
          }
          return {
            id,
            name: id,
            category: 'custom',
            premium: false,
            description: '',
            version: '1.0.0',
            preview: `/screenshots/${id}.jpg`,
          }
        })

        if (import.meta.env.DEV) {
          console.log('📦 [BlockRegistry] Быстрые метаданные блоков:', out.length)
        }

        return out
      } catch (error) {
        console.error('Failed to load BLOCK_META fast list; falling back to loaders keys:', error)
        const loaders = await this.getBlockLoaders()
        const knownBlocks: string[] = Object.keys(loaders).sort((a, b) => a.localeCompare(b))
        return knownBlocks.map((id) => ({
          id,
          name: id,
          category: 'custom',
          premium: false,
          description: '',
          version: '1.0.0',
          preview: `/screenshots/${id}.jpg`,
        }))
      }
    })()

    try {
      this.allBlocksMetaFastCache = await this.allBlocksMetaFastPromise
      return this.allBlocksMetaFastCache
    } finally {
      this.allBlocksMetaFastPromise = null
    }
  }

  private async loadAllBlocksInternal(): Promise<BlockMeta[]> {
    // Единственный источник правды: ключи BLOCK_LOADERS.
    // Это гарантирует, что добавленный в registry loader блок появится во всей системе
    // (галерея, /__block-previews, админ, скриншоты).
    const loaders = await this.getBlockLoaders()
    const knownBlocks: string[] = Object.keys(loaders).sort((a, b) => a.localeCompare(b))

    const CONCURRENCY = 10
    const metasByIndex: Array<BlockMeta | null> = new Array(knownBlocks.length).fill(null)
    let cursor = 0

    const worker = async () => {
      for (;;) {
        const myIndex = cursor
        cursor += 1
        if (myIndex >= knownBlocks.length) return

        const blockId = knownBlocks[myIndex]
        const block = await this.loadBlock(blockId)
        if (!block) continue

        const fallbackPreview = `/screenshots/${block.id}.jpg`
        metasByIndex[myIndex] = {
          id: block.id,
          name: block.name,
          category: block.category,
          premium: block.premium || (block as any).isPremium || false,
          description: block.description,
          version: block.version || '1.0.0',
          tags: block.tags,
          preview: block.preview || (block as any).screenshot || fallbackPreview,
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, knownBlocks.length) }, () => worker()))

    const metas = metasByIndex.filter(Boolean) as BlockMeta[]

    if (import.meta.env.DEV) {
      console.log('📦 [BlockRegistry] Загружено блоков:', metas.length)
    }
    return metas
  }

  getAllBlocks(): BlockMeta[] {
    return Array.from(this.blocks.values()).map((b) => ({
      // Если у блока нет явно заданного preview/screenshot, используем конвенцию
      // `frontend/public/screenshots/<blockId>.jpg`.
      id: b.id,
      name: b.name,
      category: b.category,
      premium: b.premium || (b as any).isPremium || false,
      description: b.description,
      version: b.version || '1.0.0',
      tags: b.tags,
      preview: b.preview || b.screenshot || `/screenshots/${b.id}.jpg`,
    }))
  }

  // Получить дефолтные значения data из schema
  getDefaultData(blockId: string): Record<string, any> {
    if (import.meta.env.DEV) {
      console.log(`🔍 [getDefaultData] Запрос для блока: ${blockId}`)
    }

    const block = this.blocks.get(blockId)
    if (!block) {
      console.error(`❌ [getDefaultData] Блок ${blockId} НЕ найден в registry!`)
      if (import.meta.env.DEV) {
        console.log('📦 Загруженные блоки:', Array.from(this.blocks.keys()))
      }
      return {}
    }

    if (import.meta.env.DEV) {
      console.log(`✅ [getDefaultData] Блок найден`)
    }
    
    // 🔥 NEW: Используем getDefaultData() метод блока
    if (block.getDefaultData) {
      const data = block.getDefaultData()
      if (import.meta.env.DEV) {
        console.log(`📋 [getDefaultData] Данные из getDefaultData():`, data)
      }
      return data
    }
    
    // Fallback: генерируем из schema (для старых блоков)
    if (block.schema) {
      const defaultData: Record<string, any> = {}
      Object.entries(block.schema).forEach(([key, field]) => {
        if ('default' in field) {
          defaultData[key] = field.default
        }
      })
      if (import.meta.env.DEV) {
        console.log(`📋 [getDefaultData] Данные из schema:`, defaultData)
      }
      return defaultData
    }
    
    console.warn(`⚠️ [getDefaultData] Нет ни getDefaultData() ни schema для ${blockId}`)
    return {}
  }
}

export const blockRegistry = new BlockRegistry()

// Dev UX: when generated registry files change (new block created / meta regenerated),
// invalidate internal caches so the gallery can show the new block without hard reload.
if (import.meta.env.DEV && (import.meta as any).hot) {
  try {
    ;(import.meta as any).hot.accept('./generatedBlockLoaders', () => {
      blockRegistry.invalidateCaches()
    })
    ;(import.meta as any).hot.accept('./generatedBlockMeta', () => {
      blockRegistry.invalidateCaches()
    })
  } catch {
    // ignore
  }
}
