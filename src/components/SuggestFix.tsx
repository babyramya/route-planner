import { getTotalMinutesLate } from '../lib/lateness'
import { sourceLabels } from '../lib/sourceLabels'
import type { Proposal, SuggestionRequest } from '../state/routeReducer'
import type { Driver, Stop } from '../types'
import { SuggestionPanel } from './SuggestionPanel'

type SuggestFixProps = {
  driver: Driver
  stops: Stop[]
  proposal: Proposal | null
  request: SuggestionRequest
  onSuggest: (driver: Driver) => void
  onApprove: () => void
  onReject: () => void
}

// Expects the driver's stops in route order.
export function SuggestFix({
  driver,
  stops,
  proposal,
  request,
  onSuggest,
  onApprove,
  onReject,
}: SuggestFixProps) {
  if (getTotalMinutesLate(stops) === 0) return null

  const driverProposal = proposal?.driverId === driver.id ? proposal : null
  const isLoading =
    request.status === 'loading' && request.driverId === driver.id
  const error =
    request.status === 'error' && request.driverId === driver.id
      ? request.message
      : null

  let statusText = ''
  if (isLoading) statusText = 'Asking AI...'
  if (driverProposal) {
    statusText = `Suggestion ready to review. Source: ${sourceLabels[driverProposal.source]}.`
    if (driverProposal.fallbackMessage) {
      statusText += ` ${driverProposal.fallbackMessage}`
    }
  }

  return (
    <div className="suggest-fix">
      {/* aria-disabled, unlike disabled, keeps keyboard focus on the button. */}
      <button
        type="button"
        className="action-button"
        aria-label={`Suggest a fix for ${driver.name}`}
        aria-disabled={request.status === 'loading'}
        onClick={() => onSuggest(driver)}
      >
        Suggest a fix
      </button>
      <p role="status">{statusText}</p>
      {error && (
        <p role="alert" className="suggestion-error">
          {error}
        </p>
      )}
      {driverProposal && (
        <SuggestionPanel
          driver={driver}
          stops={stops}
          proposal={driverProposal}
          onApprove={onApprove}
          onReject={onReject}
        />
      )}
    </div>
  )
}
