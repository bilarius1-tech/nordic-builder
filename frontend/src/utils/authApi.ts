export type AuthMeResponse = {
  ok: true
  user: null | {
    id: number
    email: string | null
    yandexId: string | null
    name: string | null
    role: 'user' | 'admin' | string
  }
  entitlements?: null | {
    subscription?: {
      status: string
      plan: string | null
      isActive: boolean
      isPro: boolean
    }
  }
}

export function authLoginUrl() {
  return '/__auth_api.php?action=yandexStart'
}

export async function authApiMe(): Promise<AuthMeResponse> {
  const res = await fetch('/__auth_api.php?action=me', { cache: 'no-store', credentials: 'include' })
  if (!res.ok) throw new Error(`authApiMe failed: ${res.status}`)
  return (await res.json()) as AuthMeResponse
}

export async function authApiLogout(): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await fetch('/__auth_api.php?action=logout', { cache: 'no-store', credentials: 'include' })
  if (!res.ok) return { ok: false, error: `logout_failed_${res.status}` }
  return (await res.json()) as { ok: true }
}

export async function authApiGrantPro(email?: string) {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'grantPro', email }),
  })
  if (!res.ok) throw new Error(`grantPro failed: ${res.status}`)
  return (await res.json()) as { ok: true } | { ok: false; error: string }
}

export async function authApiRegister(email: string, password: string, name?: string | null) {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'register', email, password, name }),
  })
  const json = (await res.json()) as any
  if (!res.ok) {
    throw new Error(String(json?.error || `register_failed_${res.status}`))
  }
  return json as AuthMeResponse | { ok: false; error: string }
}

export async function authApiLoginPassword(email: string, password: string) {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'loginPassword', email, password }),
  })
  const json = (await res.json()) as any
  if (!res.ok) {
    throw new Error(String(json?.error || `login_failed_${res.status}`))
  }
  return json as AuthMeResponse | { ok: false; error: string }
}

export async function authApiAdminSecretLogin(secret: string) {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'adminSecretLogin', secret }),
  })
  const json = (await res.json()) as any
  if (!res.ok) {
    throw new Error(String(json?.error || `adminSecretLogin_failed_${res.status}`))
  }
  return json as AuthMeResponse | { ok: false; error: string }
}

export async function authApiGuestLogin(name?: string | null) {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'guestLogin', name }),
  })
  const json = (await res.json()) as any
  if (!res.ok) {
    throw new Error(String(json?.error || `guestLogin_failed_${res.status}`))
  }
  return json as AuthMeResponse | { ok: false; error: string }
}

export type AdminUsersListResponse = {
  ok: true
  users: Array<{
    id: number
    email: string | null
    yandexId: string | null
    name: string | null
    role: string
    createdAt: string
    updatedAt: string
    providers: { yandex: boolean; password: boolean }
  }>
  total: number
  limit: number
  offset: number
}

export async function authApiUsersList(limit = 50, offset = 0): Promise<AdminUsersListResponse> {
  const res = await fetch(
    `/__auth_api.php?action=usersList&limit=${encodeURIComponent(String(limit))}&offset=${encodeURIComponent(String(offset))}`,
    {
    cache: 'no-store',
    credentials: 'include',
    }
  )
  if (!res.ok) throw new Error(`usersList failed: ${res.status}`)
  return (await res.json()) as AdminUsersListResponse
}

export async function authApiSeedDemoUsers(count = 3) {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'seedDemoUsers', count }),
  })
  const json = (await res.json()) as any
  if (!res.ok) throw new Error(String(json?.error || `seedDemoUsers_failed_${res.status}`))
  return json as { ok: true; created: number } | { ok: false; error: string }
}
