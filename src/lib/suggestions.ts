import type { Driver, Stop, Suggestion } from '../types'
import { isAiAnswer } from './isAiAnswer'
import { findBestMove } from './localHelper'
import { validateSuggestion } from './validateSuggestion'

// Longer than the server's own limit, so its timeout error arrives first.
const TIMEOUT_MS = 19_000

const fallbackMessages = {
  limit: 'The free AI limit was reached, so the local helper was used.',
  timeout: 'The AI took too long, so the local helper was used.',
  busy: 'The AI is busy, so the local helper was used.',
  invalid:
    "The AI's order was not valid or did not reduce late minutes, so the local helper was used.",
  unavailable: 'The AI is not available, so the local helper was used.',
}

type FallbackReason = keyof typeof fallbackMessages

function getFailureReason(status: number): FallbackReason {
  if (status === 429) return 'limit'
  if (status === 503) return 'busy'
  if (status === 504) return 'timeout'
  return 'unavailable'
}

// Returns a valid AI suggestion, or the reason there is none.
async function askAi(
  driver: Driver,
  stops: Stop[],
): Promise<Suggestion | FallbackReason> {
  const signal = AbortSignal.timeout(TIMEOUT_MS)
  try {
    const response = await fetch('/api/suggest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        driverId: driver.id,
        stopIds: stops.map((stop) => stop.id),
      }),
      signal,
    })
    if (!response.ok) return getFailureReason(response.status)

    const answer: unknown = await response.json()
    if (!isAiAnswer(answer)) return 'invalid'

    const suggestion: Suggestion = {
      driverId: driver.id,
      stopIds: answer.stopIds,
      reason: answer.reason,
      source: 'ai',
    }
    const result = validateSuggestion(suggestion, driver, stops)
    return result.isValid ? suggestion : 'invalid'
  } catch {
    return signal.aborted ? 'timeout' : 'unavailable'
  }
}

// Asks the AI first and uses the local helper if that fails.
// Expects the driver's stops in route order.
export async function getSuggestion(
  driver: Driver,
  stops: Stop[],
): Promise<Suggestion> {
  const result = await askAi(driver, stops)
  if (typeof result !== 'string') return result

  return {
    ...findBestMove(driver, stops),
    fallbackMessage: fallbackMessages[result],
  }
}
