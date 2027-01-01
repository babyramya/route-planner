// Converts minutes after midnight to a clock time, so 570 becomes "9:30 AM".
export function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const period = hours < 12 ? 'AM' : 'PM'
  const displayHour = hours % 12 === 0 ? 12 : hours % 12
  const displayMinutes = String(minutes % 60).padStart(2, '0')

  return `${displayHour}:${displayMinutes} ${period}`
}
