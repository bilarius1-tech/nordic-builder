import clsx from 'clsx'

export type ComparisonRow = {
  feature: string
  typical: string
  nordic: string
}

export default function ComparisonTable({
  rows,
  className,
}: {
  rows: ComparisonRow[]
  className?: string
}) {
  return (
    <div className={clsx('overflow-hidden rounded-2xl border border-border bg-card', className)}>
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-muted/40">
            <th className="text-left p-3 text-xs font-semibold text-muted-foreground border-b border-border">Тема</th>
            <th className="text-left p-3 text-xs font-semibold text-muted-foreground border-b border-border">Обычный конструктор</th>
            <th className="text-left p-3 text-xs font-semibold text-muted-foreground border-b border-border">Nordic Kit</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => (
            <tr key={`${r.feature}-${idx}`} className={idx % 2 === 0 ? 'bg-card' : 'bg-muted/20'}>
              <td className="align-top p-3 text-sm font-semibold text-foreground border-b border-border">{r.feature}</td>
              <td className="align-top p-3 text-sm text-muted-foreground border-b border-border">{r.typical}</td>
              <td className="align-top p-3 text-sm text-foreground border-b border-border">{r.nordic}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
