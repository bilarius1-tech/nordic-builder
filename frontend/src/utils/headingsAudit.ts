export type HeadingItem = {
  tag: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  level: number
  text: string
  elementId?: string
  blockId?: string
}

export type HeadingsAudit = {
  headings: HeadingItem[]
  counts: Record<HeadingItem['tag'], number>
  hasH1: boolean
  h1Count: number
  skippedTransitions: Array<{ from: HeadingItem; to: HeadingItem }>
}

function headingLevel(tag: string): number {
  const m = String(tag || '').toLowerCase().match(/^h([1-6])$/)
  return m ? Number(m[1]) : 0
}

function getTextFromElement(el: Element): string {
  const raw = (el.textContent || '').replace(/\s+/g, ' ').trim()
  return raw
}

export function auditHeadings(root: Element | null | undefined): HeadingsAudit {
  const counts: HeadingsAudit['counts'] = { h1: 0, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0 }
  const headings: HeadingItem[] = []

  if (root) {
    const nodes = Array.from(root.querySelectorAll('h1,h2,h3,h4,h5,h6'))
    for (const el of nodes) {
      const tag = String(el.tagName || '').toLowerCase() as HeadingItem['tag']
      const level = headingLevel(tag)
      if (!level) continue

      const text = getTextFromElement(el)
      const elementId = (el as HTMLElement | null)?.dataset?.elementId
      const blockId = ((el as HTMLElement | null)?.closest?.('[data-block-id]') as HTMLElement | null)?.dataset?.blockId

      headings.push({ tag, level, text, elementId: elementId || undefined, blockId: blockId || undefined })
      counts[tag] = (counts[tag] || 0) + 1
    }
  }

  const skippedTransitions: HeadingsAudit['skippedTransitions'] = []
  for (let i = 1; i < headings.length; i++) {
    const prev = headings[i - 1]
    const next = headings[i]
    if (next.level > prev.level + 1) {
      skippedTransitions.push({ from: prev, to: next })
    }
  }

  const h1Count = counts.h1 || 0
  return {
    headings,
    counts,
    hasH1: h1Count > 0,
    h1Count,
    skippedTransitions,
  }
}
