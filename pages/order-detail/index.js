const api = require('../../services/index')
const { run } = require('../../utils/ui')

Page({
  data: { order: null, error: '', loading: false },
  onLoad(query) {
    this.orderId = query.id
    this.pageNumber = Number(query.page) || 1
    const pages = getCurrentPages()
    const previous = pages[pages.length - 2]
    if (previous && previous.route === 'pages/orders/index') {
      const order = previous.data.rows.find(row => row.id === this.orderId)
      if (order) return this.setData({ order })
    }
    return this.load()
  },
  load() {
    return run(this, async () => {
      if (!this.orderId) throw Error('缺少订单号，请从我的订单重新进入')
      const rows = await api.orders(this.pageNumber)
      const order = rows.items.find(row => row.id === this.orderId)
      if (!order) throw Error('未找到该订单，请返回我的订单重新选择')
      this.setData({ order })
    })
  },
  copyNumber() {
    wx.setClipboardData({ data: this.data.order.id })
  }
})
