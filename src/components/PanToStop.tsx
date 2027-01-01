import { useEffect } from 'react'
import { useMap } from 'react-leaflet'
import type { Stop } from '../types'

type PanToStopProps = {
  stop: Stop | undefined
}

// Centers the map on the given stop without changing the zoom.
export function PanToStop({ stop }: PanToStopProps) {
  const map = useMap()

  useEffect(() => {
    if (!stop) return

    map.panTo([stop.lat, stop.lng])
  }, [map, stop])

  return null
}
