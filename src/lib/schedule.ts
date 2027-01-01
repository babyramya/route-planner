import type { Stop } from '../types'

const EARTH_RADIUS_MILES = 3958.8
// Roads are longer than the straight line between two stops.
const ROAD_FACTOR = 1.3
const SPEED_MPH = 25
export const SERVICE_MINUTES = 10

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

// Straight-line distance over the Earth's surface (haversine formula).
function getDistanceMiles(from: Stop, to: Stop): number {
  const halfLat = toRadians(to.lat - from.lat) / 2
  const halfLng = toRadians(to.lng - from.lng) / 2
  const a =
    Math.sin(halfLat) ** 2 +
    Math.cos(toRadians(from.lat)) *
      Math.cos(toRadians(to.lat)) *
      Math.sin(halfLng) ** 2

  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(a))
}

export function getTravelMinutes(from: Stop, to: Stop): number {
  const roadMiles = getDistanceMiles(from, to) * ROAD_FACTOR
  return Math.round((roadMiles / SPEED_MPH) * 60)
}

// Expects one driver's stops, in the order they will be visited.
// Returns new stops with updated order and estimatedArrival.
// The arrival is when the driver gets there, before any wait for the window.
export function recalculateArrivals(stops: Stop[], startTime: number): Stop[] {
  let arrival = startTime

  return stops.map((stop, index) => {
    if (index > 0) {
      const previous = stops[index - 1]
      const serviceStart = Math.max(arrival, previous.windowStart)
      arrival =
        serviceStart + SERVICE_MINUTES + getTravelMinutes(previous, stop)
    }

    return { ...stop, order: index + 1, estimatedArrival: arrival }
  })
}
