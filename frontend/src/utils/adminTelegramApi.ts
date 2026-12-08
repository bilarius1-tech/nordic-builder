export type AdminTelegramConfigGetResponse =
  | {
      ok: true
      configured: boolean
      source: 'env' | 'file' | 'none'
      envOverrides: boolean
      webhookUrl: string
      botUsername: string
      tokenHint: string
      webhookSecretSet: boolean
      fileExists: boolean
      file: { botUsername: string; tokenSet: boolean; webhookSecretSet: boolean }
      env: { tokenSet: boolean; botUsernameSet: boolean; webhookSecretSet: boolean }
    }
  | { ok: false; error: string }

export async function adminTelegramConfigGet(): Promise<AdminTelegramConfigGetResponse> {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'adminTelegramConfigGet' }),
  })
  const json = (await res.json()) as any
  if (!res.ok) {
    return { ok: false, error: String(json?.error || `http_${res.status}`) }
  }
  return json as AdminTelegramConfigGetResponse
}

export async function adminTelegramConfigSave(params: { botToken: string; botUsername: string; webhookSecret: string }) {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'adminTelegramConfigSave', ...params }),
  })
  const json = (await res.json()) as any
  if (!res.ok) throw new Error(String(json?.error || `http_${res.status}`))
  return json as { ok: true; configured: boolean; envOverrides: boolean } | { ok: false; error: string }
}

export async function adminTelegramConfigDelete() {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'adminTelegramConfigDelete' }),
  })
  const json = (await res.json()) as any
  if (!res.ok) throw new Error(String(json?.error || `http_${res.status}`))
  return json as { ok: true } | { ok: false; error: string }
}

export async function adminTelegramWebhookSet() {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'adminTelegramWebhookSet' }),
  })
  const json = (await res.json()) as any
  if (!res.ok) throw new Error(String(json?.error || `http_${res.status}`))
  return json as { ok: true; webhookUrl: string; telegram: any } | { ok: false; error: string }
}

export async function adminTelegramWebhookInfo() {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'adminTelegramWebhookInfo' }),
  })
  const json = (await res.json()) as any
  if (!res.ok) throw new Error(String(json?.error || `http_${res.status}`))
  return json as { ok: true; telegram: any } | { ok: false; error: string }
}
