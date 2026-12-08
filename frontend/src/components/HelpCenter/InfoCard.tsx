import clsx from 'clsx'

type InfoCardTone = 'important' | 'tip' | 'benefit'

const TONE_META: Record<InfoCardTone, { label: string; borderClass: string }> = {
  important: { label: 'Важно', borderClass: 'border-wood' },
  tip: { label: 'Совет', borderClass: 'border-sky' },
  benefit: { label: 'Преимущество', borderClass: 'border-wood' },
}

export default function InfoCard({
  tone = 'important',
  title,
  children,
  className,
}: {
  tone?: InfoCardTone
  title?: string
  children: React.ReactNode
  className?: string
}) {
  const meta = TONE_META[tone] || TONE_META.important

  return (
    <div
      className={clsx(
        'rounded-2xl border border-border bg-muted/40 p-4',
        'border-l-4',
        meta.borderClass,
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-foreground border border-border">
          {meta.label}
        </span>
        {title ? <div className="text-sm font-semibold text-foreground">{title}</div> : null}
      </div>
      <div className="mt-2 text-sm text-muted-foreground leading-relaxed">{children}</div>
    </div>
  )
}
