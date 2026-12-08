export type VideoProvider = 'rutube' | 'vk' | 'kinescope' | 'unknown'

function withProtocol(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

function safeUrl(raw?: string): URL | null {
  if (!raw) return null
  try {
    return new URL(withProtocol(String(raw)))
  } catch {
    return null
  }
}

export function getVideoEmbedUrl(raw?: string): { provider: VideoProvider; embedUrl: string | null } {
  const url = safeUrl(raw)
  if (!url) return { provider: 'unknown', embedUrl: null }

  const host = url.hostname.replace(/^www\./i, '')
  const path = url.pathname || ''

  if (host.endsWith('rutube.ru')) {
    if (path.includes('/play/embed/')) {
      return { provider: 'rutube', embedUrl: url.toString() }
    }

    const m = path.match(/\/video\/([a-z0-9]+)/i)
    if (m?.[1]) {
      return { provider: 'rutube', embedUrl: `https://rutube.ru/play/embed/${m[1]}` }
    }
  }

  if (host.endsWith('vkvideo.ru') || host.endsWith('vk.com') || host.endsWith('vk.ru')) {
    if (path.includes('/video_ext.php')) {
      return { provider: 'vk', embedUrl: url.toString() }
    }

    const m = path.match(/\/(video|clip)-?(\d+)_([0-9]+)/)
    if (m?.[2] && m?.[3]) {
      return {
        provider: 'vk',
        embedUrl: `https://vk.com/video_ext.php?oid=-${m[2]}&id=${m[3]}`,
      }
    }

    const oid = url.searchParams.get('oid')
    const id = url.searchParams.get('id')
    if (oid && id) {
      return {
        provider: 'vk',
        embedUrl: `https://vk.com/video_ext.php?oid=${oid}&id=${id}`,
      }
    }
  }

  if (host.includes('kinescope')) {
    if (path.includes('/embed/')) {
      return { provider: 'kinescope', embedUrl: url.toString() }
    }

    const m = path.match(/\/([a-z0-9_-]{6,})/i)
    if (m?.[1]) {
      return { provider: 'kinescope', embedUrl: `https://${host}/embed/${m[1]}` }
    }
  }

  return { provider: 'unknown', embedUrl: url.toString() }
}
