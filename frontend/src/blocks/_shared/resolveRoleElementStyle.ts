import type { CSSProperties } from 'react'
import type { GlobalDesign, StyleSlotRoleId } from '@/types'
import type { ElementOverridesMap, ResolveElementStyleKind } from '@/blocks/_shared/elementOverrideStyles'
import { resolveElementStyle } from '@/blocks/_shared/elementOverrideStyles'
import { buildStyleSlotInlineStyle } from '@/utils/styleSlots'

/**
 * Convenience helper: Global Design role style + block base style + element overrides.
 * Priority: role/base < element overrides.
 */
export function resolveRoleElementStyle(
  globalDesign: GlobalDesign | undefined,
  elements: ElementOverridesMap | undefined,
  elementKey: string,
  kind: ResolveElementStyleKind,
  roleId: StyleSlotRoleId,
  baseStyle?: CSSProperties,
  opts?: { borderFromBg?: boolean },
): CSSProperties {
  const roleStyle = buildStyleSlotInlineStyle(globalDesign, roleId)
  const mergedBase = baseStyle ? { ...roleStyle, ...baseStyle } : roleStyle
  return resolveElementStyle(elements, elementKey, kind, mergedBase, opts)
}
