import React from 'react'
import { useAuthStore } from '@/store/authStore'
import { authApiGuestLogin, authLoginUrl } from '@/utils/authApi'
import {
  tgFormCreateInvite,
  tgFormInfo,
  tgFormTest,
  tgFormInvitesList,
  tgFormInviteRevoke,
  tgFormRemoveSubscriber,
  tgWebhookInfo,
  type TgFormInvite,
  type TgFormSubscriber,
} from '@/utils/telegramFormsApi'

function formatSubscriber(s: TgFormSubscriber): string {
  const uname = s.username ? `@${s.username}` : ''
  const name = `${String(s.firstName || '').trim()} ${String(s.lastName || '').trim()}`.trim()
  const primary = [uname, name].filter(Boolean).join(' ') || `chat ${s.chatId}`
  return primary
}

function humanizeApiError(err: string): string {
  const e = String(err || '').trim()
  if (!e) return 'unknown_error'
  if (e === 'db_busy') return 'База данных занята. Попробуйте ещё раз через пару секунд.'
  if (e === 'unauthorized' || e === 'invalid_credentials') return 'Нужно войти (или включить гостевой режим).'
  if (e === 'forbidden') return 'Нет доступа к этой форме (другой пользователь/браузер).'
  if (e === 'invite_create_failed') return 'Не удалось создать ссылку. Попробуйте ещё раз.'
  return e
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Fallback
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.left = '-10000px'
      ta.style.top = '-10000px'
      document.body.appendChild(ta)
      ta.focus()
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

export function TelegramLeadFormPanel({ formKey }: { formKey: string }) {
  const me = useAuthStore((s) => s.me)
  const refreshMe = useAuthStore((s) => s.refresh)
  const authLoading = useAuthStore((s) => s.isLoading)
  const authError = useAuthStore((s) => s.lastError)

  const triedAuthRef = React.useRef(false)

  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string>('')
  const [botUsername, setBotUsername] = React.useState<string>('')
  const [botConfigured, setBotConfigured] = React.useState<boolean>(false)
  const [subscribers, setSubscribers] = React.useState<TgFormSubscriber[]>([])
  const [invites, setInvites] = React.useState<TgFormInvite[]>([])

  const [lastInviteLink, setLastInviteLink] = React.useState<string>('')
  const [copied, setCopied] = React.useState<string>('')

  const [inviteNote, setInviteNote] = React.useState<string>('')
  const [testNote, setTestNote] = React.useState<string>('')
  const [testResult, setTestResult] = React.useState<string>('')
  const [webhookStatus, setWebhookStatus] = React.useState<string>('')

  React.useEffect(() => {
    // On hard reload, authStore starts empty; try to restore session once.
    if (me) return
    if (authLoading) return
    if (triedAuthRef.current) return
    triedAuthRef.current = true
    void refreshMe()
  }, [me, authLoading, refreshMe])

  const refresh = React.useCallback(async () => {
    if (!me) return
    const fk = String(formKey || '').trim()
    if (!fk) return

    setIsLoading(true)
    setError('')
    try {
      const [r1, r2] = await Promise.all([tgFormInfo(fk), tgFormInvitesList(fk)])
      if (!r1.ok) {
        setError(humanizeApiError(r1.error))
        return
      }
      setBotUsername(String(r1.botUsername || ''))
      setBotConfigured(Boolean((r1 as any).configured))
      setSubscribers(Array.isArray(r1.subscribers) ? r1.subscribers : [])

      if (!r2.ok) {
        setError(humanizeApiError(r2.error))
        return
      }
      setInvites(Array.isArray(r2.invites) ? r2.invites : [])
    } catch (e: any) {
      setError(String(e?.message || e))
    } finally {
      setIsLoading(false)
    }
  }, [formKey, me])

  React.useEffect(() => {
    void refresh()
  }, [refresh])

  const createInvite = async () => {
    const fk = String(formKey || '').trim()
    if (!fk) return
    setIsLoading(true)
    setError('')
    try {
      const r = await tgFormCreateInvite(fk, inviteNote.trim() || undefined)
      if (!r.ok) {
        setError(humanizeApiError(r.error))
        return
      }
      setLastInviteLink(String(r.startLink || ''))
      setCopied('')
      setInviteNote('')
      await refresh()
    } catch (e: any) {
      setError(String(e?.message || e))
    } finally {
      setIsLoading(false)
    }
  }

  const createInviteAndOpenBot = async () => {
    const fk = String(formKey || '').trim()
    if (!fk) return

    // Open a blank tab synchronously to avoid popup blockers for async fetch.
    const w = window.open('about:blank', '_blank')

    setIsLoading(true)
    setError('')
    try {
      const r = await tgFormCreateInvite(fk, inviteNote.trim() || undefined)
      if (!r.ok) {
        setError(humanizeApiError(r.error))
        try {
          if (w) w.close()
        } catch {
          // ignore
        }
        return
      }

      const link = String(r.startLink || '')
      setLastInviteLink(link)
      setCopied('')
      setInviteNote('')

      if (link) {
        if (w) {
          try {
            w.location.href = link
          } catch {
            // ignore
          }
        } else {
          // Fallback: may be blocked, but try.
          window.open(link, '_blank')
        }
      }

      await refresh()
    } catch (e: any) {
      setError(String(e?.message || e))
      try {
        if (w) w.close()
      } catch {
        // ignore
      }
    } finally {
      setIsLoading(false)
    }
  }

  const revokeInvite = async (inviteId: number) => {
    const fk = String(formKey || '').trim()
    if (!fk) return
    if (!confirm('Отозвать эту ссылку? Она перестанет работать.')) return

    setIsLoading(true)
    setError('')
    try {
      const r = await tgFormInviteRevoke(fk, inviteId)
      if (!r.ok) {
        setError(humanizeApiError(r.error))
        return
      }
      await refresh()
    } catch (e: any) {
      setError(String(e?.message || e))
    } finally {
      setIsLoading(false)
    }
  }

  const fmtDate = (iso: string) => {
    try {
      const d = new Date(iso)
      if (Number.isNaN(d.getTime())) return ''
      return d.toLocaleString('ru-RU')
    } catch {
      return ''
    }
  }

  const runTest = async () => {
    const fk = String(formKey || '').trim()
    if (!fk) return

    setIsLoading(true)
    setError('')
    setTestResult('')
    try {
      const r = await tgFormTest(fk, testNote.trim() || undefined)
      if (!r.ok) {
        setError(humanizeApiError(r.error))
        return
      }

      const sent = Number((r as any).sent || 0)
      if (sent > 0) {
        setTestResult(`Тест отправлен: ${sent}`)
      } else {
        setTestResult('Тест принят, но подписчиков нет (sent=0) — подключите получателя по ссылке /start.')
      }
      await refresh()
    } catch (e: any) {
      setError(String(e?.message || e))
    } finally {
      setIsLoading(false)
    }
  }

  const checkWebhook = async () => {
    setIsLoading(true)
    setError('')
    setWebhookStatus('')
    try {
      const r = await tgWebhookInfo()
      if (!r.ok) {
        setError(humanizeApiError(r.error))
        return
      }

      if (!r.configured) {
        setWebhookStatus('Бот не настроен на сервере')
        return
      }

      const url = String(r.telegram?.url || '')
      const expected = String(r.expectedWebhookUrl || '')
      const lastErr = String(r.telegram?.last_error_message || '')
      const pending = Number(r.telegram?.pending_update_count || 0)

      if (lastErr) {
        setWebhookStatus(`Webhook: ошибка: ${lastErr}`)
      } else if (expected && url && url !== expected) {
        setWebhookStatus(`Webhook: стоит другой URL (${url}). Должно быть: ${expected}`)
      } else {
        setWebhookStatus(pending > 0 ? `Webhook OK, pending: ${pending}` : 'Webhook OK')
      }
    } catch (e: any) {
      setError(String(e?.message || e))
    } finally {
      setIsLoading(false)
    }
  }

  const remove = async (subscriptionId: number) => {
    const fk = String(formKey || '').trim()
    if (!fk) return
    if (!confirm('Удалить подписчика из этой формы?')) return

    setIsLoading(true)
    setError('')
    try {
      const r = await tgFormRemoveSubscriber(fk, subscriptionId)
      if (!r.ok) {
        setError(humanizeApiError(r.error))
        return
      }
      await refresh()
    } catch (e: any) {
      setError(String(e?.message || e))
    } finally {
      setIsLoading(false)
    }
  }

  if (!String(formKey || '').trim()) {
    return (
      <div className="rounded-xl border border-light-gray bg-white p-4">
        <div className="text-sm font-semibold text-night">Telegram</div>
        <div className="text-xs text-slate mt-1">Сначала создайте форму (formKey пустой).</div>
      </div>
    )
  }

  if (!me && authLoading) {
    return (
      <div className="rounded-xl border border-light-gray bg-white p-4">
        <div className="text-sm font-semibold text-night">Telegram</div>
        <div className="text-xs text-slate mt-1">Проверяю сессию…</div>
      </div>
    )
  }

  if (!me) {
    return (
      <div className="rounded-xl border border-light-gray bg-white p-4">
        <div className="text-sm font-semibold text-night">Telegram</div>
        <div className="text-xs text-slate mt-1">
          Для подключения нужна сессия. Можно войти через Яндекс или продолжить без регистрации (гостевой режим в этом браузере).
        </div>
        {authError ? (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Не удалось проверить сессию: {authError}
          </div>
        ) : null}
        {error ? (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            Ошибка: {error}
          </div>
        ) : null}
        <div className="mt-3">
          <div className="flex flex-wrap gap-2">
            <a href={authLoginUrl()} className="btn btn-primary">Войти</a>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isLoading}
              onClick={async () => {
                setIsLoading(true)
                setError('')
                try {
                  await authApiGuestLogin(null)
                  await refreshMe()
                } catch (e: any) {
                  setError(String(e?.message || e))
                } finally {
                  setIsLoading(false)
                }
              }}
            >
              {isLoading ? 'Подключаю…' : 'Продолжить без регистрации'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-light-gray bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-night">Telegram</div>
          <div className="text-xs text-slate mt-1">
            Подписчики получат заявки в личку бота. Подключение — по ссылке и команде /start.
          </div>
          <div className="text-[11px] text-slate mt-1 break-all">formKey: {String(formKey)}</div>
        </div>
        <button type="button" className="btn btn-secondary" onClick={refresh} disabled={isLoading}>
          Обновить
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-secondary" onClick={checkWebhook} disabled={isLoading || !botUsername}>
          Проверить webhook
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={async () => {
            const ok = await copyToClipboard(String(formKey))
            setCopied(ok ? 'ok' : 'fail')
            setTimeout(() => setCopied(''), 1200)
          }}
          disabled={isLoading}
        >
          Копировать formKey
        </button>
        {webhookStatus ? <span className="text-xs text-slate">{webhookStatus}</span> : null}
      </div>

      {error ? (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          Ошибка: {error}
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-lg border border-light-gray p-3">
          <div className="text-xs font-semibold text-night">Ссылка подключения</div>
          <div className="text-xs text-slate mt-1">
            {botUsername ? (
              <>Бот: <a className="text-pine hover:underline" href={`https://t.me/${botUsername}`} target="_blank" rel="noreferrer">@{botUsername}</a></>
            ) : (
              <>Бот: (не настроен на сервере)</>
            )}
          </div>
          {botUsername && !botConfigured ? (
            <div className="mt-2 text-[11px] text-amber-700">
              Бот указан, но на сервере не включена отправка (token/настройки). Откройте /admin → Telegram и настройте бота.
            </div>
          ) : null}

          <div className="mt-3">
            <div className="text-[11px] text-slate">Заметка к ссылке (кто это):</div>
            <input
              className="mt-1 w-full rounded-md border border-light-gray bg-white text-night placeholder:text-slate px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pine"
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              placeholder="Например: Менеджер Алексей"
              disabled={isLoading}
            />
          </div>

          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <button type="button" className="btn btn-primary" onClick={createInviteAndOpenBot} disabled={isLoading || !botUsername}>
              Подключить Telegram (открыть бота)
            </button>
            <button type="button" className="btn btn-secondary" onClick={createInvite} disabled={isLoading}>
              Сгенерировать ссылку
            </button>
            {lastInviteLink ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={async () => {
                  const ok = await copyToClipboard(lastInviteLink)
                  setCopied(ok ? 'ok' : 'fail')
                  setTimeout(() => setCopied(''), 1200)
                }}
              >
                Копировать
              </button>
            ) : null}
            {copied === 'ok' ? <span className="text-xs text-pine">Скопировано</span> : null}
            {copied === 'fail' ? <span className="text-xs text-amber-700">Не удалось скопировать</span> : null}
          </div>
          {!botUsername ? (
            <div className="mt-2 text-[11px] text-amber-700">
              На сервере не задан username бота — ссылка /start не может быть построена. Откройте /admin → Telegram и заполните «Bot username».
            </div>
          ) : null}
          {lastInviteLink ? (
            <div className="mt-3">
              <div className="text-[11px] text-slate">Последняя ссылка:</div>
              <div className="mt-1 text-xs break-words">
                <a className="text-pine hover:underline" href={lastInviteLink} target="_blank" rel="noreferrer">
                  {lastInviteLink}
                </a>
              </div>
            </div>
          ) : null}

          <div className="mt-4">
            <div className="text-xs font-semibold text-night">Активные ссылки ({invites.length})</div>
            <div className="mt-2 space-y-2">
              {invites.length ? (
                invites.map((inv) => (
                  <div key={inv.id} className="rounded-lg border border-light-gray bg-white px-3 py-2">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-night truncate">{inv.note ? inv.note : inv.inviteCode}</div>
                          <div className="text-[11px] text-slate truncate">создано: {fmtDate(String(inv.createdAt || '')) || String(inv.createdAt || '')}</div>
                        </div>

                        <div className="flex items-center gap-3 flex-wrap shrink-0">
                          {inv.startLink ? (
                            <a className="text-xs text-pine hover:underline" href={inv.startLink} target="_blank" rel="noreferrer">
                              Открыть
                            </a>
                          ) : null}
                          {inv.startLink ? (
                            <button
                              type="button"
                              className="text-xs text-slate hover:text-night"
                              disabled={isLoading}
                              onClick={async () => {
                                const ok = await copyToClipboard(inv.startLink)
                                setCopied(ok ? 'ok' : 'fail')
                                setTimeout(() => setCopied(''), 1200)
                              }}
                            >
                              Копировать
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="text-xs text-rose-700 hover:text-rose-800"
                            onClick={() => revokeInvite(inv.id)}
                            disabled={isLoading}
                          >
                            Отозвать
                          </button>
                        </div>
                      </div>

                      {inv.startLink ? (
                        <div className="min-w-0">
                          <a className="text-[11px] text-pine hover:underline truncate block" href={inv.startLink} target="_blank" rel="noreferrer">
                            {inv.startLink}
                          </a>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate">Нет активных ссылок. Нажмите «Сгенерировать ссылку».</div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-light-gray p-3">
          <div className="text-xs font-semibold text-night">Подписчики ({subscribers.length})</div>

          <div className="mt-3 rounded-md border border-light-gray bg-white p-3">
            <div className="text-xs font-semibold text-night">Самопроверка</div>
            <div className="mt-1 text-[11px] text-slate">Отправляет тестовое сообщение всем подписчикам этой формы.</div>
            <div className="mt-2">
              <input
                className="w-full rounded-md border border-light-gray bg-white text-night placeholder:text-slate px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pine"
                value={testNote}
                onChange={(e) => setTestNote(e.target.value)}
                placeholder="Комментарий (опционально)"
                disabled={isLoading}
              />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button type="button" className="btn btn-secondary" onClick={runTest} disabled={isLoading || !botUsername}>
                Отправить тест
              </button>
              {testResult ? <span className="text-xs text-slate">{testResult}</span> : null}
            </div>
          </div>

          <div className="mt-2 space-y-2">
            {subscribers.length ? (
              subscribers.map((s) => (
                <div key={s.id} className="flex items-start justify-between gap-2 rounded-lg border border-light-gray bg-white px-3 py-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-night truncate">{formatSubscriber(s)}</div>
                    <div className="text-[11px] text-slate truncate">chat_id: {s.chatId}</div>
                    {s.createdAt ? <div className="text-[11px] text-slate truncate">подключён: {fmtDate(String(s.createdAt || '')) || String(s.createdAt || '')}</div> : null}
                    {s.username ? (
                      <div className="text-[11px] text-slate truncate">
                        профиль: <a className="text-pine hover:underline" href={`https://t.me/${s.username}`} target="_blank" rel="noreferrer">@{s.username}</a>
                      </div>
                    ) : null}
                    {s.inviteNote ? <div className="text-[11px] text-slate truncate">по ссылке: {s.inviteNote}</div> : null}
                    {s.inviteCode ? <div className="text-[11px] text-slate truncate">код: {s.inviteCode}</div> : null}
                  </div>
                  <button type="button" className="text-xs text-rose-700 hover:text-rose-800" onClick={() => remove(s.id)} disabled={isLoading}>
                    Удалить
                  </button>
                </div>
              ))
            ) : (
              <div className="text-xs text-slate">Пока нет подписчиков. Сгенерируйте ссылку и нажмите Start в боте.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
