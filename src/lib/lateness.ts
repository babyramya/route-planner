import type { Stop } from '../types'

// Returns 0 for an on-time stop. Arriving exactly at the window end is on time.
export function getMinutesLate(stop: Stop): number {
  return Math.max(0, stop.estimatedArrival - stop.windowEnd)
}

export function getTotalMinutesLate(stops: Stop[]): number {
  return stops.reduce((total, stop) => total + getMinutesLate(stop), 0)
}
