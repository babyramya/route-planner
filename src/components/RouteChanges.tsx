import type { RefObject } from 'react'
import type { HistoryEntry } from '../state/routeReducer'
import type { Driver } from '../types'

type RouteChangesProps = {
  drivers: Driver[]
  lastEntry: HistoryEntry | undefined
  isLoading: boolean
  onUndo: () => void
  ref: RefObject<HTMLDivElement | null>
}

// Shows the last decision and lets the dispatcher undo it.
export function RouteChanges({
  drivers,
  lastEntry,
  isLoading,
  onUndo,
  ref,
}: RouteChangesProps) {
  const driver = drivers.find(({ id }) => id === lastEntry?.proposal.driverId)
  const decisionText =
    lastEntry?.decision === 'approved' ? 'Approved' : 'Rejected'

  return (
    // tabIndex lets the app move focus here after a decision or an undo.
    <div
      ref={ref}
      className="route-changes"
      role="group"
      aria-label="Route changes"
      tabIndex={-1}
    >
      {lastEntry ? (
        <>
          <p>
            {decisionText}: {driver?.name}
          </p>
          <button
            type="button"
            className="action-button"
            disabled={isLoading}
            onClick={onUndo}
          >
            Undo
          </button>
        </>
      ) : (
        <p>No route changes yet</p>
      )}
    </div>
  )
}
