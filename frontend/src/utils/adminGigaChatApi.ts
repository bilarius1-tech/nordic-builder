export type AdminGigaChatConfigGetResponse =
  | {
      ok: true
      configured: boolean
      source: 'env' | 'file' | 'none'
      envOverrides: boolean
      clientId: string
      scope: string
      authKeyHint: string
      fileExists: boolean
      file: { clientIdSet: boolean; scopeSet: boolean; authKeySet: boolean }
      env: { clientIdSet: boolean; scopeSet: boolean; authKeySet: boolean }
    }
  | { ok: false; error: string }

export async function adminGigaChatConfigGet(): Promise<AdminGigaChatConfigGetResponse> {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'adminGigaChatConfigGet' }),
  })
  const json = (await res.json()) as any
  if (!res.ok) {
    return { ok: false, error: String(json?.error || `http_${res.status}`) }
  }
  return json as AdminGigaChatConfigGetResponse
}

export async function adminGigaChatConfigSave(params: { clientId: string; scope: string; authKey: string }) {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'adminGigaChatConfigSave', ...params }),
  })
  const json = (await res.json()) as any
  if (!res.ok) throw new Error(String(json?.error || `http_${res.status}`))
  return json as { ok: true; configured: boolean; envOverrides: boolean } | { ok: false; error: string }
}

export async function adminGigaChatConfigDelete() {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'adminGigaChatConfigDelete' }),
  })
  const json = (await res.json()) as any
  if (!res.ok) throw new Error(String(json?.error || `http_${res.status}`))
  return json as { ok: true } | { ok: false; error: string }
}
