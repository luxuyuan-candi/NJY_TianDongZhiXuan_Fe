const { test } = require('node:test')
const assert = require('node:assert/strict')
const { bounds, change } = require('../utils/quantity')

test('kilogram buttons preserve fractional limits and clamp to stock and minimum', () => {
  assert.equal(change('0.25', '0.25', '1.70', 1), '1.25')
  assert.equal(change('1.25', '0.25', '1.70', 1), '1.7')
  assert.equal(change('1.70', '0.25', '1.70', -1), '0.7')
  assert.equal(change('0.70', '0.25', '1.70', -1), '0.25')
  assert.equal(change('10.10', '0.10', '100', 1), '11.1')
})
test('unavailable ranges disable both buttons; stale quantities can recover after a stock change', () => {
  assert.equal(bounds('5', '5', '4').minusDisabled, true)
  assert.equal(bounds('5', '5', '4').plusDisabled, true)
  assert.equal(bounds('5', '5', '0').available, false)
  assert.equal(bounds('5', '5', '10', true).plusDisabled, true)
  assert.equal(change('50', '5', '20', -1), '20')
  assert.equal(change('2', '5', '20', 1), '5')
})
test('stepper emits bounded changes, has disabled edges and ignores presses while saving', () => {
  let definition
  global.Component = value => { definition = value }
  require('../components/quantity-stepper/index')
  const events = []
  const component = { ...definition.methods, properties: { value: '5.5', min: '5.5', max: '7', disabled: false }, data: {},
    setData(value) { Object.assign(this.data, value) },
    triggerEvent(name, detail) { events.push({ name, detail }); this.properties.value = detail.value; this.sync() }
  }
  component.sync()
  assert.equal(component.data.minusDisabled, true)
  component.decrement()
  assert.equal(events.length, 0)
  component.increment()
  assert.equal(events.at(-1).detail.value, '6.5')
  component.increment()
  assert.equal(events.at(-1).detail.value, '7')
  assert.equal(component.data.plusDisabled, true)
  component.increment()
  assert.equal(events.length, 2)
  component.properties.disabled = true
  component.decrement()
  assert.equal(events.length, 2)
})
