export type VideoProvider = 'rutube' | 'vk' | 'youtube'

function decodeHtmlEntities(s: string) {
  return String(s || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
}

function extractUrlFromIframeOrText(input: string): string {
  const raw = String(input || '').trim()
  if (!raw) return ''

  // If user pasted full iframe code, extract src.
  if (/<iframe\b/i.test(raw)) {
    const m = raw.match(/\bsrc\s*=\s*(["'])(.*?)\1/i)
    if (m && m[2]) return decodeHtmlEntities(m[2]).trim()
  }

  return decodeHtmlEntities(raw)
}

function safeUrl(input: string): URL | null {
  const raw = String(input || '').trim()
  if (!raw) return null
  try {
    const u = new URL(raw)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    return u
  } catch {
    return null
  }
}

function hostIs(host: string, allowed: string[]) {
  const h = host.toLowerCase()
  return allowed.some((a) => a === h)
}

export function normalizeVideoProvider(input: string): VideoProvider | null {
  const v = String(input || '').trim().toLowerCase()
  if (v === 'rutube') return 'rutube'
  if (v === 'vk') return 'vk'
  if (v === 'youtube' || v === 'yt') return 'youtube'
  return null
}

export function toSafeVideoEmbedSrc(provider: VideoProvider, url: string): { ok: true; src: string } | { ok: false; error: string } {
  const u = safeUrl(extractUrlFromIframeOrText(url))
  if (!u) return { ok: false, error: 'Некорректный URL' }

  if (provider === 'youtube') {
    if (!hostIs(u.hostname, ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'])) {
      return { ok: false, error: 'Разрешён только домен youtube.com или youtu.be' }
    }

    let id = ''
    const p = u.pathname.replace(/\/+$/g, '')

    if (u.hostname.endsWith('youtu.be')) {
      id = p.replace(/^\/+/, '')
    } else if (p.startsWith('/embed/')) {
      id = p.replace(/^\/embed\//, '')
    } else if (p === '/watch') {
      id = String(u.searchParams.get('v') || '').trim()
    }

    // Very loose validation (YouTube IDs are usually 11 chars, but keep it flexible)
    if (!id || !/^[A-Za-z0-9_-]{6,}$/.test(id)) {
      return { ok: false, error: 'Не удалось извлечь id видео YouTube' }
    }

    // Privacy-friendly embed host
    return { ok: true, src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` }
  }

  if (provider === 'rutube') {
    if (!hostIs(u.hostname, ['rutube.ru', 'www.rutube.ru'])) {
      return { ok: false, error: 'Разрешён только домен rutube.ru' }
    }

    // Allowed forms:
    // - https://rutube.ru/play/embed/<id>
    // - https://rutube.ru/video/<id>/  -> convert to /play/embed/<id>
    const p = u.pathname.replace(/\/+$/g, '')

    if (p.startsWith('/play/embed/')) {
      return { ok: true, src: `https://rutube.ru${u.pathname}${u.search}`.replace(/\s+/g, '') }
    }

    const m = p.match(/^\/video\/([^/]+)$/)
    if (m) {
      const id = m[1]
      if (!id) return { ok: false, error: 'Не удалось извлечь id видео RuTube' }
      return { ok: true, src: `https://rutube.ru/play/embed/${encodeURIComponent(id)}` }
    }

    return { ok: false, error: 'Для RuTube используйте ссылку вида /video/<id>/ или /play/embed/<id>' }
  }

  // VK
  if (!hostIs(u.hostname, ['vk.com', 'www.vk.com', 'm.vk.com', 'vkvideo.ru', 'www.vkvideo.ru'])) {
    return { ok: false, error: 'Разрешён только домен vk.com или vkvideo.ru' }
  }

  // Allow:
  // - official embed endpoint: /video_ext.php
  // - public video page: /video-<oid>_<id> (vkvideo.ru or vk.com)
  // We normalize page URLs into /video_ext.php?oid=...&id=...
  if (u.pathname !== '/video_ext.php') {
    // Handle share URLs like: https://vk.com/video?z=video-219351616_456239228%2F....
    if (u.pathname.replace(/\/+$/g, '') === '/video') {
      const z = String(u.searchParams.get('z') || '').trim()
      const mZ = z.match(/\bvideo(-?\d+)_([0-9]+)/)
      if (mZ) {
        const oid = mZ[1]
        const id = mZ[2]
        const baseHost = hostIs(u.hostname, ['vkvideo.ru', 'www.vkvideo.ru']) ? 'vkvideo.ru' : 'vk.com'
        const normalized = new URL(`https://${baseHost}/video_ext.php`)
        normalized.searchParams.set('oid', oid)
        normalized.searchParams.set('id', id)
        return { ok: true, src: normalized.toString() }
      }
    }

    const p = u.pathname.replace(/\/+$/g, '')
    const m = p.match(/^\/video(-?\d+)_([0-9]+)$/)
    if (!m) {
      return {
        ok: false,
        error:
          'Для VK вставьте ссылку на видео (https://vkvideo.ru/video-<oid>_<id>) или embed src из iframe (…/video_ext.php?oid=…&id=…)',
      }
    }

    const oid = m[1]
    const id = m[2]
    const baseHost = hostIs(u.hostname, ['vkvideo.ru', 'www.vkvideo.ru']) ? 'vkvideo.ru' : 'vk.com'
    const normalized = new URL(`https://${baseHost}/video_ext.php`)
    normalized.searchParams.set('oid', oid)
    normalized.searchParams.set('id', id)
    // Keep a couple of harmless params if present on the original URL
    for (const k of ['hash', 'hd', 'autoplay']) {
      const v = u.searchParams.get(k)
      if (v) normalized.searchParams.set(k, v)
    }
    return { ok: true, src: normalized.toString() }
  }

  // Basic param presence check (VK uses oid/id/hash; but hash is required for private embeds)
  const sp = u.searchParams
  const oid = sp.get('oid')
  const id = sp.get('id')
  if (!oid || !id) {
    return { ok: false, error: 'VK embed URL должен содержать параметры oid и id' }
  }

  // Force https
  u.protocol = 'https:'
  return { ok: true, src: u.toString() }
}

export function toSafeVideoEmbedFromAny(input: string):
  | { ok: true; provider: VideoProvider; src: string; normalizedUrl: string }
  | { ok: false; error: string } {
  const rawUrl = extractUrlFromIframeOrText(input)
  const u = safeUrl(rawUrl)
  if (!u) return { ok: false, error: 'Некорректный URL/iframe' }

  const host = u.hostname.toLowerCase()
  if (host.endsWith('rutube.ru')) {
    const r = toSafeVideoEmbedSrc('rutube', rawUrl)
    return r.ok ? { ok: true, provider: 'rutube', src: r.src, normalizedUrl: r.src } : r
  }

  if (host.endsWith('vk.com') || host.endsWith('vkvideo.ru')) {
    const r = toSafeVideoEmbedSrc('vk', rawUrl)
    return r.ok ? { ok: true, provider: 'vk', src: r.src, normalizedUrl: r.src } : r
  }

  if (host.endsWith('youtube.com') || host.endsWith('youtu.be')) {
    const r = toSafeVideoEmbedSrc('youtube', rawUrl)
    return r.ok ? { ok: true, provider: 'youtube', src: r.src, normalizedUrl: r.src } : r
  }

  return { ok: false, error: 'Разрешены только RuTube, VK или YouTube' }
}
