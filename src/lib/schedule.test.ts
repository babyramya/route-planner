import { describe, expect, test } from 'vitest'
import { drivers, stops } from '../data/sampleData'
import type { Stop } from '../types'
import { getDriverStops } from '../utils/getDriverStops'
import { getMinutesLate } from './lateness'
import { getTravelMinutes, recalculateArrivals } from './schedule'

// Test stops share one location and an 8:00–10:00 AM window unless overridden.
function createStop(overrides: Partial<Stop> = {}): Stop {
  return {
    id: 'test-stop',
    driverId: 'test-driver',
    customer: 'Test Customer',
    address: '1 Test St',
    lat: 0,
    lng: 0,
    order: 1,
    windowStart: 8 * 60,
    windowEnd: 10 * 60,
    estimatedArrival: 0,
    ...overrides,
  }
}

function getArrivals(stops: Stop[]): number[] {
  return stops.map((stop) => stop.estimatedArrival)
}

function getTotalMinutesLate(stops: Stop[]): number {
  return stops.reduce((total, stop) => total + getMinutesLate(stop), 0)
}

describe('getTravelMinutes', () => {
  test('returns 0 for the same location', () => {
    expect(getTravelMinutes(createStop(), createStop())).toBe(0)
  })

  // 1 degree of latitude is 69.09 miles: 69.09 * 1.3 / 25 * 60 = 215.6.
  test('uses road distance at 25 mph, rounded to whole minutes', () => {
    expect(getTravelMinutes(createStop(), createStop({ lat: 1 }))).toBe(216)
  })
})

describe('recalculateArrivals', () => {
  test('returns an empty list for no stops', () => {
    expect(recalculateArrivals([], 9 * 60)).toEqual([])
  })

  test('reaches the first stop at the start time', () => {
    const result = recalculateArrivals([createStop()], 9 * 60)
    expect(getArrivals(result)).toEqual([9 * 60])
  })

  test('adds service and travel time between stops', () => {
    const route = [createStop(), createStop({ lat: 1 })]
    const result = recalculateArrivals(route, 9 * 60)
    expect(getArrivals(result)).toEqual([9 * 60, 9 * 60 + 10 + 216])
  })

  test('numbers the stops in the order given', () => {
    const route = [
      createStop({ id: 'b', order: 2 }),
      createStop({ id: 'a', order: 1 }),
    ]
    const result = recalculateArrivals(route, 9 * 60)
    expect(result.map(({ id, order }) => [id, order])).toEqual([
      ['b', 1],
      ['a', 2],
    ])
  })

  test('waits for the window to start before serving an early stop', () => {
    const route = [createStop({ windowStart: 9 * 60 }), createStop()]
    const result = recalculateArrivals(route, 8 * 60 + 45)
    expect(getArrivals(result)).toEqual([8 * 60 + 45, 9 * 60 + 10])
  })

  test('does not wait when arriving exactly at the window start', () => {
    const route = [createStop({ windowStart: 9 * 60 }), createStop()]
    const result = recalculateArrivals(route, 9 * 60)
    expect(getArrivals(result)).toEqual([9 * 60, 9 * 60 + 10])
  })

  test('does not change the input', () => {
    const route = [createStop({ order: 2 }), createStop({ order: 1, lat: 1 })]
    const before = structuredClone(route)
    const result = recalculateArrivals(route, 9 * 60)

    expect(route).toEqual(before)
    expect(result).not.toBe(route)
    result.forEach((stop, index) => expect(stop).not.toBe(route[index]))
  })
})

describe('sample data', () => {
  test.each(drivers)('arrivals match the schedule for $name', (driver) => {
    const route = getDriverStops(stops, driver.id)
    expect(recalculateArrivals(route, driver.startTime)).toEqual(route)
  })

  test('has exactly 4 late stops, 80 minutes in total', () => {
    const lateStops = stops
      .filter((stop) => getMinutesLate(stop) > 0)
      .map((stop) => [stop.id, getMinutesLate(stop)])

    expect(lateStops).toEqual([
      ['stop-4', 20],
      ['stop-7', 10],
      ['stop-13', 35],
      ['stop-22', 15],
    ])
    expect(getTotalMinutesLate(stops)).toBe(80)
  })

  test.each([
    { driverId: 'driver-1', stopId: 'stop-4', position: 1, before: 30, after: 14 },
    { driverId: 'driver-2', stopId: 'stop-13', position: 2, before: 35, after: 0 },
    { driverId: 'driver-3', stopId: 'stop-22', position: 2, before: 15, after: 0 },
  ])(
    'moving $stopId to position $position cuts late minutes from $before to $after',
    ({ driverId, stopId, position, before, after }) => {
      const driver = drivers.find(({ id }) => id === driverId)
      const movedStop = stops.find(({ id }) => id === stopId)
      if (!driver || !movedStop) throw new Error('Missing sample data')

      const route = getDriverStops(stops, driverId)
      const newRoute = route.filter((stop) => stop !== movedStop)
      newRoute.splice(position - 1, 0, movedStop)

      expect(getTotalMinutesLate(route)).toBe(before)
      expect(
        getTotalMinutesLate(recalculateArrivals(newRoute, driver.startTime)),
      ).toBe(after)
    },
  )
})
