import { describe, expect, test } from 'vitest'
import type { Driver, Stop } from '../types'
import { recalculateArrivals } from './schedule'
import { validateSuggestion } from './validateSuggestion'

const driver: Driver = {
  id: 'driver-1',
  name: 'Test Driver',
  color: '#000000',
  startTime: 9 * 60,
}

function createStop(id: string, windowEnd: number): Stop {
  return {
    id,
    driverId: driver.id,
    customer: `Customer ${id}`,
    address: '1 Test St',
    lat: 0,
    lng: 0,
    order: 0,
    windowStart: 8 * 60,
    windowEnd,
    estimatedArrival: 0,
  }
}

// All at one location, so they arrive at 9:00, 9:10 and 9:20.
// Only stop c is late, by 20 minutes.
const route = recalculateArrivals(
  [
    createStop('a', 12 * 60),
    createStop('b', 12 * 60),
    createStop('c', 9 * 60),
  ],
  driver.startTime,
)

function validate(stopIds: string[], stops = route, driverId = driver.id) {
  return validateSuggestion(
    { driverId, stopIds, reason: 'Test reason', source: 'ai' },
    driver,
    stops,
  )
}

describe('validateSuggestion', () => {
  test('accepts an order with fewer late minutes and returns the new route', () => {
    const [a, b, c] = route
    expect(validate(['c', 'a', 'b'])).toEqual({
      isValid: true,
      newRoute: recalculateArrivals([c, a, b], driver.startTime),
    })
  })

  test('accepts an order that is still late but less than before', () => {
    expect(validate(['a', 'c', 'b']).isValid).toBe(true)
  })

  test.each([
    { name: 'a missing stop', stopIds: ['c', 'a'], error: /missing/ },
    { name: 'no stops', stopIds: [], error: /missing/ },
    { name: 'an extra repeated stop', stopIds: ['c', 'a', 'b', 'a'], error: /repeats/ },
    { name: 'a repeated stop replacing another', stopIds: ['c', 'a', 'a'], error: /repeats/ },
    { name: 'an unknown stop', stopIds: ['c', 'a', 'b', 'x'], error: /not on this route/ },
    { name: 'the same late minutes', stopIds: ['b', 'a', 'c'], error: /reduces late minutes/ },
  ])('rejects $name', ({ stopIds, error }) => {
    expect(validate(stopIds)).toEqual({
      isValid: false,
      error: expect.stringMatching(error),
    })
  })

  test('rejects an order with more late minutes', () => {
    const betterRoute = recalculateArrivals(
      [route[0], route[2], route[1]],
      driver.startTime,
    )
    expect(validate(['a', 'b', 'c'], betterRoute)).toEqual({
      isValid: false,
      error: expect.stringMatching(/reduces late minutes/),
    })
  })

  test('rejects a suggestion for another driver', () => {
    expect(validate(['c', 'a', 'b'], route, 'driver-2')).toEqual({
      isValid: false,
      error: expect.stringMatching(/another driver/),
    })
  })

  test('does not change the input', () => {
    const before = structuredClone(route)
    validate(['c', 'a', 'b'])
    expect(route).toEqual(before)
  })
})
