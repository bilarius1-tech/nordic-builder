import type { Project } from '@/types'
import { getOverlayDefinition } from './registry'

function escapeAttr(s: unknown) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeEncodeConfig(obj: any) {
  try {
    return encodeURIComponent(JSON.stringify(obj ?? {}))
  } catch {
    return encodeURIComponent('{}')
  }
}

export function buildOverlaysExportHtml(project: Project): string {
  const settings: any = (project as any)?.settings || {}
  const overlays = Array.isArray(settings.overlays) ? settings.overlays : []
  const forms = Array.isArray(settings.forms) ? settings.forms : []
  const formById = new Map<string, any>()
  for (const f of forms) {
    const id = String(f?.id || '').trim()
    if (id) formById.set(id, f)
  }

  const htmlParts: string[] = []

  for (const ov of overlays) {
    if (!ov) continue
    if (ov.enabled === false) continue

    const id = String(ov.id || '')
    const type = String(ov.type || '')
    if (!id || !type) continue

    const def = getOverlayDefinition(type)
    if (!def) continue

    let data = ov.data || {}

    // popup-lead-form can reference a project-level form (settings.forms).
    // During export we inject the resolved form into overlay data, so definition.exportHtml
    // can render fields and use the formKey.
    if (type === 'popup-lead-form') {
      const d: any = data && typeof data === 'object' ? { ...data } : {}
      const formId = String(d.formId || '').trim()
      if (formId && formById.has(formId)) {
        const f = formById.get(formId)
        d.__form = f
        // Always inherit formKey from the selected project form.
        // Telegram recipients/subscriptions are bound to formKey at the form level.
        if (String(f?.formKey || '').trim()) {
          d.formKey = String(f.formKey)
        }
      }
      data = d
    }
    const config = {
      ...(data || {}),
      __overlayId: id,
      __overlayType: type,
      __version: String(data?.consentVersion || data?.version || 'v1'),
    }

    // Wrap root with the standard attributes so runtime can discover it.
    // Note: definition.exportHtml may already include these, but we keep it simple and consistent here.
    const inner = def.exportHtml({ ...data, __config: config, __encoded: safeEncodeConfig(config) }, { id })
    htmlParts.push(inner)
  }

  if (!htmlParts.length) return ''

  return `\n<div data-nb-overlays-root="1">\n${htmlParts.join('\n')}\n</div>\n`
}

export function buildOverlayRootAttrs({ id, type, encodedConfig }: { id: string; type: string; encodedConfig: string }) {
  return (
    `data-nb-overlay="1" ` +
    `data-nb-overlay-id="${escapeAttr(id)}" ` +
    `data-nb-overlay-type="${escapeAttr(type)}" ` +
    `data-nb-overlay-config="${escapeAttr(encodedConfig)}"`
  )
}
