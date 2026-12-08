import { create } from 'zustand'
import { authApiMe } from '@utils/authApi'

type MeUser = NonNullable<Awaited<ReturnType<typeof authApiMe>>['user']>

type Entitlements = {
  subscription?: {
    status: string
    plan: string | null
    isActive: boolean
    isPro: boolean
  }
} | null

type AuthState = {
  me: MeUser | null
  entitlements: Entitlements
  isLoading: boolean
  lastError?: string
  refresh: () => Promise<void>
  clear: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  me: null,
  entitlements: null,
  isLoading: false,

  refresh: async () => {
    set({ isLoading: true, lastError: undefined })
    try {
      const r = await authApiMe()
      set({ me: r.user, entitlements: (r as any).entitlements ?? null })
    } catch (e: any) {
      set({ me: null, entitlements: null, lastError: String(e?.message || e) })
    } finally {
      set({ isLoading: false })
    }
  },

  clear: () => set({ me: null, entitlements: null, lastError: undefined }),
}))
