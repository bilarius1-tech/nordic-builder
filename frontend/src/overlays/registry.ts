import CookieBarOverlay from './cookie-bar/definition'
import BottomGlassOverlay from './bottom-glass/definition'
import FloatingSocialOverlay from './floating-social/definition'
import PopupEmbedOverlay from './popup-embed/definition'
import PopupModalOverlay from './popup-modal/definition'
import PopupLeadFormOverlay from './popup-lead-form/definition'
import SmoothScrollOverlay from './smooth-scroll/definition'
import StickyCtaOverlay from './sticky-cta/definition'
import VideoWidgetOverlay from './video-widget/definition'

import type { ComponentType } from 'react'

export type OverlayAvailability = 'free' | 'paid'

export type OverlayDefinition = {
  type: string
  title: string
  category: 'consent' | 'social' | 'promo' | 'utility'
  availability: OverlayAvailability
  defaults: Record<string, any>
  schema: any
  Editor: ComponentType<{ data: any }>
  exportHtml: (data: any, ctx: { id: string }) => string
}

export const overlayRegistry: Record<string, OverlayDefinition> = {
  [BottomGlassOverlay.type]: BottomGlassOverlay,
  [CookieBarOverlay.type]: CookieBarOverlay,
  [FloatingSocialOverlay.type]: FloatingSocialOverlay,
  [PopupEmbedOverlay.type]: PopupEmbedOverlay,
  [PopupModalOverlay.type]: PopupModalOverlay,
  [PopupLeadFormOverlay.type]: PopupLeadFormOverlay,
  [SmoothScrollOverlay.type]: SmoothScrollOverlay,
  [StickyCtaOverlay.type]: StickyCtaOverlay,
  [VideoWidgetOverlay.type]: VideoWidgetOverlay,
}

export function listOverlayDefinitions(): OverlayDefinition[] {
  return Object.values(overlayRegistry)
}

export function getOverlayDefinition(type: string): OverlayDefinition | null {
  const t = String(type || '')
  return overlayRegistry[t] || null
}
