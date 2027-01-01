import { divIcon } from 'leaflet'
import { Marker, Polyline } from 'react-leaflet'
import type { Driver, Stop } from '../types'

type DriverRouteProps = {
  driver: Driver
  stops: Stop[]
  selectedStopId: string | null
  onStopClick: (stopId: string) => void
}

function createStopIcon(order: number, color: string, isSelected: boolean) {
  const size = isSelected ? 40 : 28
  const className = isSelected
    ? 'stop-marker stop-marker-selected'
    : 'stop-marker'

  return divIcon({
    className: '',
    html: `<div class="${className}" style="background-color: ${color}">${order}</div>`,
    iconSize: [size, size],
  })
}

// Expects the driver's stops in route order.
export function DriverRoute({
  driver,
  stops,
  selectedStopId,
  onStopClick,
}: DriverRouteProps) {
  return (
    <>
      <Polyline
        positions={stops.map((stop) => [stop.lat, stop.lng])}
        pathOptions={{ color: driver.color }}
        interactive={false}
      />
      {stops.map((stop) => {
        const isSelected = stop.id === selectedStopId

        return (
          // Not focusable: keyboard users select stops with the list buttons.
          <Marker
            key={stop.id}
            position={[stop.lat, stop.lng]}
            icon={createStopIcon(stop.order, driver.color, isSelected)}
            zIndexOffset={isSelected ? 1000 : 0}
            eventHandlers={{ click: () => onStopClick(stop.id) }}
            keyboard={false}
          />
        )
      })}
    </>
  )
}
