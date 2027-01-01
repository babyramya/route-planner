import { latLngBounds } from 'leaflet'
import { useEffect } from 'react'
import { useMap } from 'react-leaflet'
import type { Stop } from '../types'

type FitToStopsProps = {
  stops: Stop[]
}

// Zooms the map to fit the given stops. Also sets the map's first view.
export function FitToStops({ stops }: FitToStopsProps) {
  const map = useMap()

  useEffect(() => {
    if (stops.length === 0) return

    const bounds = latLngBounds(stops.map((stop) => [stop.lat, stop.lng]))
    map.fitBounds(bounds, { padding: [32, 32] })
  }, [map, stops])

  return null
}
