import { useState } from 'react'
import './App.css'
import { DriverFilter } from './components/DriverFilter'
import { RouteMap } from './components/RouteMap'
import { StopList } from './components/StopList'
import { drivers, stops } from './data/sampleData'

function App() {
  const [selectedDriverId, setSelectedDriverId] = useState('all')

  const visibleDrivers =
    selectedDriverId === 'all'
      ? drivers
      : drivers.filter((driver) => driver.id === selectedDriverId)

  return (
    <div className="app">
      <header className="app-header">
        <h1>Route Planner</h1>
      </header>
      <main className="app-main">
        <div className="stops-panel">
          <DriverFilter
            drivers={drivers}
            selectedDriverId={selectedDriverId}
            onChange={setSelectedDriverId}
          />
          <StopList drivers={visibleDrivers} stops={stops} />
        </div>
        <RouteMap drivers={visibleDrivers} stops={stops} />
      </main>
    </div>
  )
}

export default App
