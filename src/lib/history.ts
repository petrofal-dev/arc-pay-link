import { HISTORY_KEY } from './config'
import type { PayRequest } from './link'

export interface HistoryItem extends PayRequest {
  createdAt: number
}

const MAX_ITEMS = 6

export function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ITEMS) : []
  } catch {
    // Storage can be blocked or hold junk; an empty list is a fine fallback.
    return []
  }
}

export function rememberRequest(request: PayRequest): HistoryItem[] {
  const next: HistoryItem[] = [
    { ...request, createdAt: Date.now() },
    ...loadHistory().filter(
      (h) => !(h.to === request.to && h.amount === request.amount && h.memo === request.memo),
    ),
  ].slice(0, MAX_ITEMS)

  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
  } catch {
    // Not critical — history is a convenience only.
  }
  return next
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY)
  } catch {
    // ignore
  }
}
