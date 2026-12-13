const api = require('../../services/index')
const { run, toast } = require('../../utils/ui')

Page({
  data: { rows: [], loading: false, moreLoading: false, error: '', page: 0, hasMore: false },
  onLoad() { return this.load() },
  open(e) {
    const id = e.currentTarget.dataset.id
    const index = this.data.rows.findIndex(order => order.id === id)
    if (index < 0) return
    const page = Math.floor(index / 10) + 1
    wx.navigateTo({ url: '/pages/order-detail/index?id=' + encodeURIComponent(id) + '&page=' + page })
  },
  load() {
    return run(this, async () => {
      const data = await api.orders(1)
      this.setData({ rows: data.items, page: 1, hasMore: data.hasMore })
    })
  },
  async more() {
    if (this.data.loading || this.data.moreLoading || !this.data.hasMore) return
    this.setData({ moreLoading: true })
    try {
      const page = this.data.page + 1
      const data = await api.orders(page)
      this.setData({ rows: this.data.rows.concat(data.items), page, hasMore: data.hasMore })
    } catch (err) {
      toast(err.message || '加载失败，请重试')
    } finally {
      this.setData({ moreLoading: false })
    }
  },
  browse() { wx.navigateTo({ url: '/pages/catalog/index?type=products' }) }
})
