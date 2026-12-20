// Compute in hundredths. Split the product so hundredths × cents never exceeds JS safe integers.
function cents(value) {
  const raw = String(value).trim() || '0'
  if (!/^[0-9]{1,6}(\.[0-9]{1,2})?$/.test(raw)) return null
  return Math.round(Number(raw) * 100)
}
function fixed(value) {
  return Math.floor(value / 100) + '.' + String(value % 100).padStart(2, '0')
}
function initial(rows = []) {
  return [1, 2, 3, 4].map(grade => {
    const row = rows.find(r => r.grade === grade)
    return {grade, weight: row ? row.weight : '', price: row ? row.price : '', batchNo: row?.batchNo || '', qrUrl: row?.qrUrl || ''}
  })
}
function calculate(rows) {
  let weight = 0, total = 0, error = ''
  const lines = rows.map(row => {
    const w = cents(row.weight), p = cents(row.price)
    if (w === null || p === null) error = error || row.grade + ' 级请填非负数，最多六位整数、两位小数'
    else if (w && !p) error = error || row.grade + ' 级有重量，请填写正数单价'
    const amount = Math.floor(w / 100) * p + Math.floor(((w % 100) * p + 50) / 100)
    weight += w
    total += amount
    return {...row, amount: w === null || p === null || (w && !p) ? '—' : fixed(amount)}
  })
  return {lines, total: error ? '—' : fixed(total), weight: error ? '—' : fixed(weight),
    error: error || (!weight ? '请至少填写一个等级的实际重量' : '')}
}
function payload(rows) {
  const {error} = calculate(rows)
  if (error) throw Error(error)
  return rows.map(({grade, weight, price}) => ({grade, weight: fixed(cents(weight)), price: fixed(cents(price))}))
}
module.exports = {initial, calculate, payload}
