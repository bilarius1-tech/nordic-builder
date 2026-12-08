import { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import {
  adminTelegramConfigDelete,
  adminTelegramConfigGet,
  adminTelegramConfigSave,
  adminTelegramWebhookInfo,
  adminTelegramWebhookSet,
  type AdminTelegramConfigGetResponse,
} from '@utils/adminTelegramApi'

export default function TelegramBotSettingsPanel() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [cfg, setCfg] = useState<AdminTelegramConfigGetResponse | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const [botToken, setBotToken] = useState('')
  const [botUsername, setBotUsername] = useState('')
  const [webhookSecret, setWebhookSecret] = useState('')

  const [showToken, setShowToken] = useState(false)
  const [showSecret, setShowSecret] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    setErr(null)
    try {
      const r = await adminTelegramConfigGet()
      setCfg(r)
      if (r.ok) {
        setBotUsername(r.botUsername || r.file.botUsername || '')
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

  const isConfigured = cfg && cfg.ok ? cfg.configured : false
  const source = cfg && cfg.ok ? cfg.source : 'none'
  const webhookUrl = cfg && cfg.ok ? cfg.webhookUrl : ''

  const statusLabel = useMemo(() => {
    if (!cfg || !cfg.ok) return 'Неизвестно'
    if (!cfg.configured) return 'Не настроено'
    return source === 'env' ? 'Настроено (env)' : source === 'file' ? 'Настроено (админка)' : 'Настроено'
  }, [cfg, source])

  const save = async () => {
    setSaving(true)
    try {
      const r = await adminTelegramConfigSave({ botToken: botToken.trim(), botUsername: botUsername.trim(), webhookSecret: webhookSecret.trim() })
      if (!r.ok) throw new Error(r.error)
      toast.success('Сохранено')
      if (r.envOverrides) {
        toast('Внимание: переменные окружения (env) имеют приоритет над настройками админки')
      }
      setBotToken('')
      setWebhookSecret('')
      await refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'save_failed')
    } finally {
      setSaving(false)
    }
  }

  const setWebhook = async () => {
    try {
      const r = await adminTelegramWebhookSet()
      if (!r.ok) throw new Error(r.error)
      toast.success('Webhook установлен')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'webhook_failed')
    }
  }

  const checkWebhook = async () => {
    try {
      const r = await adminTelegramWebhookInfo()
      if (!r.ok) throw new Error(r.error)
      const info = r.telegram?.result
      const url = String(info?.url || '')
      toast.success(url ? `Webhook: ${url}` : 'WebhookInfo получен')
      console.log('Telegram getWebhookInfo:', r.telegram)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'webhook_info_failed')
    }
  }

  const clearConfig = async () => {
    if (!window.confirm('Удалить сохранённые настройки Telegram (server-data/telegram-config.json)?')) return
    try {
      const r = await adminTelegramConfigDelete()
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
        <div className="text-lg font-heading font-bold text-night">Telegram (общий бот)</div>
        <div className="mt-1 text-sm" style={{ color: '#646970' }}>
          Здесь задаются серверные настройки бота. Они не попадают в export/ZIP и не публикуются в admin-state.
        </div>

        {loading ? <div className="mt-4" style={{ color: '#646970' }}>Загружаю…</div> : null}
        {err ? <div className="mt-4 text-red-600 text-sm">Ошибка: {err}</div> : null}

        {cfg && cfg.ok ? (
          <div className="mt-4 grid gap-3">
            <div className="text-sm">
              <span className="font-semibold">Статус:</span> {statusLabel}
              {cfg.tokenHint ? (
                <>
                  {' '}<span className="ml-2" style={{ color: '#646970' }}>токен: {cfg.tokenHint}</span>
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
              <label className="text-sm font-semibold">Bot token (NB_TG_BOT_TOKEN)</label>
              <input
                className="w-full px-3 py-2 border rounded text-sm"
                type={showToken ? 'text' : 'password'}
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                placeholder={cfg.file.tokenSet || cfg.env.tokenSet ? 'Оставьте пустым, если не меняете' : 'Вставьте токен от @BotFather'}
              />
              <label className="inline-flex items-center gap-2 text-sm" style={{ color: '#646970' }}>
                <input type="checkbox" checked={showToken} onChange={(e) => setShowToken(e.target.checked)} />
                Показать токен
              </label>
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-semibold">Bot username (NB_TG_BOT_USERNAME, без @)</label>
              <input
                className="w-full px-3 py-2 border rounded text-sm"
                value={botUsername}
                onChange={(e) => setBotUsername(e.target.value)}
                placeholder="nordic_builder_leads_bot"
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-semibold">Webhook secret (NB_TG_WEBHOOK_SECRET) — опционально</label>
              <input
                className="w-full px-3 py-2 border rounded text-sm"
                type={showSecret ? 'text' : 'password'}
                value={webhookSecret}
                onChange={(e) => setWebhookSecret(e.target.value)}
                placeholder={cfg.webhookSecretSet ? 'Оставьте пустым, если не меняете' : 'Любая строка (рекомендуется)'}
              />
              <label className="inline-flex items-center gap-2 text-sm" style={{ color: '#646970' }}>
                <input type="checkbox" checked={showSecret} onChange={(e) => setShowSecret(e.target.checked)} />
                Показать secret
              </label>
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void save()}>
                {saving ? 'Сохраняю…' : 'Сохранить'}
              </button>
              <button type="button" className="btn btn-secondary" disabled={!isConfigured} onClick={() => void setWebhook()} title={webhookUrl}>
                Поставить webhook
              </button>
              <button type="button" className="btn btn-secondary" disabled={!isConfigured} onClick={() => void checkWebhook()}>
                Проверить webhook
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => void refresh()}>
                Обновить
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => void clearConfig()}>
                Удалить настройки
              </button>
            </div>

            <div className="mt-2 text-sm" style={{ color: '#646970' }}>
              Webhook URL: <span className="font-mono">{webhookUrl || '—'}</span>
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
