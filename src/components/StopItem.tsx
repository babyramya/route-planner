import { useEffect, useRef } from 'react'
import { getMinutesLate } from '../lib/lateness'
import type { Stop } from '../types'
import { formatTime } from '../utils/formatTime'

type StopItemProps = {
  stop: Stop
  isSelected: boolean
  onStopClick: (stopId: string) => void
}

export function StopItem({ stop, isSelected, onStopClick }: StopItemProps) {
  const minutesLate = getMinutesLate(stop)
  const isLate = minutesLate > 0
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Brings the stop into view when it is selected on the map.
  useEffect(() => {
    if (isSelected) buttonRef.current?.scrollIntoView({ block: 'nearest' })
  }, [isSelected])

  return (
    <li className="stop-item">
      <button
        ref={buttonRef}
        type="button"
        className="stop-button"
        aria-pressed={isSelected}
        onClick={() => onStopClick(stop.id)}
      >
        <span className="stop-number">{stop.order}</span>
        <span className="stop-customer">{stop.customer}</span>
        <span className="stop-detail">{stop.address}</span>
        <span className="stop-detail">
          Window: {formatTime(stop.windowStart)} – {formatTime(stop.windowEnd)}
        </span>
        <span className={isLate ? 'stop-detail stop-late' : 'stop-detail'}>
          Estimated arrival: {formatTime(stop.estimatedArrival)}
        </span>
        {isLate && (
          <strong className="stop-detail stop-late">
            {minutesLate} min late
          </strong>
        )}
      </button>
    </li>
  )
}
