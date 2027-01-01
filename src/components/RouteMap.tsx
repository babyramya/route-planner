import { useMemo } from 'react'
import { MapContainer, TileLayer } from 'react-leaflet'
import type { Driver, Stop } from '../types'
import { getDriverStops } from '../utils/getDriverStops'
import { DriverRoute } from './DriverRoute'
import { FitToStops } from './FitToStops'
import { PanToStop } from './PanToStop'

type RouteMapProps = {
  drivers: Driver[]
  stops: Stop[]
  selectedStopId: string | null
  onStopClick: (stopId: string) => void
}

export function RouteMap({
  drivers,
  stops,
  selectedStopId,
  onStopClick,
}: RouteMapProps) {
  // Memoized so FitToStops does not refit the map when a stop is selected.
  const visibleStops = useMemo(
    () => drivers.flatMap((driver) => getDriverStops(stops, driver.id)),
    [drivers, stops],
  )
  const selectedStop = visibleStops.find((stop) => stop.id === selectedStopId)

  return (
    <section className="route-map" aria-label="Map">
      <MapContainer>
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
        />
        {drivers.map((driver) => (
          <DriverRoute
            key={driver.id}
            driver={driver}
            stops={getDriverStops(stops, driver.id)}
            selectedStopId={selectedStopId}
            onStopClick={onStopClick}
          />
        ))}
        <FitToStops stops={visibleStops} />
        <PanToStop stop={selectedStop} />
      </MapContainer>
    </section>
  )
}
