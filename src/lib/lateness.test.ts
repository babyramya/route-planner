import { describe, expect, test } from 'vitest'
import type { Stop } from '../types'
import { getMinutesLate } from './lateness'

// Every test stop has a 9:00–10:00 AM window.
function createStop(estimatedArrival: number): Stop {
  return {
    id: 'test-stop',
    driverId: 'test-driver',
    customer: 'Test Customer',
    address: '1 Test St',
    lat: 0,
    lng: 0,
    order: 1,
    windowStart: 9 * 60,
    windowEnd: 10 * 60,
    estimatedArrival,
  }
}

describe('getMinutesLate', () => {
  test('returns 0 when the stop is early', () => {
    expect(getMinutesLate(createStop(8 * 60 + 30))).toBe(0)
  })

  test('returns 0 when arriving exactly at the window end', () => {
    expect(getMinutesLate(createStop(10 * 60))).toBe(0)
  })

  test('returns 1 when the stop is 1 minute late', () => {
    expect(getMinutesLate(createStop(10 * 60 + 1))).toBe(1)
  })

  test('returns all the minutes when the stop is very late', () => {
    expect(getMinutesLate(createStop(15 * 60))).toBe(300)
  })
})
