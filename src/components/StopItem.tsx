import type { Stop } from '../types'
import { formatTime } from '../utils/formatTime'

type StopItemProps = {
  stop: Stop
}

export function StopItem({ stop }: StopItemProps) {
  return (
    <li className="stop-item">
      <span className="stop-number">{stop.order}</span>
      <div>
        <h3>{stop.customer}</h3>
        <p>{stop.address}</p>
        <p>
          Window: {formatTime(stop.windowStart)} – {formatTime(stop.windowEnd)}
        </p>
        <p>Estimated arrival: {formatTime(stop.estimatedArrival)}</p>
      </div>
    </li>
  )
}
