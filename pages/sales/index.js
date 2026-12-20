const api = require('../../services/index')
const {run, go, toast, date: localTime} = require('../../utils/ui')
const purchase = require('../../services/purchase')

Page({
  data: {
    loading: false, loadingMore: false, error: '', rows: [], visible: [], tab: '全部',
    tabs: ['全部','待联系','洽谈中','已完成','已撤回'], management: false,
    keyword: '', supplyDate: '', today: '', total: 0, more: false
  },
  onLoad(q) {
    this.setData({management:q.manage==='1',today:localTime().slice(0,10)})
    if (this.data.management) wx.setNavigationBarTitle({title:'收购管理'})
  },
  onShow() { return this.load() },
  load() {
    if (!this.data.management) return run(this,async()=>{
      this.setData({rows:await api.list('sales')})
      this.filter()
    })
    const {keyword, supplyDate, tab} = this.data
    this.query = {q:keyword.trim(), supplyDate, status:tab==='全部' ? '' : tab}
    this.setData({loading:true,loadingMore:false,error:'',visible:[],more:false})
    return this.loadPage(1)
  },
  async purchasePage(query, page) {
    const {q, supplyDate, status} = query
    const size = 20
    if (!query.filtered) {
      const data = await api.purchases({q,supplyDate,status,page})
      if (query !== this.query || (!supplyDate && !status) || !data.items.length) return data
      // Older purchase services omit grades and silently ignore date and status.
      const matches = row => (!supplyDate || row.supplyDate === supplyDate) && (!status || row.status === status)
      if (data.items.every(row => Array.isArray(row.grades) && matches(row))) return data

      if (data.items.length >= data.total) {
        query.filtered = data.items.filter(matches)
      } else {
        // Legacy q also searches addresses. Check the actual date before counting a hit.
        const filtered = []
        let scanned = 0
        for (let n=1; ; n++) {
          const part = await api.purchases({q:q || supplyDate, supplyDate, status, page:n, pageSize:100})
          if (query !== this.query) return null
          filtered.push(...part.items.filter(matches))
          scanned += part.items.length
          if (!part.items.length || scanned >= part.total) break
        }
        query.filtered = filtered
      }
    }
    return {items:query.filtered.slice((page-1)*size,page*size), total:query.filtered.length}
  },
  async loadPage(page) {
    const query = this.query
    try {
      const data = await this.purchasePage(query,page)
      if (query !== this.query) return
      const rows = data.items.map(item=>{
        const grades = item.grades || []
        const match = query.q && grades.find(g=>g.batchNo.includes(query.q.toUpperCase()))
        return {...item, graded:grades.length>0, actual:purchase.calculate(grades).weight,
          match:match ? match.grade+' 级 · '+match.batchNo : ''}
      })
      const visible = page===1 ? rows : this.data.visible.concat(rows)
      this.setData({visible, total:data.total, more:!!rows.length && visible.length<data.total})
      this.page = page
    } catch(e) {
      if (query !== this.query) return
      if (page===1) this.setData({error:e.message})
      else toast(e.message)
    } finally {
      if (query===this.query) this.setData({loading:false,loadingMore:false})
    }
  },
  next() {
    if (!this.data.more || this.data.loadingMore) return
    this.setData({loadingMore:true})
    return this.loadPage(this.page+1)
  },
  input(e) { this.setData({keyword:e.detail.value}) },
  date(e) { this.setData({supplyDate:e.detail.value}); return this.load() },
  clearDate() { this.setData({supplyDate:''}); return this.load() },
  reset() { this.setData({keyword:'',supplyDate:'',tab:'全部'}); return this.load() },
  filter() { this.setData({visible:this.data.rows.filter(r=>this.data.tab==='全部'||r.status===this.data.tab)}) },
  choose(e) {
    this.setData({tab:e.currentTarget.dataset.name})
    if (this.data.management) return this.load()
    this.filter()
  },
  open(e) { go('/pages/sale-detail/index?id='+e.currentTarget.dataset.id+(this.data.management?'&manage=1':'')) },
  create() { go('/pages/editor/index?type=sales') }
})
