Component({ properties: { loading: Boolean, error: String, empty: Boolean, text: { type: String, value: '暂时没有内容' } }, methods: { retry() { this.triggerEvent('retry') } } })
