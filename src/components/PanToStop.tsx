import { useEffect } from 'react'
import { useMap } from 'react-leaflet'
import type { Stop } from '../types'

type PanToStopProps = {
  stop: Stop | undefined
}

// Centers the map on the given stop without changing the zoom.
export function PanToStop({ stop }: PanToStopProps) {
  const map = useMap()
  const lat = stop?.lat
  const lng = stop?.lng

  // Depends on the position, not the stop, so a new arrival time does not pan.
  useEffect(() => {
    if (lat === undefined || lng === undefined) return

    map.panTo([lat, lng])
  }, [map, lat, lng])

  return null
}
