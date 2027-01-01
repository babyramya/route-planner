import type { Stop } from '../types'

// Returns one driver's stops in route order.
export function getDriverStops(stops: Stop[], driverId: string): Stop[] {
  return stops
    .filter((stop) => stop.driverId === driverId)
    .sort((a, b) => a.order - b.order)
}
