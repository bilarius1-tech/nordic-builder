import { create } from 'zustand'

export type DesignBlock01Breakpoint = 'desktop' | 'mobile'

type ClipboardItem = {
  kind: 'design-block-01-element'
  element: unknown
}

interface DesignBlock01UiState {
  bp: DesignBlock01Breakpoint
  selectedId: string | null
  selectedIds: string[]
  editingGroupId: string | null
  editingTextId: string | null
  clipboard: ClipboardItem | null

  setBp: (bp: DesignBlock01Breakpoint) => void
  select: (id: string | null) => void
  setSelection: (ids: string[], primaryId?: string | null) => void
  toggleSelect: (id: string) => void
  clearSelection: () => void
  enterGroupEdit: (groupId: string) => void
  exitGroupEdit: () => void
  toggleGroupEdit: (groupId: string) => void
  enterTextEdit: (id: string) => void
  exitTextEdit: () => void
  setClipboard: (item: ClipboardItem | null) => void
}

export const useDesignBlock01UiStore = create<DesignBlock01UiState>((set) => ({
  bp: 'desktop',
  selectedId: null,
  selectedIds: [],
  editingGroupId: null,
  editingTextId: null,
  clipboard: null,

  setBp: (bp) => set({ bp }),
  select: (id) =>
    set(() => {
      if (!id) return { selectedId: null, selectedIds: [], editingTextId: null }
      return { selectedId: id, selectedIds: [id], editingTextId: null }
    }),
  setSelection: (ids, primaryId) =>
    set(() => {
      const uniq = Array.from(new Set((ids || []).filter(Boolean)))
      const primary = primaryId && uniq.includes(primaryId) ? primaryId : uniq[0] ?? null
      return { selectedIds: uniq, selectedId: primary, editingTextId: null }
    }),
  toggleSelect: (id) =>
    set((s) => {
      const exists = s.selectedIds.includes(id)
      if (exists) {
        const next = s.selectedIds.filter((x) => x !== id)
        const nextPrimary = s.selectedId === id ? next[0] ?? null : s.selectedId
        return { selectedIds: next, selectedId: nextPrimary, editingTextId: null }
      }
      return { selectedIds: [...s.selectedIds, id], selectedId: id, editingTextId: null }
    }),
  clearSelection: () => set({ selectedId: null, selectedIds: [], editingTextId: null }),
  enterGroupEdit: (groupId) => set({ editingGroupId: groupId }),
  exitGroupEdit: () => set({ editingGroupId: null }),
  toggleGroupEdit: (groupId) =>
    set((s) => ({ editingGroupId: s.editingGroupId === groupId ? null : groupId })),
  enterTextEdit: (id) => set({ editingTextId: id }),
  exitTextEdit: () => set({ editingTextId: null }),
  setClipboard: (item) => set({ clipboard: item }),
}))
