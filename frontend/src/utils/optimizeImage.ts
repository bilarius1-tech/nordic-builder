export type OptimizeImageOptions = {
  /** Max size of the longer side in pixels. */
  maxSide?: number
  /** Preferred output mime for non-PNG inputs. Default: image/webp */
  mime?: 'image/webp' | 'image/avif' | 'image/jpeg' | 'image/png'
  /** Keep PNG as PNG (useful for transparency and design assets). Default: true */
  keepPng?: boolean
  /** Encoder quality (0..1) when supported. Default: 0.82 */
  quality?: number
}

function replaceExt(name: string, ext: string) {
  const safe = String(name || '').trim()
  if (!safe) return ''
  return safe.replace(/\.[^.]+$/, '') + `.${ext}`
}

async function decodeToBitmap(file: File): Promise<{ width: number; height: number; source: CanvasImageSource; cleanup?: () => void }> {
  // Prefer createImageBitmap (fast, respects EXIF orientation in most modern browsers)
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(file)
    return { width: bmp.width, height: bmp.height, source: bmp, cleanup: () => bmp.close() }
  }

  // Fallback for older browsers
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.decoding = 'async'
  img.loading = 'eager'

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('Image decode failed'))
    img.src = url
  })

  return {
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    source: img,
    cleanup: () => URL.revokeObjectURL(url),
  }
}

async function encodeCanvas(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  mime: string,
  quality: number
): Promise<Blob | null> {
  // OffscreenCanvas
  if ('convertToBlob' in canvas && typeof (canvas as OffscreenCanvas).convertToBlob === 'function') {
    try {
      return await (canvas as OffscreenCanvas).convertToBlob({ type: mime, quality })
    } catch {
      return null
    }
  }

  // HTMLCanvasElement
  const c = canvas as HTMLCanvasElement
  if (typeof c.toBlob !== 'function') return null

  return new Promise<Blob | null>((resolve) => {
    try {
      c.toBlob(
        (blob) => resolve(blob),
        mime,
        quality
      )
    } catch {
      resolve(null)
    }
  })
}

export async function optimizeImageFile(input: File, opts: OptimizeImageOptions = {}): Promise<File> {
  const file = input
  if (!file || !file.type || !file.type.startsWith('image/')) return input

  // Keep SVG as-is (vector)
  if (file.type === 'image/svg+xml') return input

  const maxSide = typeof opts.maxSide === 'number' && opts.maxSide > 0 ? opts.maxSide : 2400
  const quality = typeof opts.quality === 'number' ? Math.max(0, Math.min(1, opts.quality)) : 0.82
  const keepPng = opts.keepPng !== false
  const preferred = opts.mime || 'image/webp'
  const mime = keepPng && file.type === 'image/png' ? 'image/png' : preferred

  let decoded: Awaited<ReturnType<typeof decodeToBitmap>> | null = null
  try {
    decoded = await decodeToBitmap(file)

    const srcW = Math.max(1, decoded.width)
    const srcH = Math.max(1, decoded.height)
    const scale = Math.min(1, maxSide / Math.max(srcW, srcH))
    const outW = Math.max(1, Math.round(srcW * scale))
    const outH = Math.max(1, Math.round(srcH * scale))

    // If nothing to do (same mime policy + no resize), return original
    if (scale === 1 && mime === file.type) return input

    const canvas: HTMLCanvasElement | OffscreenCanvas =
      typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(outW, outH) : Object.assign(document.createElement('canvas'), { width: outW, height: outH })

    const ctx = (canvas as any).getContext('2d') as CanvasRenderingContext2D | null
    if (!ctx) return input

    ctx.imageSmoothingEnabled = true
    try {
      ctx.imageSmoothingQuality = 'high'
    } catch {
      // ignore
    }

    ctx.clearRect(0, 0, outW, outH)
    ctx.drawImage(decoded.source, 0, 0, outW, outH)

    // Try target mime first
    let blob = await encodeCanvas(canvas, mime, quality)

    // Fallbacks: if target unsupported, try webp, then original
    if (!blob && mime !== 'image/webp') {
      // For PNG-keep policy we prefer staying PNG; if PNG encoder unsupported, try webp.
      blob = await encodeCanvas(canvas, 'image/webp', quality)
    }

    if (!blob) return input

    // If it got bigger than original (rare), keep original
    if (blob.size && file.size && blob.size >= file.size) return input

    const ext = blob.type === 'image/avif' ? 'avif' : blob.type === 'image/webp' ? 'webp' : blob.type === 'image/jpeg' ? 'jpg' : blob.type === 'image/png' ? 'png' : 'bin'
    const newName = replaceExt(file.name, ext) || `image-${Date.now()}.${ext}`

    return new File([blob], newName, { type: blob.type || mime })
  } catch {
    return input
  } finally {
    try {
      decoded?.cleanup?.()
    } catch {
      // ignore
    }
  }
}
