function selected(rows) {
  return rows.filter(row => row.valid && row.checked)
}

function items(rows) {
  return selected(rows).map(({productId, specId, quantity, price}) =>
    ({productId, specId, quantity, price}))
}

function removeSubmitted(key, rows) {
  const submitted = new Map(selected(rows).map(row => [row.id, row]))
  const remaining = (wx.getStorageSync(key) || []).filter(row => {
    const old = submitted.get(row.id)
    return !old || !row.checked || old.quantity !== row.quantity
  })
  wx.setStorageSync(key, remaining)
}

module.exports = { selected, items, removeSubmitted }
