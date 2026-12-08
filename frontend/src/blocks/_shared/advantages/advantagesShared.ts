import type React from 'react'
import { normalizeLink as normalizeLinkContract } from '@/utils/linkContract'

type LinkValue = {
  kind: 'none' | 'external' | 'internal' | 'scroll' | 'phone' | 'email' | 'custom'
  href?: string
  target?: '_self' | '_blank'
}

type IconValue = {
  icon?: string
  style?: string
  color?: string
}

export type { LinkValue, IconValue }

export function normalizeLink(link: unknown): { href?: string; target?: '_self' | '_blank' } {
  const n = normalizeLinkContract(link)
  return { href: n.href, target: n.target }
}

export function toBgStyle(d: any): React.CSSProperties {
  if (d?.backgroundType === 'image' && d?.backgroundImage) {
    const opacity = Math.max(0, Math.min(100, parseInt(d.imageOverlayOpacity || '35', 10)))
    const overlay = d.imageOverlay ? `linear-gradient(rgba(0,0,0,${opacity / 100}), rgba(0,0,0,${opacity / 100}))` : ''
    const bg = overlay ? `${overlay}, url(${d.backgroundImage})` : `url(${d.backgroundImage})`
    return { backgroundImage: bg, backgroundSize: 'cover', backgroundPosition: 'center' }
  }
  if (d?.backgroundType === 'color') return { backgroundColor: d.backgroundColor || '#F6F7F5' }
  return { backgroundImage: `linear-gradient(135deg, ${d.gradientStart || '#F6F7F5'}, ${d.gradientEnd || '#E7ECE8'})` }
}

export function iconParts(v: unknown, fallbackColor: string): { className: string; color: string } {
  if (typeof v === 'string') {
    const iconRef = v.trim()
    const color = String(fallbackColor || '#2C5F2D').trim() || (fallbackColor || '#2C5F2D')
    return {
      className: iconRef,
      color,
    }
  }
  const val = v as IconValue
  const icon = String(val?.icon || '').trim()
  const style = String(val?.style || 'fas').trim() || 'fas'
  const color = String(val?.color || fallbackColor || '#2C5F2D').trim() || (fallbackColor || '#2C5F2D')
  return {
    className: icon ? (icon.includes(' ') || icon.includes(':') ? icon : `${style} ${icon}`) : '',
    color,
  }
}
