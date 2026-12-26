// Weight in hundredths of a jin, price in half-cents. Split before multiplication.
function cents(value, price=false) {
  const raw = String(value).trim() || '0'
  const valid = price ? /^\d{1,6}(\.\d{1,2}5?)?$/ : /^\d{1,7}(\.\d{1,2})?$/
  if (!valid.test(raw)) return null
  const units = Math.round(Number(raw) * (price ? 200 : 100))
  return units > (price ? 99999999 : 199999998) ? null : units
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
    const w = cents(row.weight), p = cents(row.price,true)
    if (w === null || p === null) error = error || row.grade + ' 级重量上限 1999999.98 斤，单价上限 499999.995 元/斤，请检查数字及精度'
    else if (w%2) error = error || row.grade + ' 级重量请按 0.02 斤的倍数填写'
    else if (w && !p) error = error || row.grade + ' 级有重量，请填写正数单价'
    const amount = Math.floor(w / 200) * p + Math.floor(((w % 200) * p + 100) / 200)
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
  return rows.map(({grade, weight, price}) => ({grade, weight: fixed(cents(weight)), price: (cents(price,true)/200).toFixed(cents(price,true)%2 ? 3 : 2)}))
}
module.exports = {initial, calculate, payload}
