import type { ReactNode } from 'react'
import { SectionBackgroundMediaLayer } from '@/blocks/_shared/SectionBackgroundMediaLayer'

type Props = {
  data: any
  children?: ReactNode
  resolveUrl?: (url: string) => string
}

export function SectionBackgroundMediaFrame({ data, children, resolveUrl }: Props) {
  const hasVideoBg = String(data?.backgroundMode || '').trim() === 'video' && !!String(data?.sectionBgVideoSrc || '').trim()
  if (!hasVideoBg) return <>{children}</>

  return (
    <div className="relative">
      <SectionBackgroundMediaLayer data={data} resolveUrl={resolveUrl} />
      <div className="relative z-[1]">{children}</div>
    </div>
  )
}
