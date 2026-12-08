import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import type { Project } from '@/types'
import NbIcon from '@components/UI/NbIcon'
import {
  createProjectSnapshot,
  deleteProjectSnapshot,
  getProjectSnapshotProject,
  listProjectSnapshots,
  pruneProjectSnapshots,
  type ProjectSnapshotMeta,
} from '@/utils/projectSnapshotsDb'
import { useEditorStore } from '@store/editorStore'

interface ProjectHistoryModalProps {
  isOpen: boolean
  onClose: () => void
}

function formatTs(ts: number) {
  try {
    return new Date(ts).toLocaleString('ru-RU')
  } catch {
    return String(ts)
  }
}

function reasonLabel(r: ProjectSnapshotMeta['reason']) {
  if (r === 'manual') return 'Ручной'
  if (r === 'auto:session-start') return 'Авто: старт сессии'
  if (r === 'auto:before-export') return 'Авто: перед экспортом'
  if (r === 'auto:before-migration') return 'Авто: перед миграцией'
  if (r === 'auto:import') return 'Авто: импорт'
  return r
}

type ProjectSummary = {
  name: string
  pagesCount: number
  publishedCount: number
  blocksTotal: number
  homeBlocks: number
  modified: string
  migrationVersion: number | null
}

function summarizeProject(p: Project | null): ProjectSummary {
  const pages: any[] = Array.isArray((p as any)?.pages) ? ((p as any).pages as any[]) : []
  const publishedCount = pages.filter((x) => x?.published !== false).length
  const blocksTotal = pages.reduce((acc, page) => {
    const blocks = Array.isArray(page?.blocks) ? page.blocks : []
    return acc + blocks.length
  }, 0)
  const homeBlocks = (() => {
    const first = pages[0]
    const blocks = Array.isArray(first?.blocks) ? first.blocks : []
    return blocks.length
  })()
  return {
    name: String((p as any)?.projectName || '').trim() || 'Без названия',
    pagesCount: pages.length,
    publishedCount,
    blocksTotal,
    homeBlocks,
    modified: String((p as any)?.modified || '').trim(),
    migrationVersion: typeof (p as any)?._migrationVersion === 'number' ? (p as any)._migrationVersion : null,
  }
}

function formatIso(iso: string): string {
  try {
    if (!iso) return ''
    return new Date(iso).toLocaleString('ru-RU')
  } catch {
    return String(iso || '')
  }
}

export default function ProjectHistoryModal({ isOpen, onClose }: ProjectHistoryModalProps) {
  const project = useEditorStore((s) => s.project)
  const loadProject = useEditorStore((s) => s.loadProject)

  const [snapshots, setSnapshots] = useState<ProjectSnapshotMeta[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isBusyId, setIsBusyId] = useState<string | null>(null)

  const [restoreDialog, setRestoreDialog] = useState<null | {
    id: string
    meta: ProjectSnapshotMeta
    snapshotProject: Project
  }>(null)
  const [isRestoreBusy, setIsRestoreBusy] = useState(false)

  const sessionStartSnapshot = useMemo(() => {
    return snapshots.find((s) => s.reason === 'auto:session-start') || null
  }, [snapshots])

  const refresh = async () => {
    setIsLoading(true)
    try {
      const list = await listProjectSnapshots(80)
      setSnapshots(list)
    } catch (e) {
      console.error(e)
      toast.error('Не удалось загрузить историю')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!isOpen) return
    void refresh()
  }, [isOpen])

  const createManualSnapshot = async () => {
    if (!project) return
    const label = prompt('Название точки восстановления:', `Снапшот ${new Date().toLocaleDateString('ru-RU')}`)
    if (!label) return

    try {
      await createProjectSnapshot({ project: project as Project, label, reason: 'manual' })
      await pruneProjectSnapshots(80)
      toast.success('Снапшот сохранён')
      await refresh()
    } catch (e) {
      console.error(e)
      toast.error('Не удалось создать снапшот')
    }
  }

  const openRestoreDialog = async (meta: ProjectSnapshotMeta) => {
    setIsBusyId(meta.id)
    try {
      const p = await getProjectSnapshotProject(meta.id)
      if (!p) {
        toast.error('Не удалось прочитать снапшот')
        return
      }
      setRestoreDialog({ id: meta.id, meta, snapshotProject: p })
    } catch (e) {
      console.error(e)
      toast.error('Не удалось подготовить откат')
    } finally {
      setIsBusyId(null)
    }
  }

  const createSnapshotBeforeRestore = async () => {
    if (!project || !restoreDialog) return
    setIsRestoreBusy(true)
    try {
      await createProjectSnapshot({
        project: project as Project,
        label: `Перед откатом → ${String(restoreDialog.meta.label || '').trim() || 'снапшот'}`,
        reason: 'manual',
      })
      await pruneProjectSnapshots(80)
      toast.success('Снапшот перед откатом сохранён')
      await refresh()
    } catch (e) {
      console.error(e)
      toast.error('Не удалось создать снапшот перед откатом')
    } finally {
      setIsRestoreBusy(false)
    }
  }

  const confirmRestore = async () => {
    if (!restoreDialog) return
    setIsRestoreBusy(true)
    try {
      loadProject(restoreDialog.snapshotProject)
      toast.success('Проект восстановлен из снапшота')
      setRestoreDialog(null)
      onClose()
    } catch (e) {
      console.error(e)
      toast.error('Не удалось восстановить проект')
    } finally {
      setIsRestoreBusy(false)
    }
  }

  const deleteSnapshot = async (id: string) => {
    if (!confirm('Удалить снапшот?')) return
    setIsBusyId(id)
    try {
      await deleteProjectSnapshot(id)
      toast.success('Снапшот удалён')
      await refresh()
    } catch (e) {
      console.error(e)
      toast.error('Не удалось удалить снапшот')
    } finally {
      setIsBusyId(null)
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[110000] flex items-center justify-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative bg-white rounded-2xl shadow-xl w-[720px] max-w-[96vw] p-5" onMouseDown={(e) => e.stopPropagation()}>
        {restoreDialog ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onMouseDown={() => setRestoreDialog(null)} />
            <div className="relative w-[620px] max-w-[94vw] rounded-2xl bg-white shadow-xl border border-light-gray p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-night">Подтвердите откат</div>
                  <div className="text-xs text-slate mt-1">
                    Текущий проект будет заменён выбранной точкой восстановления.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRestoreDialog(null)}
                  className="text-slate hover:text-night"
                  title="Закрыть"
                  disabled={isRestoreBusy}
                >
                  <NbIcon icon="x" size={18} />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                {(() => {
                  const cur = summarizeProject(project as any)
                  const next = summarizeProject(restoreDialog.snapshotProject)
                  const deltaPages = next.pagesCount - cur.pagesCount
                  const deltaPublished = next.publishedCount - cur.publishedCount
                  const deltaBlocksTotal = next.blocksTotal - cur.blocksTotal
                  const deltaHomeBlocks = next.homeBlocks - cur.homeBlocks

                  const Delta = ({ v }: { v: number }) => {
                    if (!v) return <span className="text-xs text-slate">(без изменений)</span>
                    return <span className={`text-xs ${v > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{v > 0 ? `(+${v})` : `(${v})`}</span>
                  }

                  const Card = ({ title, s }: { title: string; s: ProjectSummary }) => (
                    <div className="rounded-xl border border-light-gray p-4">
                      <div className="text-xs font-semibold text-night">{title}</div>
                      <div className="mt-2 text-sm font-semibold text-night truncate">{s.name}</div>
                      <div className="mt-2 text-xs text-slate space-y-1">
                        <div className="flex items-center justify-between gap-3">
                          <span>Страниц</span>
                          <span className="tabular-nums text-night">{s.pagesCount}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span>Опубликовано</span>
                          <span className="tabular-nums text-night">{s.publishedCount}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span>Блоков всего</span>
                          <span className="tabular-nums text-night">{s.blocksTotal}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span>Блоков на главной</span>
                          <span className="tabular-nums text-night">{s.homeBlocks}</span>
                        </div>
                        {s.modified ? (
                          <div className="flex items-center justify-between gap-3">
                            <span>Изменён</span>
                            <span className="tabular-nums text-night">{formatIso(s.modified)}</span>
                          </div>
                        ) : null}
                        {s.migrationVersion != null ? (
                          <div className="flex items-center justify-between gap-3">
                            <span>Версия</span>
                            <span className="tabular-nums text-night">v{s.migrationVersion}</span>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )

                  return (
                    <>
                      <Card title="Сейчас" s={cur} />
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <div className="text-xs font-semibold text-amber-900">Будет после отката</div>
                        <div className="mt-2 text-sm font-semibold text-amber-950 truncate">{next.name}</div>
                        <div className="mt-2 text-xs text-amber-900 space-y-1">
                          <div className="flex items-center justify-between gap-3">
                            <span>Страниц</span>
                            <span className="tabular-nums">{next.pagesCount} <Delta v={deltaPages} /></span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span>Опубликовано</span>
                            <span className="tabular-nums">{next.publishedCount} <Delta v={deltaPublished} /></span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span>Блоков всего</span>
                            <span className="tabular-nums">{next.blocksTotal} <Delta v={deltaBlocksTotal} /></span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span>Блоков на главной</span>
                            <span className="tabular-nums">{next.homeBlocks} <Delta v={deltaHomeBlocks} /></span>
                          </div>
                          <div className="mt-2 text-[11px] text-amber-900/80">
                            Точка: <span className="font-semibold">{restoreDialog.meta.label}</span> ({reasonLabel(restoreDialog.meta.reason)})
                          </div>
                        </div>
                      </div>
                    </>
                  )
                })()}
              </div>

              <div className="mt-4 text-[11px] text-slate">
                Подсказка: если сомневаетесь — нажмите «Сделать снапшот перед откатом», чтобы легко вернуться обратно.
              </div>

              <div className="mt-4 flex flex-wrap gap-2 justify-end">
                <button type="button" className="btn btn-secondary" onClick={() => setRestoreDialog(null)} disabled={isRestoreBusy}>
                  Отмена
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={createSnapshotBeforeRestore}
                  disabled={!project || isRestoreBusy}
                  title="Создаёт снапшот текущего состояния проекта"
                >
                  <NbIcon icon="camera" className="inline-block mr-2" size={16} />
                  Сделать снапшот перед откатом
                </button>
                <button type="button" className="btn btn-primary" onClick={confirmRestore} disabled={isRestoreBusy}>
                  {isRestoreBusy ? '…' : 'Откатить'}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-night">История / точки восстановления</div>
            <div className="text-xs text-slate">Снапшоты проекта для безопасного отката</div>
          </div>
          <button onClick={onClose} className="text-slate hover:text-night" title="Закрыть">
            <NbIcon icon="x" size={18} />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn-secondary" onClick={createManualSnapshot} disabled={!project || isLoading}>
            <NbIcon icon="camera" className="inline-block mr-2" size={16} />
            Создать снапшот
          </button>

          {sessionStartSnapshot ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void openRestoreDialog(sessionStartSnapshot)}
              disabled={isBusyId != null || isLoading}
              title="Откатить проект к состоянию при открытии редактора"
            >
              <NbIcon icon="rotate-ccw" className="inline-block mr-2" size={16} />
              Откатить к старту сессии
            </button>
          ) : null}

          <button type="button" className="btn btn-secondary" onClick={() => void refresh()} disabled={isLoading}>
            <NbIcon icon="rotate-cw" className="inline-block mr-2" size={16} />
            Обновить
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-light-gray overflow-hidden">
          <div className="px-4 py-2 bg-light-gray/40 text-xs text-slate flex items-center justify-between">
            <div>Снапшоты</div>
            <div className="tabular-nums">{snapshots.length}</div>
          </div>

          <div className="max-h-[50vh] overflow-auto">
            {isLoading ? (
              <div className="p-4 text-sm text-slate">Загрузка…</div>
            ) : snapshots.length ? (
              <div className="divide-y divide-light-gray">
                {snapshots.map((s) => (
                  <div key={s.id} className="px-4 py-3 flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-night truncate">{s.label}</div>
                      <div className="mt-0.5 text-xs text-slate flex flex-wrap gap-x-3 gap-y-1">
                        <span className="tabular-nums">{formatTs(s.createdAt)}</span>
                        <span>{reasonLabel(s.reason)}</span>
                        {s.migrationVersion != null ? <span>v{String(s.migrationVersion)}</span> : null}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn btn-secondary px-3"
                        onClick={() => void openRestoreDialog(s)}
                        disabled={isBusyId != null}
                        title="Восстановить"
                      >
                        {isBusyId === s.id ? '…' : 'Откатить'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary px-3"
                        onClick={() => deleteSnapshot(s.id)}
                        disabled={isBusyId != null}
                        title="Удалить"
                      >
                        <NbIcon icon="trash" size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 text-sm text-slate">Снапшотов пока нет. Создайте первую точку восстановления.</div>
            )}
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-light-gray bg-snow p-4">
          <div className="text-xs font-semibold text-night">Пояснение для новичков</div>
          <div className="mt-2 text-[11px] text-slate space-y-1">
            <div>
              <span className="font-semibold text-night">Снапшот</span> — это «фото» проекта (JSON), чтобы можно было быстро откатиться.
            </div>
            <div>
              <span className="font-semibold text-night">Где хранится:</span> только в вашем браузере (IndexedDB). Никуда не отправляется.
            </div>
            <div>
              <span className="font-semibold text-night">Авто-снапшоты:</span> на старт сессии, перед экспортом/предпросмотром, при импорте и перед миграциями.
            </div>
            <div>
              <span className="font-semibold text-night">Сколько хранится:</span> последние ~80 (старые автоматически удаляются).
            </div>
            <div>
              <span className="font-semibold text-night">Важно про медиа:</span> снапшот хранит проект, но не переносит файлы на другой компьютер.
              Для переноса используйте экспорт «Проект + медиа (ZIP)».
            </div>
            <div>
              <span className="font-semibold text-night">Как откатиться:</span> выберите снапшот и нажмите «Откатить».
              Перед подтверждением вы увидите сравнение «что изменится», а также есть кнопка «Сделать снапшот перед откатом» в один клик.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
