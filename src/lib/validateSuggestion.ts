import type { Driver, Stop, Suggestion } from '../types'
import { getTotalMinutesLate } from './lateness'
import { recalculateArrivals } from './schedule'

type ValidationResult =
  | { isValid: true; newRoute: Stop[] }
  | { isValid: false; error: string }

// Expects the driver's current stops in route order.
export function validateSuggestion(
  suggestion: Suggestion,
  driver: Driver,
  stops: Stop[],
): ValidationResult {
  if (suggestion.driverId !== driver.id) {
    return { isValid: false, error: 'The suggestion is for another driver.' }
  }

  const stopsById = new Map(stops.map((stop) => [stop.id, stop]))
  const orderedStops: Stop[] = []

  for (const stopId of suggestion.stopIds) {
    const stop = stopsById.get(stopId)
    if (!stop) {
      return {
        isValid: false,
        error: 'The suggestion has a stop that is not on this route.',
      }
    }
    orderedStops.push(stop)
  }

  if (new Set(orderedStops).size < orderedStops.length) {
    return { isValid: false, error: 'The suggestion repeats a stop.' }
  }

  if (orderedStops.length < stops.length) {
    return { isValid: false, error: 'The suggestion is missing a stop.' }
  }

  const newRoute = recalculateArrivals(orderedStops, driver.startTime)
  if (getTotalMinutesLate(newRoute) >= getTotalMinutesLate(stops)) {
    return {
      isValid: false,
      error: 'No change was found that reduces late minutes.',
    }
  }

  return { isValid: true, newRoute }
}
