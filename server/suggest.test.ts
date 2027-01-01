import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { config, POST } from '../api/suggest.js'

const { createMock } = vi.hoisted(() => ({ createMock: vi.fn() }))

// Replaces the Gemini package, so no test makes a real API call.
vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    interactions = { create: createMock }
  },
}))

const currentOrder = ['stop-1', 'stop-2', 'stop-3', 'stop-4', 'stop-5', 'stop-6', 'stop-7', 'stop-8']
const betterOrder = ['stop-4', 'stop-1', 'stop-2', 'stop-3', 'stop-5', 'stop-6', 'stop-7', 'stop-8']
const goodAnswer = { stopIds: betterOrder, reason: 'AI reason' }

const mainModel = 'gemini-3.5-flash-lite'
const secondModel = 'gemini-3.8-flash'

function createError(status: number) {
  return Object.assign(new Error('Secret details'), { status })
}

function getAskedModels() {
  return createMock.mock.calls.map(([params]) => params.model)
}

// Each request is from a new visitor by default, so tests do not share a limit.
let visitorCount = 0

function send(
  body: string,
  visitor = `visitor-${++visitorCount}`,
): Promise<Response> {
  return POST(
    new Request('http://localhost/api/suggest', {
      method: 'POST',
      headers: { 'x-real-ip': visitor },
      body,
    }),
  )
}

function sendOrder(
  stopIds: unknown = currentOrder,
  driverId = 'driver-1',
  visitor?: string,
) {
  return send(JSON.stringify({ driverId, stopIds }), visitor)
}

beforeEach(() => {
  vi.stubEnv('GEMINI_API_KEY', 'fake-key')
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  createMock.mockReset()
})

describe('POST /api/suggest', () => {
  test('returns the stop order and reason from Gemini', async () => {
    createMock.mockResolvedValue({ output_text: JSON.stringify(goodAnswer) })
    const response = await sendOrder()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(goodAnswer)
    expect(getAskedModels()).toEqual([mainModel])
  })

  test('sends only ids, time windows and minutes, in the browser order', async () => {
    createMock.mockResolvedValue({ output_text: JSON.stringify(goodAnswer) })
    await sendOrder(betterOrder)

    const [params] = createMock.mock.calls[0]
    const input = JSON.parse(params.input)
    expect(params.generation_config).toEqual({ thinking_level: 'low' })
    expect(input.stops.map(({ id }: { id: string }) => id)).toEqual(betterOrder)
    expect(Object.keys(input)).toEqual(['startTime', 'stops'])
    expect(Object.keys(input.stops[0])).toEqual(['id', 'window', 'minutesTo'])
    // 10 minutes of service, then 1 minute of travel.
    expect(input.stops[1].minutesTo['stop-2']).toBe(11)
  })

  test('shows customer names instead of stop ids in the reason', async () => {
    createMock.mockResolvedValue({
      output_text: JSON.stringify({
        stopIds: betterOrder,
        reason: 'Visit stop-4 first.',
      }),
    })
    const response = await sendOrder()
    expect(await response.json()).toMatchObject({
      reason: 'Visit Ansley Flower Shop first.',
    })
  })

  test('asks the second model if the main one is busy', async () => {
    createMock
      .mockRejectedValueOnce(createError(503))
      .mockResolvedValueOnce({ output_text: JSON.stringify(goodAnswer) })
    const response = await sendOrder()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(goodAnswer)
    expect(getAskedModels()).toEqual([mainModel, secondModel])
    expect(createMock.mock.calls[1][0].generation_config).toEqual({
      thinking_level: 'low',
    })
  })

  test('asks the second model if the main one is too slow', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(AbortSignal.abort())
    createMock
      .mockRejectedValueOnce(new Error('Aborted'))
      .mockResolvedValueOnce({ output_text: JSON.stringify(goodAnswer) })

    expect((await sendOrder()).status).toBe(200)
    expect(getAskedModels()).toEqual([mainModel, secondModel])
  })

  test('waits less than 19 seconds in total, within the Vercel limit', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    createMock.mockRejectedValue(createError(503))
    await sendOrder()

    const totalMs = timeout.mock.calls.reduce((total, [ms]) => total + ms, 0)
    expect(timeout).toHaveBeenCalledTimes(2)
    expect(totalMs).toBeLessThan(19_000)
    expect(config.maxDuration * 1000).toBeGreaterThan(totalMs)
  })

  test('logs each model and its time, but not the key', async () => {
    createMock
      .mockRejectedValueOnce(createError(503))
      .mockResolvedValueOnce({ output_text: JSON.stringify(goodAnswer) })
    await sendOrder()

    expect(console.error).toHaveBeenCalledWith(
      expect.stringMatching(
        /^gemini-3\.5-flash-lite failed after \d+ ms\. Status: 503$/,
      ),
    )
    expect(console.log).toHaveBeenCalledWith(
      expect.stringMatching(/^gemini-3\.8-flash answered in \d+ ms\.$/),
    )
    const logs = JSON.stringify([
      vi.mocked(console.log).mock.calls,
      vi.mocked(console.error).mock.calls,
    ])
    expect(logs).not.toContain('fake-key')
    expect(logs).not.toContain('Secret details')
  })

  test.each([
    { name: 'invalid JSON', body: '{' },
    { name: 'null', body: 'null' },
    { name: 'no stop order', body: '{"driverId":"driver-1"}' },
  ])('rejects $name', async ({ body }) => {
    expect((await send(body)).status).toBe(400)
    expect(createMock).not.toHaveBeenCalled()
  })

  test.each([
    { name: 'an unknown driver', stopIds: currentOrder, driverId: 'driver-9' },
    { name: 'a missing stop', stopIds: currentOrder.slice(1) },
    { name: 'a repeated stop', stopIds: ['stop-2', ...currentOrder.slice(1)] },
    { name: "another driver's stop", stopIds: ['stop-9', ...currentOrder.slice(1)] },
    { name: 'a stop order that is not a list', stopIds: 'stop-1' },
  ])('rejects $name', async ({ stopIds, driverId }) => {
    expect((await sendOrder(stopIds, driverId)).status).toBe(400)
    expect(createMock).not.toHaveBeenCalled()
  })

  test('returns 429 at the free limit', async () => {
    createMock.mockRejectedValue(createError(429))
    const response = await sendOrder()

    expect(response.status).toBe(429)
    expect(await response.text()).not.toContain('Secret details')
    expect(getAskedModels()).toEqual([mainModel])
  })

  test('limits each visitor to 5 requests a minute', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    // Later than any other test, so a new minute starts here.
    vi.setSystemTime(Date.now() + 120_000)
    createMock.mockResolvedValue({ output_text: JSON.stringify(goodAnswer) })
    const sendFrom = async (visitor: string) =>
      (await sendOrder(currentOrder, 'driver-1', visitor)).status

    for (let i = 0; i < 5; i++) expect(await sendFrom('busy')).toBe(200)
    expect(await sendFrom('busy')).toBe(429)
    expect(createMock).toHaveBeenCalledTimes(5)
    expect(await sendFrom('other')).toBe(200)

    vi.setSystemTime(Date.now() + 60_000)
    expect(await sendFrom('busy')).toBe(200)
  })

  test('returns 504 if Gemini is too slow', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort())
    createMock.mockRejectedValue(new Error('Aborted'))
    expect((await sendOrder()).status).toBe(504)
  })

  test('stops waiting even if the Gemini package misses the signal', async () => {
    let controller = new AbortController()
    vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
      controller = new AbortController()
      return controller.signal
    })
    createMock.mockImplementation(() => {
      controller.abort()
      return new Promise(() => {})
    })
    expect((await sendOrder()).status).toBe(504)
  })

  test('returns 503 if both models are busy', async () => {
    createMock.mockRejectedValue(createError(503))
    expect((await sendOrder()).status).toBe(503)
    expect(getAskedModels()).toEqual([mainModel, secondModel])
  })

  test('returns 502 if Gemini fails', async () => {
    createMock.mockRejectedValue(new Error('Failed'))
    expect((await sendOrder()).status).toBe(502)
    expect(getAskedModels()).toEqual([mainModel])
  })

  test.each([undefined, 'not JSON', '{"stopIds":"stop-1"}'])(
    'returns 502 for the unreadable answer %s',
    async (output_text) => {
      createMock.mockResolvedValue({ output_text })
      expect((await sendOrder()).status).toBe(502)
    },
  )

  test('returns 500 without an API key', async () => {
    vi.stubEnv('GEMINI_API_KEY', '')
    expect((await sendOrder()).status).toBe(500)
    expect(createMock).not.toHaveBeenCalled()
  })
})
