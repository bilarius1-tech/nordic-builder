import type { Project, Page } from '@/types'
import { useEffect, useMemo, useState } from 'react'
import { computeSeoReport, type SeoIssue } from '@utils/seoAssistant'
import { auditHeadings, type HeadingsAudit } from '@utils/headingsAudit'
import { useEditorStore } from '@/store/editorStore'
import type { Element, TextElement } from '@/types/elements'

function severityStyles(sev: SeoIssue['severity']) {
  if (sev === 'good') return { dot: 'bg-pine', text: 'text-pine' }
  if (sev === 'warn') return { dot: 'bg-amber-500', text: 'text-amber-700' }
  return { dot: 'bg-red-500', text: 'text-red-600' }
}

export default function SeoAssistantPanel({ project, page }: { project: Project; page: Page }) {
  const report = useMemo(() => computeSeoReport(project, page.id), [project, page.id])
  const [headings, setHeadings] = useState<HeadingsAudit | null>(null)

  const selectedElement = useEditorStore((s) => s.selectedElement)
  const updateElement = useEditorStore((s) => s.updateElement)

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      const root = document.querySelector('[data-nb-canvas-root]')
      const next = auditHeadings(root)
      if (!cancelled) setHeadings(next)
    }

    run()
    return () => {
      cancelled = true
    }
  }, [project, page.id])

  const headingIssues = useMemo<SeoIssue[]>(() => {
    const h = headings
    if (!h) return []

    const issues: SeoIssue[] = []

    if (h.h1Count === 0) {
      issues.push({
        id: 'headings-h1-missing',
        severity: 'bad',
        title: 'На странице нет H1',
        detail: 'Добавьте один главный заголовок (обычно в Hero или текстовом элементе с тегом H1).',
        points: 10,
      })
    } else if (h.h1Count > 1) {
      issues.push({
        id: 'headings-h1-multiple',
        severity: 'bad',
        title: `Слишком много H1 (${h.h1Count})`,
        detail: 'Оставьте один H1 на страницу — остальное переведите в H2/H3.',
        points: 10,
      })
    } else {
      issues.push({
        id: 'headings-h1-ok',
        severity: 'good',
        title: 'H1 в порядке (1 на страницу)',
        points: 10,
      })
    }

    if (h.skippedTransitions.length > 0) {
      const first = h.skippedTransitions[0]
      const fromLabel = `${first.from.tag.toUpperCase()}`
      const toLabel = `${first.to.tag.toUpperCase()}`
      const fromText = first.from.text ? `«${first.from.text.slice(0, 60)}»` : ''
      const toText = first.to.text ? `«${first.to.text.slice(0, 60)}»` : ''
      issues.push({
        id: 'headings-skips',
        severity: 'warn',
        title: 'Есть перескоки уровней заголовков',
        detail: `Например: ${fromLabel} → ${toLabel} ${fromText} → ${toText}.`,
        points: 5,
      })
    } else {
      issues.push({
        id: 'headings-no-skips',
        severity: 'good',
        title: 'Иерархия заголовков без перескоков',
        points: 5,
      })
    }

    return issues
  }, [headings])

  const canPromoteSelectedToH1 = useMemo(() => {
    if (!selectedElement) return false
    if (selectedElement.element?.type !== 'text') return false
    const t = selectedElement.element as TextElement
    const currentTag = String(t.props?.tag || 'p').toLowerCase()
    return currentTag !== 'h1'
  }, [selectedElement])

  const elementBasedH1s = useMemo(() => {
    const h = headings
    if (!h) return []
    return h.headings.filter((x) => x.tag === 'h1' && x.blockId && x.elementId)
  }, [headings])

  const elementBasedHeadings = useMemo(() => {
    const h = headings
    if (!h) return []
    return h.headings.filter((x) => x.blockId && x.elementId)
  }, [headings])

  const canPromoteFirstHeadingToH1 = useMemo(() => {
    if (!headings) return false
    if (headings.h1Count > 0) return false
    return elementBasedHeadings.some((x) => x.level >= 2)
  }, [headings, elementBasedHeadings])

  const canDemoteExtraH1s = useMemo(() => {
    if (!headings) return false
    if (headings.h1Count <= 1) return false
    return elementBasedH1s.length >= 2
  }, [headings, elementBasedH1s])

  const canFixSkips = useMemo(() => {
    if (!headings) return false
    return headings.skippedTransitions.some((t) => t.to.blockId && t.to.elementId)
  }, [headings])

  const canFixAll = canPromoteFirstHeadingToH1 || canDemoteExtraH1s || canFixSkips || canPromoteSelectedToH1

  const applyPromoteSelectedToH1 = () => {
    if (!selectedElement) return
    const { blockId, elementId } = selectedElement
    updateElement(blockId, elementId, (el: Element) => {
      if (el.type !== 'text') return {}
      const t = el as TextElement
      return { type: 'text', props: { ...t.props, tag: 'h1' } }
    })
  }

  const applyPromoteFirstHeadingToH1 = () => {
    if (!headings) return
    const first = elementBasedHeadings.find((x) => x.level >= 2)
    if (!first?.blockId || !first?.elementId) return

    updateElement(first.blockId, first.elementId, (el: Element) => {
      if (el.type !== 'text') return {}
      const t = el as TextElement
      return { type: 'text', props: { ...t.props, tag: 'h1' } }
    })
  }

  const applyDemoteExtraH1s = () => {
    if (!headings) return
    const h1s = headings.headings.filter((x) => x.tag === 'h1')
    // Keep the first H1 in DOM order; demote others if they are element-based.
    const rest = h1s.slice(1).filter((x) => x.blockId && x.elementId)
    for (const h of rest) {
      updateElement(h.blockId as string, h.elementId as string, (el: Element) => {
        if (el.type !== 'text') return {}
        const t = el as TextElement
        return { type: 'text', props: { ...t.props, tag: 'h2' } }
      })
    }
  }

  const applyFixSkips = () => {
    if (!headings) return
    for (const tr of headings.skippedTransitions) {
      const from = tr.from
      const to = tr.to
      if (!to.blockId || !to.elementId) continue

      const desiredLevel = Math.min(6, Math.max(1, (from.level || 1) + 1))
      const desiredTag = `h${desiredLevel}` as TextElement['props']['tag']

      updateElement(to.blockId, to.elementId, (el: Element) => {
        if (el.type !== 'text') return {}
        const t = el as TextElement
        return { type: 'text', props: { ...t.props, tag: desiredTag } }
      })
    }
  }

  const applyFixAll = async () => {
    // Order matters: ensure H1 exists, then demote extras, then fix hierarchy.
    if (headings?.h1Count === 0) {
      if (canPromoteSelectedToH1) applyPromoteSelectedToH1()
      else if (canPromoteFirstHeadingToH1) applyPromoteFirstHeadingToH1()
    }

    // Give the store a tick (helps keep audits consistent in UI)
    await new Promise<void>((r) => setTimeout(() => r(), 0))

    if (canDemoteExtraH1s) applyDemoteExtraH1s()
    await new Promise<void>((r) => setTimeout(() => r(), 0))

    if (canFixSkips) applyFixSkips()
  }

  const combinedIssues = useMemo(() => {
    const rank: Record<SeoIssue['severity'], number> = { bad: 0, warn: 1, good: 2 }
    return [...headingIssues, ...report.issues].sort((a, b) => {
      const r = rank[a.severity] - rank[b.severity]
      if (r !== 0) return r
      return b.points - a.points
    })
  }, [headingIssues, report.issues])

  const structureScore = useMemo(() => {
    if (!headings) return 50
    let score = 0
    // H1 = 60pt
    if (headings.h1Count === 1) score += 60
    else if (headings.h1Count > 1) score += 10
    // no skips = 40pt
    if (headings.skippedTransitions.length === 0) score += 40
    else score += 10
    return Math.max(0, Math.min(100, Math.round(score)))
  }, [headings])

  const overall = useMemo(() => {
    // Give SEO the majority weight, but let heading structure influence the final score.
    const blended = Math.round(report.overall * 0.9 + structureScore * 0.1)
    return Math.max(0, Math.min(100, blended))
  }, [report.overall, structureScore])

  return (
    <div className="rounded-xl border border-light-gray bg-snow p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-night">AI консультант</div>
          <div className="text-xs text-slate mt-1">Оценка: {overall}% (сайт {report.site}% / страница {report.page}% / структура {structureScore}%)</div>
          {report.canonical ? (
            <div className="text-xs text-slate mt-1">Canonical: <span className="font-mono">{report.canonical}</span></div>
          ) : (
            <div className="text-xs text-amber-700 mt-1">Canonical: задайте URL сайта в настройках</div>
          )}

          {headings ? (
            <div className="text-xs text-slate mt-1">
              Заголовки: H1 {headings.counts.h1}, H2 {headings.counts.h2}, H3 {headings.counts.h3}, H4 {headings.counts.h4}
              {headings.counts.h5 || headings.counts.h6 ? `, H5 ${headings.counts.h5}, H6 ${headings.counts.h6}` : ''}
            </div>
          ) : (
            <div className="text-xs text-slate mt-1">Заголовки: анализирую структуру…</div>
          )}
        </div>

        <div className="min-w-[140px]">
          <div className="h-2 rounded bg-light-gray overflow-hidden">
            <div className="h-2 bg-pine" style={{ width: `${overall}%` }} />
          </div>
          <div className="text-[11px] text-slate mt-1">Цель: 85%+</div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {canFixAll ? (
          <button
            type="button"
            onClick={() => void applyFixAll()}
            className="px-3 py-2 rounded-lg bg-pine text-white text-xs hover:bg-pine/90 transition"
            title="Автоматически исправит то, что можно исправить безопасно (element-based заголовки)"
          >
            Исправить всё (что возможно)
          </button>
        ) : null}

        {canPromoteSelectedToH1 ? (
          <button
            type="button"
            onClick={applyPromoteSelectedToH1}
            className="px-3 py-2 rounded-lg bg-white border border-light-gray text-xs text-night hover:bg-light-gray/40 transition"
            title="Сделать выбранный текст H1 (для element-based блоков)"
          >
            Сделать выбранный текст H1
          </button>
        ) : null}

        {canPromoteFirstHeadingToH1 ? (
          <button
            type="button"
            onClick={applyPromoteFirstHeadingToH1}
            className="px-3 py-2 rounded-lg bg-white border border-light-gray text-xs text-night hover:bg-light-gray/40 transition"
            title="Если на странице нет H1 — повысить первый найденный заголовок (element-based) до H1"
          >
            Сделать первый заголовок H1
          </button>
        ) : null}

        {canDemoteExtraH1s ? (
          <button
            type="button"
            onClick={applyDemoteExtraH1s}
            className="px-3 py-2 rounded-lg bg-white border border-light-gray text-xs text-night hover:bg-light-gray/40 transition"
            title="Оставит первый H1, остальные (element-based) понизит до H2"
          >
            Понизить лишние H1 → H2
          </button>
        ) : null}

        {canFixSkips ? (
          <button
            type="button"
            onClick={applyFixSkips}
            className="px-3 py-2 rounded-lg bg-white border border-light-gray text-xs text-night hover:bg-light-gray/40 transition"
            title="Попробует исправить перескоки (например H2→H4 станет H3) для element-based заголовков"
          >
            Исправить перескоки уровней
          </button>
        ) : null}
      </div>

      {headings && headings.h1Count > 1 && !canDemoteExtraH1s ? (
        <div className="mt-2 text-[11px] text-amber-700">
          Авто-исправление доступно только для element-based заголовков (с выбором элементов). Для schema-driven блоков исправляйте заголовки в настройках блока.
        </div>
      ) : null}

      <div className="mt-4 space-y-2">
        {combinedIssues.slice(0, 8).map((it) => {
          const s = severityStyles(it.severity)
          return (
            <div key={it.id} className="flex items-start gap-3">
              <div className={`mt-1.5 w-2 h-2 rounded-full ${s.dot}`} />
              <div className="min-w-0">
                <div className="text-xs text-night">
                  {it.title} <span className={`ml-2 ${s.text}`}>({it.points}п)</span>
                </div>
                {it.detail ? <div className="text-[11px] text-slate mt-0.5">{it.detail}</div> : null}
              </div>
            </div>
          )
        })}

        <div className="text-[11px] text-slate pt-2 border-t border-light-gray">
          Подсказки сейчас эвристические (без внешнего API). Дальше можно подключить LLM по ключу и генерировать Title/Description и план структуры.
        </div>
      </div>
    </div>
  )
}
