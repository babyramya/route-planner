import { getMinutesLate, getTotalMinutesLate } from '../lib/lateness'
import type { Stop } from '../types'

type RouteSummaryProps = {
  stops: Stop[]
}

export function RouteSummary({ stops }: RouteSummaryProps) {
  const lateStops = stops.filter((stop) => getMinutesLate(stop) > 0)

  return (
    <dl className="route-summary">
      <div>
        <dt>Total stops</dt>
        <dd>{stops.length}</dd>
      </div>
      <div>
        <dt>Late stops</dt>
        <dd>{lateStops.length}</dd>
      </div>
      <div>
        <dt>Total minutes late</dt>
        <dd>{getTotalMinutesLate(stops)}</dd>
      </div>
    </dl>
  )
}
