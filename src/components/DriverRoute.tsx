import { divIcon } from 'leaflet'
import { Marker, Polyline } from 'react-leaflet'
import { getMinutesLate } from '../lib/lateness'
import type { Driver, Stop } from '../types'

type DriverRouteProps = {
  driver: Driver
  stops: Stop[]
  selectedStopId: string | null
  onStopClick: (stopId: string) => void
}

function createStopIcon(stop: Stop, color: string, isSelected: boolean) {
  const size = isSelected ? 40 : 28
  const classNames = ['stop-marker']
  if (isSelected) classNames.push('stop-marker-selected')
  if (getMinutesLate(stop) > 0) classNames.push('stop-marker-late')

  return divIcon({
    className: '',
    html: `<div class="${classNames.join(' ')}" style="background-color: ${color}">${stop.order}</div>`,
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
            icon={createStopIcon(stop, driver.color, isSelected)}
            zIndexOffset={isSelected ? 1000 : 0}
            eventHandlers={{ click: () => onStopClick(stop.id) }}
            keyboard={false}
          />
        )
      })}
    </>
  )
}
