import type { Driver } from '../types'

type DriverFilterProps = {
  drivers: Driver[]
  selectedDriverId: string
  onChange: (driverId: string) => void
}

export function DriverFilter({
  drivers,
  selectedDriverId,
  onChange,
}: DriverFilterProps) {
  return (
    <div className="driver-filter">
      <label htmlFor="driver-filter">Driver</label>
      <select
        id="driver-filter"
        value={selectedDriverId}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="all">All drivers</option>
        {drivers.map((driver) => (
          <option key={driver.id} value={driver.id}>
            {driver.name}
          </option>
        ))}
      </select>
    </div>
  )
}
