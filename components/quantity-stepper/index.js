const { bounds, change } = require('../../utils/quantity')
Component({
  properties: { value: { type: String, value: '0' }, min: { type: null, value: 1 }, max: { type: null, value: 0 }, disabled: Boolean },
  data: { minusDisabled: true, plusDisabled: true, displayValue: '0' },
  observers: { 'value,min,max,disabled': function () { this.sync() } },
  lifetimes: { attached() { this.sync() } },
  methods: {
    sync() { this.setData(bounds(this.properties.value, this.properties.min, this.properties.max, this.properties.disabled)) },
    decrement() { this.adjust(-1) },
    increment() { this.adjust(1) },
    adjust(direction) {
      const { value, min, max, disabled } = this.properties
      const state = bounds(value, min, max, disabled)
      if (direction < 0 ? state.minusDisabled : state.plusDisabled) return
      const next = change(value, min, max, direction)
      if (Number(next) !== Number(value)) this.triggerEvent('change', { value: next })
    }
  }
})
