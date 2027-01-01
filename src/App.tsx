import { useReducer, useRef, useState } from 'react'
import './App.css'
import { DriverFilter } from './components/DriverFilter'
import { RouteChanges } from './components/RouteChanges'
import { RouteMap } from './components/RouteMap'
import { RouteSummary } from './components/RouteSummary'
import { StopList } from './components/StopList'
import { drivers, stops as sampleStops } from './data/sampleData'
import { getSuggestion } from './lib/suggestions'
import { createRouteState, routeReducer } from './state/routeReducer'
import type { Driver } from './types'
import { getDriverStops } from './utils/getDriverStops'

function App() {
  const [{ stops, proposal, request, history }, dispatch] = useReducer(
    routeReducer,
    sampleStops,
    createRouteState,
  )
  const [selectedDriverId, setSelectedDriverId] = useState('all')
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null)
  const routeChangesRef = useRef<HTMLDivElement>(null)

  const isLoading = request.status === 'loading'
  const lastEntry = history.at(-1)

  const visibleDrivers =
    selectedDriverId === 'all'
      ? drivers
      : drivers.filter((driver) => driver.id === selectedDriverId)

  const visibleStops =
    selectedDriverId === 'all'
      ? stops
      : stops.filter((stop) => stop.driverId === selectedDriverId)

  // Clicking the selected stop again clears the selection.
  function handleStopClick(stopId: string) {
    setSelectedStopId(stopId === selectedStopId ? null : stopId)
  }

  function handleDriverChange(driverId: string) {
    setSelectedDriverId(driverId)

    const selectedStop = stops.find((stop) => stop.id === selectedStopId)
    const isHidden = driverId !== 'all' && selectedStop?.driverId !== driverId
    if (isHidden) setSelectedStopId(null)
  }

  async function handleSuggest(driver: Driver) {
    if (isLoading) return

    dispatch({ type: 'suggestionRequested', driverId: driver.id })
    try {
      const driverStops = getDriverStops(stops, driver.id)
      const suggestion = await getSuggestion(driver, driverStops)
      dispatch({ type: 'suggestionReceived', driver, suggestion })
    } catch {
      dispatch({
        type: 'suggestionFailed',
        driverId: driver.id,
        message: 'Could not get a suggestion. Please try again.',
      })
    }
  }

  // The clicked button may disappear, so these move focus to the changes bar.
  function handleDecision(type: 'approved' | 'rejected') {
    dispatch({ type })
    routeChangesRef.current?.focus()
  }

  function handleUndo() {
    if (!lastEntry) return

    dispatch({ type: 'undone' })
    routeChangesRef.current?.focus()

    // Show the driver whose route was restored.
    const { driverId } = lastEntry.proposal
    if (selectedDriverId !== 'all') handleDriverChange(driverId)
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Route Planner</h1>
        <RouteSummary stops={visibleStops} />
      </header>
      <main className="app-main">
        <div className="stops-panel">
          <DriverFilter
            drivers={drivers}
            selectedDriverId={selectedDriverId}
            onChange={handleDriverChange}
          />
          <RouteChanges
            ref={routeChangesRef}
            drivers={drivers}
            lastEntry={lastEntry}
            isLoading={isLoading}
            onUndo={handleUndo}
          />
          <StopList
            drivers={visibleDrivers}
            stops={stops}
            selectedStopId={selectedStopId}
            proposal={proposal}
            request={request}
            onStopClick={handleStopClick}
            onSuggest={handleSuggest}
            onApprove={() => handleDecision('approved')}
            onReject={() => handleDecision('rejected')}
          />
        </div>
        <RouteMap
          drivers={visibleDrivers}
          stops={stops}
          selectedStopId={selectedStopId}
          onStopClick={handleStopClick}
        />
      </main>
    </div>
  )
}

export default App
