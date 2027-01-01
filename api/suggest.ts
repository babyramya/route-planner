import { askGemini, GeminiError } from '../server/askGemini.js'
import { isOverLimit } from '../server/rateLimit.js'
import { drivers, stops as sampleStops } from '../src/data/sampleData.js'
import { recalculateArrivals } from '../src/lib/schedule.js'
import type { Driver, Stop } from '../src/types.js'
import { getDriverStops } from '../src/utils/getDriverStops.js'

// The most seconds Vercel lets this function run. Must be longer
// than the time limits in askGemini.ts together.
export const config = { maxDuration: 30 }

type Route = { driver: Driver; stops: Stop[] }

// Builds the route from sample data, so only the order comes from the browser.
// Returns null unless the body has a known driver and each of their stops once.
function readRoute(body: unknown): Route | null {
  if (typeof body !== 'object' || body === null) return null
  if (!('driverId' in body) || !('stopIds' in body)) return null

  const { driverId, stopIds } = body
  if (!Array.isArray(stopIds)) return null

  const driver = drivers.find(({ id }) => id === driverId)
  if (!driver) return null

  const driverStops = getDriverStops(sampleStops, driver.id)
  const hasEachStopOnce =
    stopIds.length === driverStops.length &&
    driverStops.every((stop) => stopIds.includes(stop.id))
  if (!hasEachStopOnce) return null

  const orderedStops = driverStops.toSorted(
    (a, b) => stopIds.indexOf(a.id) - stopIds.indexOf(b.id),
  )
  return { driver, stops: recalculateArrivals(orderedStops, driver.startTime) }
}

function errorResponse(status: number, error: string): Response {
  return Response.json({ error }, { status })
}

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null)
  const route = readRoute(body)
  if (!route) return errorResponse(400, 'Unknown driver or stop order.')

  // Vercel sets this header, so a visitor cannot fake it.
  const visitor = request.headers.get('x-real-ip') ?? 'unknown'
  if (isOverLimit(visitor)) {
    return errorResponse(429, 'Too many requests. Try again in a minute.')
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    console.error('GEMINI_API_KEY is not set.')
    return errorResponse(500, 'The AI is not set up.')
  }

  try {
    return Response.json(await askGemini(apiKey, route.driver, route.stops))
  } catch (error) {
    const status = error instanceof GeminiError ? error.status : undefined
    if (status === 429) return errorResponse(429, 'The AI limit was reached.')
    if (status === 503) return errorResponse(503, 'The AI is busy.')
    if (status === 504) return errorResponse(504, 'The AI took too long.')
    return errorResponse(502, 'The AI request failed.')
  }
}
