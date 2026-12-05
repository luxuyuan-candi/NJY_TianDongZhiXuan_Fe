Component({ properties: { item: Object, type: String, compact: Boolean }, methods: { open() { this.triggerEvent('open', { id: this.data.item.id, type: this.data.type }) } } })
