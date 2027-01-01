import type { Driver, Stop } from '../types'
import { getDriverStops } from '../utils/getDriverStops'
import { DriverStops } from './DriverStops'

type StopListProps = {
  drivers: Driver[]
  stops: Stop[]
  selectedStopId: string | null
  onStopClick: (stopId: string) => void
}

export function StopList({
  drivers,
  stops,
  selectedStopId,
  onStopClick,
}: StopListProps) {
  return (
    // tabIndex lets keyboard users focus the list and scroll it.
    <section className="stop-list" aria-label="Stops" tabIndex={0}>
      {drivers.map((driver) => (
        <DriverStops
          key={driver.id}
          driver={driver}
          stops={getDriverStops(stops, driver.id)}
          selectedStopId={selectedStopId}
          onStopClick={onStopClick}
        />
      ))}
    </section>
  )
}
