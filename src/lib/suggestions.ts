import type { Driver, Stop, Suggestion } from '../types'
import { getTotalMinutesLate } from './lateness'
import { recalculateArrivals } from './schedule'

const DELAY_MS = 600

function moveStop(stops: Stop[], from: number, to: number): Stop[] {
  const newStops = stops.filter((_, index) => index !== from)
  newStops.splice(to, 0, stops[from])
  return newStops
}

// Fewer late minutes is better. If equal, finishing the route earlier is better.
function isBetterRoute(route: Stop[], best: Stop[]): boolean {
  const lateDifference = getTotalMinutesLate(route) - getTotalMinutesLate(best)
  if (lateDifference !== 0) return lateDifference < 0

  return (
    route[route.length - 1].estimatedArrival <
    best[best.length - 1].estimatedArrival
  )
}

// Tries moving each stop to every other position and keeps the best route.
function findBestMove(driver: Driver, stops: Stop[]): Suggestion {
  const minutesBefore = getTotalMinutesLate(stops)
  let bestRoute = stops
  let reason = 'Moving one stop does not reduce late minutes.'

  for (let from = 0; from < stops.length; from++) {
    for (let to = 0; to < stops.length; to++) {
      if (from === to) continue

      const route = recalculateArrivals(
        moveStop(stops, from, to),
        driver.startTime,
      )
      const minutesAfter = getTotalMinutesLate(route)

      if (minutesAfter < minutesBefore && isBetterRoute(route, bestRoute)) {
        bestRoute = route
        reason = `Moving ${stops[from].customer} from stop ${from + 1} to stop ${to + 1} cuts late time from ${minutesBefore} to ${minutesAfter} minutes.`
      }
    }
  }

  return {
    driverId: driver.id,
    stopIds: bestRoute.map((stop) => stop.id),
    reason,
  }
}

// Expects the driver's stops in route order.
// Returns the current order if no move helps. validateSuggestion rejects that.
export async function getSuggestion(
  driver: Driver,
  stops: Stop[],
): Promise<Suggestion> {
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS))
  return findBestMove(driver, stops)
}
