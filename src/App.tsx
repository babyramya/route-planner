import { useMemo, useState } from 'react'
import './App.css'
import { DriverFilter } from './components/DriverFilter'
import { RouteMap } from './components/RouteMap'
import { RouteSummary } from './components/RouteSummary'
import { StopList } from './components/StopList'
import { drivers, stops } from './data/sampleData'

function App() {
  const [selectedDriverId, setSelectedDriverId] = useState('all')
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null)

  // Memoized so the map refits only when the filter changes, not on selection.
  const visibleDrivers = useMemo(
    () =>
      selectedDriverId === 'all'
        ? drivers
        : drivers.filter((driver) => driver.id === selectedDriverId),
    [selectedDriverId],
  )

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
          <StopList
            drivers={visibleDrivers}
            stops={stops}
            selectedStopId={selectedStopId}
            onStopClick={handleStopClick}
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
