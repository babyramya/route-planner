import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { drivers, stops } from '../data/sampleData'
import { getDriverStops } from '../utils/getDriverStops'
import { findBestMove } from './localHelper'
import { getSuggestion } from './suggestions'

const [maya] = drivers
const mayaStops = getDriverStops(stops, maya.id)
const currentOrder = mayaStops.map((stop) => stop.id)
const betterOrder = ['stop-4', 'stop-1', 'stop-2', 'stop-3', 'stop-5', 'stop-6', 'stop-7', 'stop-8']

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  fetchMock.mockReset()
})

async function expectFallback(message: RegExp) {
  expect(await getSuggestion(maya, mayaStops)).toEqual({
    ...findBestMove(maya, mayaStops),
    source: 'local',
    fallbackMessage: expect.stringMatching(message),
  })
}

describe('getSuggestion', () => {
  test('returns a valid AI suggestion', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ stopIds: betterOrder, reason: 'AI reason' }),
    )

    expect(await getSuggestion(maya, mayaStops)).toEqual({
      driverId: maya.id,
      stopIds: betterOrder,
      reason: 'AI reason',
      source: 'ai',
    })
  })

  test('sends only the driver id and the stop order', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ stopIds: betterOrder, reason: 'AI reason' }),
    )
    await getSuggestion(maya, mayaStops)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/suggest')
    expect(JSON.parse(String(options?.body))).toEqual({
      driverId: maya.id,
      stopIds: currentOrder,
    })
  })

  test.each([
    { status: 429, message: /free AI limit/ },
    { status: 503, message: /is busy/ },
    { status: 504, message: /took too long/ },
    { status: 502, message: /not available/ },
    { status: 404, message: /not available/ },
  ])('uses the local helper after status $status', async ({ status, message }) => {
    fetchMock.mockResolvedValue(Response.json({ error: 'Failed' }, { status }))
    await expectFallback(message)
  })

  test.each([
    { name: 'a missing stop', answer: { stopIds: ['stop-4'], reason: 'AI' } },
    { name: 'no improvement', answer: { stopIds: currentOrder, reason: 'AI' } },
    { name: 'no reason', answer: { stopIds: betterOrder } },
  ])('uses the local helper if the answer has $name', async ({ answer }) => {
    fetchMock.mockResolvedValue(Response.json(answer))
    await expectFallback(/not valid or did not reduce/)
  })

  test('waits less than 20 seconds', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await getSuggestion(maya, mayaStops)
    expect(timeout).toHaveBeenCalledWith(19_000)
  })

  test('uses the local helper if the network fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await expectFallback(/not available/)
  })

  test('uses the local helper if the browser stops waiting', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort())
    fetchMock.mockRejectedValue(new DOMException('Timed out', 'TimeoutError'))
    await expectFallback(/took too long/)
  })
})
