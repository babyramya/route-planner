import { divIcon } from 'leaflet'
import { Marker, Polyline } from 'react-leaflet'
import type { Driver, Stop } from '../types'

type DriverRouteProps = {
  driver: Driver
  stops: Stop[]
}

function createStopIcon(order: number, color: string) {
  return divIcon({
    className: '',
    html: `<div class="stop-marker" style="background-color: ${color}">${order}</div>`,
    iconSize: [28, 28],
  })
}

// Expects the driver's stops in route order.
export function DriverRoute({ driver, stops }: DriverRouteProps) {
  return (
    <>
      <Polyline
        positions={stops.map((stop) => [stop.lat, stop.lng])}
        pathOptions={{ color: driver.color }}
        interactive={false}
      />
      {stops.map((stop) => (
        <Marker
          key={stop.id}
          position={[stop.lat, stop.lng]}
          icon={createStopIcon(stop.order, driver.color)}
          interactive={false}
          keyboard={false}
        />
      ))}
    </>
  )
}
