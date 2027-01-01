import { useEffect } from 'react'
import { useMap } from 'react-leaflet'
import type { Stop } from '../types'

type FitToStopsProps = {
  stops: Stop[]
}

// Zooms the map to fit the given stops. Also sets the map's first view.
export function FitToStops({ stops }: FitToStopsProps) {
  const map = useMap()

  const hasStops = stops.length > 0
  const south = Math.min(...stops.map((stop) => stop.lat))
  const north = Math.max(...stops.map((stop) => stop.lat))
  const west = Math.min(...stops.map((stop) => stop.lng))
  const east = Math.max(...stops.map((stop) => stop.lng))

  // Depends on the edges, not the stops, so a new route order keeps the view.
  useEffect(() => {
    if (!hasStops) return

    map.fitBounds(
      [
        [south, west],
        [north, east],
      ],
      { padding: [32, 32] },
    )
  }, [map, hasStops, south, west, north, east])

  return null
}
