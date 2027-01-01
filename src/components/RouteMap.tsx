import { MapContainer, TileLayer } from 'react-leaflet'
import type { Driver, Stop } from '../types'
import { getDriverStops } from '../utils/getDriverStops'
import { DriverRoute } from './DriverRoute'
import { FitToStops } from './FitToStops'

type RouteMapProps = {
  drivers: Driver[]
  stops: Stop[]
}

export function RouteMap({ drivers, stops }: RouteMapProps) {
  const visibleStops = drivers.flatMap((driver) =>
    getDriverStops(stops, driver.id),
  )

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
          />
        ))}
        <FitToStops stops={visibleStops} />
      </MapContainer>
    </section>
  )
}
