import { GoogleGenAI } from '@google/genai'
import { isAiAnswer } from '../src/lib/isAiAnswer.js'
import type { AiAnswer } from '../src/lib/isAiAnswer.js'
import { getTravelMinutes, SERVICE_MINUTES } from '../src/lib/schedule.js'
import type { Driver, Stop } from '../src/types.js'

type Model = {
  name: string
  timeoutMs: number
}

// 'minimal' is faster, but its orders were less reliable, and the second model
// does not allow it.
const THINKING_LEVEL = 'low'

// The browser waits longer than both timeouts together.
const MAIN_MODEL: Model = {
  name: 'gemini-3.5-flash-lite',
  timeoutMs: 8_000,
}
const SECOND_MODEL: Model = {
  name: 'gemini-3.8-flash',
  timeoutMs: 10_000,
}

const BUSY = 503
const TIMED_OUT = 504

// Has only an HTTP status, because the original error may hold request details.
export class GeminiError extends Error {
  status: number | undefined

  constructor(status: number | undefined) {
    super('The Gemini request failed.')
    this.status = status
  }
}

const INSTRUCTIONS = `Reorder one driver's delivery stops to get the fewest total late minutes.
Times are minutes after midnight. The driver reaches the first stop at startTime.
Next arrival = max(arrival, window start) + minutesTo[next stop].
Late minutes = max(0, arrival - window end).
Use every stop id once. Give the reason in one short sentence, without numbers except in stop ids.`

// Sends no names or addresses. Expects the driver's stops in route order.
function createInput(driver: Driver, stops: Stop[]): string {
  return JSON.stringify({
    startTime: driver.startTime,
    stops: stops.map((from) => ({
      id: from.id,
      window: [from.windowStart, from.windowEnd],
      // Includes the service time, so the prompt does not have to explain it.
      minutesTo: Object.fromEntries(
        stops
          .filter((to) => to.id !== from.id)
          .map((to) => [to.id, SERVICE_MINUTES + getTravelMinutes(from, to)]),
      ),
    })),
  })
}

// Gemini knows only the stop ids, but the dispatcher sees customer names.
function addCustomerNames(reason: string, stops: Stop[]): string {
  return reason.replace(
    /stop-\d+/gi,
    (stopId) =>
      stops.find((stop) => stop.id === stopId.toLowerCase())?.customer ??
      stopId,
  )
}

function createAnswerSchema(stops: Stop[]) {
  return {
    type: 'object',
    properties: {
      stopIds: {
        type: 'array',
        description: 'Every stop id exactly once, in the new order.',
        items: { type: 'string', enum: stops.map((stop) => stop.id) },
        minItems: stops.length,
        maxItems: stops.length,
      },
      reason: {
        type: 'string',
        description: 'One short sentence that explains the new order.',
      },
    },
    required: ['stopIds', 'reason'],
    additionalProperties: false,
  }
}

function rejectOnAbort(signal: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), {
      once: true,
    })
  })
}

function getErrorStatus(error: unknown): number | undefined {
  const hasStatus =
    error instanceof Error &&
    'status' in error &&
    typeof error.status === 'number'
  return hasStatus ? Number(error.status) : undefined
}

async function requestAnswer(
  apiKey: string,
  model: Model,
  driver: Driver,
  stops: Stop[],
  signal: AbortSignal,
): Promise<AiAnswer> {
  const ai = new GoogleGenAI({ apiKey })

  const interaction = await ai.interactions.create(
    {
      model: model.name,
      system_instruction: INSTRUCTIONS,
      input: createInput(driver, stops),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: createAnswerSchema(stops),
      },
      generation_config: { thinking_level: THINKING_LEVEL },
      store: false,
    },
    // A retry would use up more of the free limit.
    { signal, retries: { strategy: 'none' } },
  )

  const answer: unknown = JSON.parse(interaction.output_text ?? '')
  if (!isAiAnswer(answer)) throw new Error('Gemini gave an unreadable answer.')

  return {
    stopIds: answer.stopIds,
    reason: addCustomerNames(answer.reason, stops),
  }
}

// Adds a time limit and logging to one request.
async function askModel(
  apiKey: string,
  model: Model,
  driver: Driver,
  stops: Stop[],
): Promise<AiAnswer> {
  const startedAt = performance.now()
  const getDuration = () => Math.round(performance.now() - startedAt)
  const signal = AbortSignal.timeout(model.timeoutMs)

  try {
    // The Gemini package can miss the abort signal, so this also stops waiting.
    const answer = await Promise.race([
      rejectOnAbort(signal),
      requestAnswer(apiKey, model, driver, stops, signal),
    ])
    console.log(`${model.name} answered in ${getDuration()} ms.`)
    return answer
  } catch (error) {
    const status = signal.aborted ? TIMED_OUT : getErrorStatus(error)
    console.error(
      `${model.name} failed after ${getDuration()} ms. Status: ${status ?? 'none'}`,
    )
    throw new GeminiError(status)
  }
}

// Asks the second model only if the main one is busy or too slow.
// Throws a GeminiError if there is no answer.
export async function askGemini(
  apiKey: string,
  driver: Driver,
  stops: Stop[],
): Promise<AiAnswer> {
  try {
    return await askModel(apiKey, MAIN_MODEL, driver, stops)
  } catch (error) {
    const canTrySecond =
      error instanceof GeminiError &&
      (error.status === BUSY || error.status === TIMED_OUT)
    if (!canTrySecond) throw error

    return askModel(apiKey, SECOND_MODEL, driver, stops)
  }
}
