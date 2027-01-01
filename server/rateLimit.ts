const MAX_REQUESTS = 5
const WINDOW_MS = 60_000

// Kept in memory, so each running copy of the function counts separately.
const requestCounts = new Map<string, number>()
let windowStart = 0

// Counts this request. Returns true if the visitor has sent too many.
export function isOverLimit(visitor: string): boolean {
  const now = Date.now()
  if (now - windowStart >= WINDOW_MS) {
    requestCounts.clear()
    windowStart = now
  }

  const count = (requestCounts.get(visitor) ?? 0) + 1
  requestCounts.set(visitor, count)
  return count > MAX_REQUESTS
}
