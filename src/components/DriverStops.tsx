import type { Driver, Stop } from '../types'
import { StopItem } from './StopItem'

type DriverStopsProps = {
  driver: Driver
  stops: Stop[]
}

export function DriverStops({ driver, stops }: DriverStopsProps) {
  const headingId = `${driver.id}-heading`

  return (
    <section className="driver-stops" aria-labelledby={headingId}>
      <h2 id={headingId}>{driver.name}</h2>
      <ol>
        {stops.map((stop) => (
          <StopItem key={stop.id} stop={stop} />
        ))}
      </ol>
    </section>
  )
}
