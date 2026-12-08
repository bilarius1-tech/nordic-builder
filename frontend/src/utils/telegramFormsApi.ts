export type TgFormSubscriber = {
  id: number
  chatId: string
  username: string | null
  firstName: string | null
  lastName: string | null
  createdAt: string
  inviteCode: string | null
  inviteNote?: string | null
}

async function safeJson(res: Response): Promise<any> {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return { __invalidJson: true, __raw: text }
  }
}

export type TgFormInfoResponse =
  | {
      ok: true
      formKey: string
      configured: boolean
      botUsername: string
      subscribers: TgFormSubscriber[]
    }
  | { ok: false; error: string }

export async function tgFormInfo(formKey: string): Promise<TgFormInfoResponse> {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'tgFormInfo', formKey }),
  })

  const json = await safeJson(res)
  if (!res.ok) {
    const err = json && !json.__invalidJson ? String(json?.error || '') : ''
    return { ok: false, error: err || `http_${res.status}` }
  }
  if (!json || json.__invalidJson) {
    return { ok: false, error: `invalid_json_http_${res.status}` }
  }
  return json as TgFormInfoResponse
}

export type TgFormTestResponse =
  | {
      ok: true
      sent: number
    }
  | { ok: false; error: string }

export async function tgFormTest(formKey: string, note?: string): Promise<TgFormTestResponse> {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'tgFormTest', formKey, note }),
  })

  const json = await safeJson(res)
  if (!res.ok) {
    const err = json && !json.__invalidJson ? String(json?.error || '') : ''
    return { ok: false, error: err || `http_${res.status}` }
  }
  if (!json || json.__invalidJson) {
    return { ok: false, error: `invalid_json_http_${res.status}` }
  }
  return json as TgFormTestResponse
}

export type TgWebhookInfoResponse =
  | {
      ok: true
      configured: boolean
      expectedWebhookUrl: string
      botUsername: string
      telegram: null | {
        url: string
        pending_update_count: number
        last_error_date: number | null
        last_error_message: string | null
      }
    }
  | { ok: false; error: string; telegram?: any }

export async function tgWebhookInfo(): Promise<TgWebhookInfoResponse> {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'tgWebhookInfo' }),
  })

  const json = await safeJson(res)
  if (!res.ok) {
    const err = json && !json.__invalidJson ? String(json?.error || '') : ''
    return { ok: false, error: err || `http_${res.status}`, telegram: json }
  }
  if (!json || json.__invalidJson) {
    return { ok: false, error: `invalid_json_http_${res.status}` }
  }
  return json as TgWebhookInfoResponse
}

export type TgFormInviteResponse =
  | {
      ok: true
      formKey: string
      inviteCode: string
      startLink: string
    }
  | { ok: false; error: string }

export async function tgFormCreateInvite(formKey: string, note?: string): Promise<TgFormInviteResponse> {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'tgFormCreateInvite', formKey, note }),
  })

  const json = await safeJson(res)
  if (!res.ok) {
    const err = json && !json.__invalidJson ? String(json?.error || '') : ''
    return { ok: false, error: err || `http_${res.status}` }
  }
  if (!json || json.__invalidJson) {
    return { ok: false, error: `invalid_json_http_${res.status}` }
  }
  return json as TgFormInviteResponse
}

export async function tgFormRemoveSubscriber(formKey: string, subscriptionId: number) {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'tgFormRemoveSubscriber', formKey, subscriptionId }),
  })

  const json = await safeJson(res)
  if (!res.ok) {
    const err = json && !json.__invalidJson ? String(json?.error || '') : ''
    return { ok: false, error: err || `http_${res.status}` } as const
  }
  if (!json || json.__invalidJson) {
    return { ok: false, error: `invalid_json_http_${res.status}` } as const
  }
  return json as { ok: true } | { ok: false; error: string }
}

export type TgFormInvite = {
  id: number
  inviteCode: string
  note: string
  createdAt: string
  startLink: string
}

export type TgFormInvitesListResponse =
  | {
      ok: true
      formKey: string
      botUsername: string
      invites: TgFormInvite[]
    }
  | { ok: false; error: string }

export async function tgFormInvitesList(formKey: string, limit = 50): Promise<TgFormInvitesListResponse> {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'tgFormInvitesList', formKey, limit }),
  })

  const json = await safeJson(res)
  if (!res.ok) {
    const err = json && !json.__invalidJson ? String(json?.error || '') : ''
    return { ok: false, error: err || `http_${res.status}` }
  }
  if (!json || json.__invalidJson) {
    return { ok: false, error: `invalid_json_http_${res.status}` }
  }
  return json as TgFormInvitesListResponse
}

export async function tgFormInviteRevoke(formKey: string, inviteId: number) {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'tgFormInviteRevoke', formKey, inviteId }),
  })

  const json = await safeJson(res)
  if (!res.ok) {
    const err = json && !json.__invalidJson ? String(json?.error || '') : ''
    return { ok: false, error: err || `http_${res.status}` } as const
  }
  if (!json || json.__invalidJson) {
    return { ok: false, error: `invalid_json_http_${res.status}` } as const
  }
  return json as { ok: true } | { ok: false; error: string }
}
