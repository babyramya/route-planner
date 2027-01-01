import { validateSuggestion } from '../lib/validateSuggestion'
import type { Driver, Stop, Suggestion, SuggestionSource } from '../types'
import { getDriverStops } from '../utils/getDriverStops'

// A validated suggestion, waiting for the dispatcher's decision.
export type Proposal = {
  driverId: string
  reason: string
  source: SuggestionSource
  fallbackMessage?: string
  newRoute: Stop[]
}

export type SuggestionRequest =
  | { status: 'idle' }
  | { status: 'loading'; driverId: string }
  | { status: 'error'; driverId: string; message: string }

// The stops and proposal are from before the decision, so undo can restore them.
export type HistoryEntry = {
  decision: 'approved' | 'rejected'
  stops: Stop[]
  proposal: Proposal
}

export type RouteState = {
  stops: Stop[]
  proposal: Proposal | null
  request: SuggestionRequest
  history: HistoryEntry[]
}

export type RouteAction =
  | { type: 'suggestionRequested'; driverId: string }
  | { type: 'suggestionReceived'; driver: Driver; suggestion: Suggestion }
  | { type: 'suggestionFailed'; driverId: string; message: string }
  | { type: 'approved' }
  | { type: 'rejected' }
  | { type: 'undone' }

export function createRouteState(stops: Stop[]): RouteState {
  return { stops, proposal: null, request: { status: 'idle' }, history: [] }
}

function isLoadingFor(state: RouteState, driverId: string): boolean {
  return (
    state.request.status === 'loading' && state.request.driverId === driverId
  )
}

function receiveSuggestion(
  state: RouteState,
  driver: Driver,
  suggestion: Suggestion,
): RouteState {
  if (!isLoadingFor(state, driver.id)) return state

  const driverStops = getDriverStops(state.stops, driver.id)
  const result = validateSuggestion(suggestion, driver, driverStops)

  if (!result.isValid) {
    const message = suggestion.fallbackMessage
      ? `${suggestion.fallbackMessage} ${result.error}`
      : result.error
    return {
      ...state,
      request: { status: 'error', driverId: driver.id, message },
    }
  }

  return {
    ...state,
    request: { status: 'idle' },
    proposal: {
      driverId: driver.id,
      reason: suggestion.reason,
      source: suggestion.source,
      fallbackMessage: suggestion.fallbackMessage,
      newRoute: result.newRoute,
    },
  }
}

// Closes the proposal and saves the state from before the decision.
function decide(
  state: RouteState,
  decision: HistoryEntry['decision'],
): RouteState {
  const { stops, proposal, history } = state
  if (!proposal) return state

  const newStops =
    decision === 'approved'
      ? stops.map(
          (stop) => proposal.newRoute.find(({ id }) => id === stop.id) ?? stop,
        )
      : stops

  return {
    ...state,
    stops: newStops,
    proposal: null,
    history: [...history, { decision, stops, proposal }],
  }
}

function undo(state: RouteState): RouteState {
  const lastEntry = state.history.at(-1)
  if (!lastEntry || state.request.status === 'loading') return state

  return {
    stops: lastEntry.stops,
    proposal: lastEntry.proposal,
    request: { status: 'idle' },
    history: state.history.slice(0, -1),
  }
}

export function routeReducer(
  state: RouteState,
  action: RouteAction,
): RouteState {
  switch (action.type) {
    case 'suggestionRequested':
      return {
        ...state,
        proposal: null,
        request: { status: 'loading', driverId: action.driverId },
      }
    case 'suggestionReceived':
      return receiveSuggestion(state, action.driver, action.suggestion)
    case 'suggestionFailed':
      if (!isLoadingFor(state, action.driverId)) return state
      return {
        ...state,
        request: {
          status: 'error',
          driverId: action.driverId,
          message: action.message,
        },
      }
    case 'approved':
      return decide(state, 'approved')
    case 'rejected':
      return decide(state, 'rejected')
    case 'undone':
      return undo(state)
  }
}
