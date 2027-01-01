import type { Driver, Stop } from '../types'
import { DriverStops } from './DriverStops'

type StopListProps = {
  drivers: Driver[]
  stops: Stop[]
}

export function StopList({ drivers, stops }: StopListProps) {
  return (
    // tabIndex lets keyboard users focus the list and scroll it.
    <section className="stop-list" aria-label="Stops" tabIndex={0}>
      {drivers.map((driver) => (
        <DriverStops
          key={driver.id}
          driver={driver}
          stops={stops
            .filter((stop) => stop.driverId === driver.id)
            .sort((a, b) => a.order - b.order)}
        />
      ))}
    </section>
  )
}
