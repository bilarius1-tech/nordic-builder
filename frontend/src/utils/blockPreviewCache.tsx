import html2canvas from 'html2canvas'
import { createRoot } from 'react-dom/client'
import { blockRegistry } from '@core/BlockRegistry'
import { SectionBackgroundMediaFrame } from '@/blocks/_shared/SectionBackgroundMediaFrame'

const KEY_PREFIX = 'nb:blockPreview:'

const PREVIEW_WIDTH = 1200
const PREVIEW_HEIGHT = 675

const DEFAULT_LAYOUT: Record<string, any> = {
  paddingTop: 80,
  paddingRight: 80,
  paddingBottom: 80,
  paddingLeft: 80,
  minHeight: PREVIEW_HEIGHT,
}

function storageKey(blockId: string) {
  return `${KEY_PREFIX}${blockId}`
}

export function getCachedBlockPreview(blockId: string): string | null {
  try {
    return localStorage.getItem(storageKey(blockId))
  } catch {
    return null
  }
}

export function setCachedBlockPreview(blockId: string, dataUrl: string) {
  try {
    localStorage.setItem(storageKey(blockId), dataUrl)
  } catch {
    // ignore quota / privacy mode
  }
}

export async function generateBlockPreview(blockId: string): Promise<string | undefined> {
  await blockRegistry.loadBlock(blockId)
  const def = blockRegistry.getBlock(blockId)
  if (!def) return undefined

  const Render = def.Preview || def.Editor
  const data = blockRegistry.getDefaultData(blockId)

  const host = document.createElement('div')
  host.style.position = 'fixed'
  host.style.left = '-10000px'
  host.style.top = '0'
  host.style.width = `${PREVIEW_WIDTH}px`
  host.style.height = `${PREVIEW_HEIGHT}px`
  host.style.background = '#ffffff'
  host.style.overflow = 'hidden'
  host.style.pointerEvents = 'none'
  host.setAttribute('data-preview-host', blockId)

  document.body.appendChild(host)

  const root = createRoot(host)
  root.render(
    <div style={{ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT, background: '#fff' }}>
      <SectionBackgroundMediaFrame data={data}>
        <Render data={data} layout={DEFAULT_LAYOUT} onUpdate={() => {}} isSelected={false} viewMode="preview" />
      </SectionBackgroundMediaFrame>
    </div>
  )

  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

  try {
    const canvas = await html2canvas(host, {
      scale: 1,
      logging: false,
      backgroundColor: '#ffffff',
      windowWidth: PREVIEW_WIDTH,
      windowHeight: PREVIEW_HEIGHT,
      useCORS: true,
    })

    return canvas.toDataURL('image/jpeg', 0.9)
  } catch (e) {
    console.error('Ошибка создания превью блока:', blockId, e)
    return undefined
  } finally {
    root.unmount()
    host.remove()
  }
}

export async function ensureBlockPreview(blockId: string): Promise<string | null> {
  const cached = getCachedBlockPreview(blockId)
  if (cached) return cached

  const generated = await generateBlockPreview(blockId)
  if (generated) setCachedBlockPreview(blockId, generated)

  return generated || null
}
