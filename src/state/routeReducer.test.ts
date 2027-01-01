import { describe, expect, test } from 'vitest'
import { drivers, stops } from '../data/sampleData'
import { getTotalMinutesLate } from '../lib/lateness'
import type { Suggestion } from '../types'
import { getDriverStops } from '../utils/getDriverStops'
import { createRouteState, routeReducer } from './routeReducer'
import type { RouteAction, RouteState } from './routeReducer'

const [maya, andre] = drivers
const initialState = createRouteState(stops)

const mayaSuggestion: Suggestion = {
  driverId: maya.id,
  stopIds: ['stop-4', 'stop-1', 'stop-2', 'stop-3', 'stop-5', 'stop-6', 'stop-7', 'stop-8'],
  reason: 'Maya reason',
  source: 'ai',
}

const andreSuggestion: Suggestion = {
  driverId: andre.id,
  stopIds: ['stop-13', 'stop-9', 'stop-10', 'stop-11', 'stop-12', 'stop-14', 'stop-15', 'stop-16'],
  reason: 'Andre reason',
  source: 'local',
  fallbackMessage: 'The AI failed.',
}

const requestMaya: RouteAction = {
  type: 'suggestionRequested',
  driverId: maya.id,
}
const receiveMaya: RouteAction = {
  type: 'suggestionReceived',
  driver: maya,
  suggestion: mayaSuggestion,
}
const requestAndre: RouteAction = {
  type: 'suggestionRequested',
  driverId: andre.id,
}
const receiveAndre: RouteAction = {
  type: 'suggestionReceived',
  driver: andre,
  suggestion: andreSuggestion,
}

function run(state: RouteState, ...actions: RouteAction[]): RouteState {
  return actions.reduce(routeReducer, state)
}

const loadingState = run(initialState, requestMaya)
const proposedState = run(loadingState, receiveMaya)

describe('requesting a suggestion', () => {
  test('shows loading for the driver', () => {
    expect(loadingState.request).toEqual({
      status: 'loading',
      driverId: maya.id,
    })
  })

  test('a valid suggestion opens a proposal without changing the stops', () => {
    expect(proposedState.stops).toBe(stops)
    expect(proposedState.request).toEqual({ status: 'idle' })
    expect(proposedState.proposal?.reason).toBe('Maya reason')
    expect(proposedState.history).toEqual([])
  })

  test('an invalid suggestion gives an error and no proposal', () => {
    const state = run(loadingState, {
      type: 'suggestionReceived',
      driver: maya,
      suggestion: { ...mayaSuggestion, stopIds: ['stop-4'] },
    })

    expect(state.stops).toBe(stops)
    expect(state.proposal).toBeNull()
    expect(state.request).toMatchObject({
      status: 'error',
      driverId: maya.id,
    })
  })

  test('a proposal keeps its source and fallback message', () => {
    expect(proposedState.proposal?.source).toBe('ai')
    expect(proposedState.proposal?.fallbackMessage).toBeUndefined()
    expect(run(initialState, requestAndre, receiveAndre).proposal).toMatchObject({
      source: 'local',
      fallbackMessage: 'The AI failed.',
    })
  })

  test('an invalid local suggestion also says why AI was not used', () => {
    const state = run(initialState, requestAndre, {
      type: 'suggestionReceived',
      driver: andre,
      suggestion: { ...andreSuggestion, stopIds: ['stop-13'] },
    })

    expect(state.request).toMatchObject({
      status: 'error',
      message: 'The AI failed. The suggestion is missing a stop.',
    })
  })

  test('a failed request gives an error, and a new request clears it', () => {
    const failedState = run(loadingState, {
      type: 'suggestionFailed',
      driverId: maya.id,
      message: 'Failed',
    })

    expect(failedState.stops).toBe(stops)
    expect(failedState.request).toEqual({
      status: 'error',
      driverId: maya.id,
      message: 'Failed',
    })
    expect(run(failedState, requestMaya).request.status).toBe('loading')
  })

  test('a new request replaces the open proposal without adding history', () => {
    const state = run(proposedState, requestAndre)
    expect(state.proposal).toBeNull()
    expect(state.history).toEqual([])
  })

  test('ignores responses that are not being waited for', () => {
    expect(run(initialState, receiveMaya)).toBe(initialState)
    expect(run(loadingState, receiveAndre)).toBe(loadingState)
    expect(
      run(loadingState, {
        type: 'suggestionFailed',
        driverId: andre.id,
        message: 'Failed',
      }),
    ).toBe(loadingState)
  })
})

describe('deciding', () => {
  test("approve changes only that driver's stops", () => {
    const state = run(proposedState, { type: 'approved' })
    const mayaRoute = getDriverStops(state.stops, maya.id)

    expect(mayaRoute.map((stop) => stop.id)).toEqual(mayaSuggestion.stopIds)
    expect(getTotalMinutesLate(mayaRoute)).toBe(14)
    expect(state.stops.filter((stop) => stop.driverId !== maya.id)).toEqual(
      stops.filter((stop) => stop.driverId !== maya.id),
    )
    expect(state.proposal).toBeNull()
  })

  test('reject closes the proposal without changing the stops', () => {
    const state = run(proposedState, { type: 'rejected' })
    expect(state.stops).toBe(stops)
    expect(state.proposal).toBeNull()
    expect(state.history).toHaveLength(1)
  })

  test('approve and reject do nothing without a proposal', () => {
    expect(run(initialState, { type: 'approved' })).toBe(initialState)
    expect(run(initialState, { type: 'rejected' })).toBe(initialState)
  })
})

describe('undo', () => {
  test.each(['approved', 'rejected'] as const)(
    'restores the state from before the suggestion was %s',
    (type) => {
      expect(run(proposedState, { type }, { type: 'undone' })).toEqual(
        proposedState,
      )
    },
  )

  test('restores the source and fallback message', () => {
    const state = run(
      initialState,
      requestAndre,
      receiveAndre,
      { type: 'approved' },
      { type: 'undone' },
    )
    expect(state.proposal).toMatchObject({
      source: 'local',
      fallbackMessage: 'The AI failed.',
    })
  })

  test('undoes several decisions, newest first', () => {
    const mayaApproved = run(proposedState, { type: 'approved' })
    const andreProposed = run(mayaApproved, requestAndre, receiveAndre)
    const andreApproved = run(andreProposed, { type: 'approved' })

    const undoneOnce = run(andreApproved, { type: 'undone' })
    expect(undoneOnce).toEqual(andreProposed)
    expect(run(undoneOnce, { type: 'undone' })).toEqual(proposedState)
  })

  test('does nothing with no history', () => {
    expect(run(initialState, { type: 'undone' })).toBe(initialState)
  })

  test('does nothing while loading', () => {
    const state = run(proposedState, { type: 'approved' }, requestAndre)
    expect(run(state, { type: 'undone' })).toBe(state)
  })
})
