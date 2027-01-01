// All times are minutes after midnight, so 9:30 AM is 570.

export type Driver = {
  id: string
  name: string
  color: string
  startTime: number
}

export type Stop = {
  id: string
  driverId: string
  customer: string
  address: string
  lat: number
  lng: number
  order: number
  windowStart: number
  windowEnd: number
  estimatedArrival: number
}

export type SuggestionSource = 'ai' | 'local'

export type Suggestion = {
  driverId: string
  // All of the driver's stops, in the suggested order.
  stopIds: string[]
  reason: string
  source: SuggestionSource
  // Why the local helper was used instead of AI.
  fallbackMessage?: string
}
