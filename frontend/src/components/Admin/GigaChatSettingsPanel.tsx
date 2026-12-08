import { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import {
  adminGigaChatConfigDelete,
  adminGigaChatConfigGet,
  adminGigaChatConfigSave,
  type AdminGigaChatConfigGetResponse,
} from '@utils/adminGigaChatApi'

export default function GigaChatSettingsPanel() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [cfg, setCfg] = useState<AdminGigaChatConfigGetResponse | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const [clientId, setClientId] = useState('')
  const [scope, setScope] = useState('')
  const [authKey, setAuthKey] = useState('')

  const [showAuthKey, setShowAuthKey] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    setErr(null)
    try {
      const r = await adminGigaChatConfigGet()
      setCfg(r)
      if (r.ok) {
        setClientId(r.clientId || '')
        setScope(r.scope || '')
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'unknown_error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const source = cfg && cfg.ok ? cfg.source : 'none'

  const statusLabel = useMemo(() => {
    if (!cfg || !cfg.ok) return 'Неизвестно'
    if (!cfg.configured) return 'Не настроено'
    return source === 'env' ? 'Настроено (env)' : source === 'file' ? 'Настроено (админка)' : 'Настроено'
  }, [cfg, source])

  const save = async () => {
    setSaving(true)
    try {
      const r = await adminGigaChatConfigSave({ clientId: clientId.trim(), scope: scope.trim(), authKey: authKey.trim() })
      if (!r.ok) throw new Error(r.error)
      toast.success('Сохранено')
      if (r.envOverrides) {
        toast('Внимание: переменные окружения (env) имеют приоритет над настройками админки')
      }
      setAuthKey('')
      await refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'save_failed')
    } finally {
      setSaving(false)
    }
  }

  const clearConfig = async () => {
    if (!window.confirm('Удалить сохранённые настройки GigaChat (server-data/gigachat-config.json)?')) return
    try {
      const r = await adminGigaChatConfigDelete()
      if (!r.ok) throw new Error(r.error)
      toast.success('Удалено')
      await refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'delete_failed')
    }
  }

  return (
    <div className="max-w-3xl">
      <div className="card">
        <div className="text-lg font-heading font-bold text-night">AI (GigaChat)</div>
        <div className="mt-1 text-sm" style={{ color: '#646970' }}>
          Серверные ключи. Не публикуются в экспорт/ZIP и не попадают в admin-state.
        </div>

        {loading ? <div className="mt-4" style={{ color: '#646970' }}>Загружаю…</div> : null}
        {err ? <div className="mt-4 text-red-600 text-sm">Ошибка: {err}</div> : null}

        {cfg && cfg.ok ? (
          <div className="mt-4 grid gap-3">
            <div className="text-sm">
              <span className="font-semibold">Статус:</span> {statusLabel}
              {cfg.authKeyHint ? (
                <>
                  {' '}<span className="ml-2" style={{ color: '#646970' }}>ключ: {cfg.authKeyHint}</span>
                </>
              ) : null}
            </div>

            {cfg.envOverrides ? (
              <div className="nb-admin-notice is-warning">
                <div className="font-semibold">Env имеет приоритет</div>
                <div className="mt-1 text-sm">У вас уже заданы переменные окружения. Настройки, сохранённые тут, будут игнорироваться, пока env заполнен.</div>
              </div>
            ) : null}

            <div className="grid gap-2">
              <label className="text-sm font-semibold">Client ID (NB_GC_CLIENT_ID)</label>
              <input
                className="w-full px-3 py-2 border rounded text-sm"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder={cfg.file.clientIdSet || cfg.env.clientIdSet ? 'Оставьте пустым, если не меняете' : 'Вставьте Client ID'}
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-semibold">Scope (NB_GC_SCOPE)</label>
              <input
                className="w-full px-3 py-2 border rounded text-sm"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder={cfg.file.scopeSet || cfg.env.scopeSet ? 'Оставьте пустым, если не меняете' : 'Например: GIGACHAT_API_PERS'}
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-semibold">Authorization Key (NB_GC_AUTH_KEY)</label>
              <input
                className="w-full px-3 py-2 border rounded text-sm"
                type={showAuthKey ? 'text' : 'password'}
                value={authKey}
                onChange={(e) => setAuthKey(e.target.value)}
                placeholder={cfg.file.authKeySet || cfg.env.authKeySet ? 'Оставьте пустым, если не меняете' : 'Вставьте ключ авторизации'}
              />
              <label className="inline-flex items-center gap-2 text-sm" style={{ color: '#646970' }}>
                <input type="checkbox" checked={showAuthKey} onChange={(e) => setShowAuthKey(e.target.checked)} />
                Показать ключ
              </label>
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void save()}>
                {saving ? 'Сохраняю…' : 'Сохранить'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => void refresh()}>
                Обновить
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => void clearConfig()}>
                Удалить настройки
              </button>
            </div>
          </div>
        ) : null}

        {!cfg ? null : cfg.ok ? null : (
          <div className="mt-4 text-red-600 text-sm">{(cfg as any)?.error || 'Ошибка загрузки'}</div>
        )}
      </div>
    </div>
  )
}
