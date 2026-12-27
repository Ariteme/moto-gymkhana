// Keep in sync with the results_lap_time_range constraint in the database
export const MIN_LAP_SECONDS = 10
export const MAX_LAP_SECONDS = 600

// "68.43", "68,43" or "1:08.43" → seconds; null if it is not a time within the limits
export function parseLapTime(input) {
  const m = String(input).trim().replace(',', '.').match(/^(?:(\d{1,2}):(?=[0-5]?\d(?:\.|$)))?(\d+(?:\.\d{1,3})?)$/)
  if (!m) return null
  const seconds = Number((Number(m[1] || 0) * 60 + Number(m[2])).toFixed(3))
  return seconds >= MIN_LAP_SECONDS && seconds <= MAX_LAP_SECONDS ? seconds : null
}
