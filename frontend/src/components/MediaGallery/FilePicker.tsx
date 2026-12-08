import { useEffect, useMemo, useRef, useState } from 'react'
import { addAssetFromFile, listAssets } from '@utils/assetDb'
import { assetRef, parseAssetRef } from '@utils/assetRef'
import { useAssetStore } from '@store/assetStore'
import NbIcon from '@components/UI/NbIcon'

interface FilePickerProps {
  value?: string
  onSelect: (url: string) => void
}

function formatBytes(n: number) {
  if (!n || n < 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let v = n
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

export default function FilePicker({ value, onSelect }: FilePickerProps) {
  const [selectedTab, setSelectedTab] = useState<'files' | 'upload' | 'url'>('files')
  const [assets, setAssets] = useState<Array<{ id: string; name: string; mime: string; size: number; createdAt: number }>>([])
  const [urlInput, setUrlInput] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const assetMeta = useAssetStore((s) => s.assetMeta)

  useEffect(() => {
    load()
  }, [])

  const load = async () => {
    const metas = await listAssets('file')
    setAssets(metas)
  }

  const selectedId = useMemo(() => (value ? parseAssetRef(value) : null), [value])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    for (let i = 0; i < files.length; i++) {
      const f = files[i]
      // allow any, but you can restrict here
      const meta = await addAssetFromFile(f, 'file')
      // prime url cache
      useAssetStore.getState().registerBlob(meta.id, f, { ...meta, kind: 'file' })
      onSelect(assetRef(meta.id))
    }

    await load()
    setSelectedTab('files')
  }

  const handleUrlSubmit = () => {
    const raw = urlInput.trim()
    if (!raw) return
    onSelect(raw)
    setUrlInput('')
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 border-b border-light-gray">
        <button
          onClick={() => setSelectedTab('files')}
          className={`px-4 py-2 font-medium text-sm transition ${
            selectedTab === 'files' ? 'text-pine border-b-2 border-pine' : 'text-slate hover:text-night'
          }`}
        >
          <NbIcon icon="fa-file" className="w-4 h-4 mr-2 inline-block" />
          Файлы
        </button>
        <button
          onClick={() => setSelectedTab('upload')}
          className={`px-4 py-2 font-medium text-sm transition ${
            selectedTab === 'upload' ? 'text-pine border-b-2 border-pine' : 'text-slate hover:text-night'
          }`}
        >
          <NbIcon icon="fa-upload" className="w-4 h-4 mr-2 inline-block" />
          Загрузить
        </button>
        <button
          onClick={() => setSelectedTab('url')}
          className={`px-4 py-2 font-medium text-sm transition ${
            selectedTab === 'url' ? 'text-pine border-b-2 border-pine' : 'text-slate hover:text-night'
          }`}
        >
          <NbIcon icon="fa-link" className="w-4 h-4 mr-2 inline-block" />
          URL
        </button>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {selectedTab === 'files' && (
          <div className="space-y-2">
            {assets.length === 0 ? (
              <div className="text-xs text-slate">Файлов ещё нет. Загрузите PDF/ZIP/DOC во вкладке «Загрузить».</div>
            ) : (
              assets.map((a) => {
                const isActive = a.id === selectedId
                const meta = assetMeta[a.id] || a
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onSelect(assetRef(a.id))}
                    className={`w-full flex items-center justify-between gap-3 p-3 rounded-lg border transition ${
                      isActive ? 'border-pine bg-pine/5' : 'border-light-gray hover:bg-light-gray/60'
                    }`}
                  >
                    <div className="min-w-0 text-left">
                      <div className="text-sm font-medium text-night truncate">{meta.name || 'Файл'}</div>
                      <div className="text-[11px] text-slate mt-0.5 truncate">{meta.mime || 'application/octet-stream'}</div>
                    </div>
                    <div className="text-[11px] text-slate">{formatBytes(meta.size || 0)}</div>
                  </button>
                )
              })
            )}
          </div>
        )}

        {selectedTab === 'upload' && (
          <div className="space-y-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-light-gray rounded-lg p-8 text-center cursor-pointer hover:border-pine hover:bg-pine/5 transition"
            >
              <NbIcon icon="fa-cloud-upload" className="w-10 h-10 text-slate mb-3 mx-auto" />
              <p className="text-sm font-medium text-night mb-1">Загрузите файлы (PDF/ZIP/DOC и др.)</p>
              <p className="text-xs text-slate">Нажмите для выбора</p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
            <div className="bg-sky/10 border border-sky/20 rounded-lg p-3">
              <p className="text-xs text-slate">
                <NbIcon icon="fa-info-circle" className="w-4 h-4 text-sky mr-1 inline-block" />
                Эти файлы сохраняются локально (в браузере) и будут включены в экспорт ZIP как assets.
              </p>
            </div>
          </div>
        )}

        {selectedTab === 'url' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate mb-2">URL файла</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleUrlSubmit()}
                  placeholder="https://example.com/file.pdf"
                  className="flex-1 px-3 py-2 border border-light-gray rounded-lg focus:outline-none focus:ring-2 focus:ring-pine"
                />
                <button
                  onClick={handleUrlSubmit}
                  className="px-4 py-2 bg-pine text-white rounded-lg hover:bg-pine/90 transition"
                >
                  <NbIcon icon="fa-check" className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
