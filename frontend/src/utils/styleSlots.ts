import type { CSSProperties } from 'react'
import type { GlobalDesign, StyleSlotRoleId } from '@/types'

function resolveLegacyStyleSlotRoleId(roleId: StyleSlotRoleId): StyleSlotRoleId {
  // Backward compatibility: keep legacy ids working.
  if (roleId === 'h0') return 'heading'
  if (roleId === 'h1') return 'heading'
  if (roleId === 'h2') return 'subheading'
  if (roleId === 'h3') return 'subheading'
  return roleId
}

export function getStyleSlotRoleClassName(roleId: StyleSlotRoleId): string {
  switch (roleId) {
    case 'h0':
      return 'nb-h0'
    case 'h1':
      return 'nb-h1'
    case 'h2':
      return 'nb-h2'
    case 'h3':
      return 'nb-h3'
    case 'h4':
      return 'nb-h4'
    case 'heading':
      return 'nb-h1'
    case 'subheading':
      return 'nb-h2'
    case 'body':
      return 'nb-body'
    case 'caption':
      return 'nb-caption'
    case 'buttonPrimary':
    case 'buttonSecondary':
      return ''
    default:
      return ''
  }
}

export function buildStyleSlotInlineStyle(globalDesign: GlobalDesign | undefined, roleId: StyleSlotRoleId): CSSProperties {
  const roles = (globalDesign as any)?.styleSlots?.roles
  const role = roles?.[roleId] || roles?.[resolveLegacyStyleSlotRoleId(roleId)]
  if (!role || typeof role !== 'object') return {}

  const style: CSSProperties = {}

  const text = (role as any).text
  if (text && typeof text === 'object') {
    if (text.fontFamily) style.fontFamily = String(text.fontFamily)
    if (text.color) style.color = String(text.color)
    if (typeof text.weight === 'number') style.fontWeight = text.weight as any
    if (typeof text.letterSpacing === 'number') style.letterSpacing = `${text.letterSpacing}em`
    if (typeof text.lineHeight === 'number') style.lineHeight = text.lineHeight as any
  }

  const button = (role as any).button
  if (button && typeof button === 'object') {
    if (button.bgColor) (style as any).backgroundColor = String(button.bgColor)
    if (button.textColor) style.color = String(button.textColor)
    if (button.borderColor) (style as any).borderColor = String(button.borderColor)
    if (typeof button.radius === 'number') (style as any).borderRadius = `${button.radius}px`
  }

  return style
}
