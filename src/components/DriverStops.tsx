import type { Proposal, SuggestionRequest } from '../state/routeReducer'
import type { Driver, Stop } from '../types'
import { StopItem } from './StopItem'
import { SuggestFix } from './SuggestFix'

type DriverStopsProps = {
  driver: Driver
  stops: Stop[]
  selectedStopId: string | null
  proposal: Proposal | null
  request: SuggestionRequest
  onStopClick: (stopId: string) => void
  onSuggest: (driver: Driver) => void
  onApprove: () => void
  onReject: () => void
}

export function DriverStops({
  driver,
  stops,
  selectedStopId,
  proposal,
  request,
  onStopClick,
  onSuggest,
  onApprove,
  onReject,
}: DriverStopsProps) {
  const headingId = `${driver.id}-heading`

  return (
    <section className="driver-stops" aria-labelledby={headingId}>
      <h2 id={headingId}>{driver.name}</h2>
      <SuggestFix
        driver={driver}
        stops={stops}
        proposal={proposal}
        request={request}
        onSuggest={onSuggest}
        onApprove={onApprove}
        onReject={onReject}
      />
      <ol>
        {stops.map((stop) => (
          <StopItem
            key={stop.id}
            stop={stop}
            isSelected={stop.id === selectedStopId}
            onStopClick={onStopClick}
          />
        ))}
      </ol>
    </section>
  )
}
