import { getTotalMinutesLate } from '../lib/lateness'
import { sourceLabels } from '../lib/sourceLabels'
import type { Proposal } from '../state/routeReducer'
import type { Driver, Stop } from '../types'

type SuggestionPanelProps = {
  driver: Driver
  stops: Stop[]
  proposal: Proposal
  onApprove: () => void
  onReject: () => void
}

// Expects the driver's current stops in route order.
export function SuggestionPanel({
  driver,
  stops,
  proposal,
  onApprove,
  onReject,
}: SuggestionPanelProps) {
  const headingId = `${driver.id}-suggestion-heading`
  const movedStops = proposal.newRoute.flatMap((newStop) => {
    const oldStop = stops.find((stop) => stop.id === newStop.id)
    if (!oldStop || oldStop.order === newStop.order) return []
    return [{ ...newStop, oldOrder: oldStop.order }]
  })

  return (
    <section className="suggestion-panel" aria-labelledby={headingId}>
      <h3 id={headingId}>Suggested fix for {driver.name}</h3>
      <p>Source: {sourceLabels[proposal.source]}</p>
      {proposal.fallbackMessage && <p>{proposal.fallbackMessage}</p>}
      <p>{proposal.reason}</p>
      <h4>Stops that move</h4>
      <ul>
        {movedStops.map((stop) => (
          <li key={stop.id}>
            {stop.customer}: stop {stop.oldOrder} to stop {stop.order}
          </li>
        ))}
      </ul>
      <dl>
        <div>
          <dt>Late minutes before</dt>
          <dd>{getTotalMinutesLate(stops)}</dd>
        </div>
        <div>
          <dt>Late minutes after</dt>
          <dd>{getTotalMinutesLate(proposal.newRoute)}</dd>
        </div>
      </dl>
      <div className="suggestion-actions">
        <button type="button" className="action-button" onClick={onApprove}>
          Approve
        </button>
        <button type="button" className="action-button" onClick={onReject}>
          Reject
        </button>
      </div>
    </section>
  )
}
