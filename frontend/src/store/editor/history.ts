import type { Project, HistoryState } from '@/types'

export const MAX_HISTORY = 50

export function addToHistory(
  project: Project,
  history: HistoryState[],
  historyIndex: number
): { history: HistoryState[]; historyIndex: number } {
  const newHistory = history.slice(0, historyIndex + 1)
  newHistory.push({
    project: JSON.parse(JSON.stringify(project)),
    timestamp: Date.now(),
  })

  if (newHistory.length > MAX_HISTORY) {
    newHistory.shift()
    return { history: newHistory, historyIndex: newHistory.length - 1 }
  }

  return { history: newHistory, historyIndex: newHistory.length - 1 }
}
