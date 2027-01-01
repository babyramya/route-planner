import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { drivers, stops } from '../data/sampleData'
import { getDriverStops } from '../utils/getDriverStops'
import { SuggestFix } from './SuggestFix'

const [maya] = drivers

test('says that it is asking AI while waiting', () => {
  const html = renderToStaticMarkup(
    <SuggestFix
      driver={maya}
      stops={getDriverStops(stops, maya.id)}
      proposal={null}
      request={{ status: 'loading', driverId: maya.id }}
      onSuggest={() => {}}
      onApprove={() => {}}
      onReject={() => {}}
    />,
  )
  expect(html).toContain('<p role="status">Asking AI...</p>')
})
