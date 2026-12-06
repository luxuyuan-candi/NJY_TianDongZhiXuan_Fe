// Quantities are stored as hundredths of a kilogram to avoid floating point drift.
const units = value => Math.round(Number(value) * 100)
const format = value => (value / 100).toFixed(2).replace(/\.?0+$/, '')
function bounds(value, min, max, disabled = false) {
  const lower = units(min), upper = units(max), parsed = units(value)
  const available = Number.isSafeInteger(lower) && Number.isSafeInteger(upper) && lower > 0 && upper >= lower
  const current = Number.isSafeInteger(parsed) && parsed > 0 ? parsed : lower
  return { current, lower, upper, available,
    minusDisabled: disabled || !available || current <= lower,
    plusDisabled: disabled || !available || current >= upper,
    displayValue: Number.isSafeInteger(current) && current > 0 ? format(current) : '0' }
}
function change(value, min, max, direction) {
  const state = bounds(value, min, max)
  if (!state.available || ![-1, 1].includes(direction)) return String(value)
  const next = Math.max(state.lower, Math.min(state.upper, state.current + direction * 100))
  return format(next)
}
module.exports = { bounds, change }
