export type AiSeoGenerateTarget = 'site' | 'page' | 'both'

export type AiSeoGenerateInput = {
  target: AiSeoGenerateTarget
  prompt?: string
  site?: {
    title?: string
    description?: string
    keywords?: string | string[]
    url?: string
    language?: string
  }
  page?: {
    title?: string
    description?: string
    keywords?: string | string[]
    slug?: string
    contentText?: string
  }
}

export type AiSeoGenerateResult = {
  site?: {
    title?: string
    description?: string
    keywords?: string[]
  }
  page?: {
    title?: string
    description?: string
    keywords?: string[]
    h1?: string
  }
}

type ApiResponse<T> = { ok: true } & T

type ApiError = { ok: false; error: string }

export async function aiSeoGenerate(input: AiSeoGenerateInput) {
  const res = await fetch('/__auth_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'aiSeoGenerate', input }),
  })
  let json: ApiResponse<{ result: AiSeoGenerateResult }> | ApiError | null = null
  try {
    json = (await res.json()) as ApiResponse<{ result: AiSeoGenerateResult }> | ApiError
  } catch {
    // ignore
  }
  if (!res.ok) {
    const msg = json && !json.ok ? json.error : `HTTP ${res.status}`
    throw new Error(msg)
  }
  if (!json || !json.ok) throw new Error(json ? json.error : 'bad_response')
  return json.result
}
