import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { drivers, stops } from '../data/sampleData'
import type { Proposal } from '../state/routeReducer'
import { getDriverStops } from '../utils/getDriverStops'
import { SuggestionPanel } from './SuggestionPanel'

const [maya] = drivers
const mayaStops = getDriverStops(stops, maya.id)

function renderPanel(details: Pick<Proposal, 'source' | 'fallbackMessage'>) {
  return renderToStaticMarkup(
    <SuggestionPanel
      driver={maya}
      stops={mayaStops}
      proposal={{
        driverId: maya.id,
        reason: 'Test reason',
        newRoute: mayaStops,
        ...details,
      }}
      onApprove={() => {}}
      onReject={() => {}}
    />,
  )
}

test('says when a suggestion came from AI', () => {
  expect(renderPanel({ source: 'ai' })).toContain('Source: AI (Gemini)')
})

test('says when and why the local helper was used', () => {
  const html = renderPanel({
    source: 'local',
    fallbackMessage: 'The AI took too long.',
  })
  expect(html).toContain('Source: Local helper')
  expect(html).toContain('The AI took too long.')
})
