export type AiAnswer = {
  stopIds: string[]
  reason: string
}

// Checks only the shape. validateSuggestion checks the order itself.
// The server imports this file, so keep it free of runtime imports.
export function isAiAnswer(value: unknown): value is AiAnswer {
  return (
    typeof value === 'object' &&
    value !== null &&
    'stopIds' in value &&
    Array.isArray(value.stopIds) &&
    value.stopIds.every((stopId) => typeof stopId === 'string') &&
    'reason' in value &&
    typeof value.reason === 'string' &&
    value.reason.trim() !== ''
  )
}
