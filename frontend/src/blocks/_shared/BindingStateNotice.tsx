import type { ContentBindingState } from '@/types'

export function BindingStateNotice({
  state,
  emptyLabel = 'InstantCMS не вернул элементов для этого блока.',
}: {
  state?: ContentBindingState
  emptyLabel?: string
}) {
  if (!state || state.status === 'manual' || state.status === 'resolved') return null

  const text =
    state.status === 'loading'
      ? state.message || 'Загрузка live-контента…'
      : state.status === 'empty'
        ? state.message || emptyLabel
        : state.message || 'Не удалось получить live-контент.'

  const tone =
    state.status === 'error'
      ? 'border-red-200 bg-red-50 text-red-700'
      : 'border-amber-200 bg-amber-50 text-amber-700'

  return (
    <div className={`mb-5 rounded-xl border px-4 py-3 text-sm ${tone}`}>
      {text}
    </div>
  )
}
