const syncTab = require('../../utils/tab')
const api = require('../../services/index')
const config = require('../../config')
const {run,go} = require('../../utils/ui')

const records = [
  {key:'orders', name:'订单', url:'/pages/orders/index'},
  {key:'sales', name:'出售', url:'/pages/sales/index'},
  {key:'diagnoses', name:'诊断', url:'/pages/history/index'},
  {key:'grades', name:'辨别', url:'/pages/grade-history/index'}
]

Page({
  data: {
    loading:false, error:'', user:null, mock:config.mock,
    records, counts:{}, counting:false, incomplete:false,
    actions:[
      {name:'买天冬',icon:'bag',url:'/pages/catalog/index?type=products'},
      {name:'发布出售',icon:'sell',url:'/pages/editor/index?type=sales'},
      {name:'病虫智诊',icon:'scan',url:'/pages/diagnosis/index'},
      {name:'智能辨别',icon:'grade',url:'/pages/grade/index'}
    ],
    tools:[{name:'商品管理',icon:'bag',type:'products'},{name:'商品分类',icon:'grid',type:'categories'},{name:'收购管理',icon:'sell',url:'/pages/sales/index?manage=1'},{name:'每日价格',icon:'sell',url:'/pages/prices/index?manage=1'},{name:'基地管理',icon:'land',type:'lands'},{name:'资讯管理',icon:'news',type:'articles'},{name:'专家管理',icon:'expert',type:'experts'},{name:'客服配置',icon:'service',url:'/pages/editor/index?type=service'}]
  },
  onShow(){syncTab(this);return this.load()},
  async load(){
    const user = await run(this,()=>api.me())
    if (!user) return
    if (user.id !== this.data.user?.id) this.setData({counts:{}})
    this.setData({user})
    return this.refreshCounts()
  },
  async refreshCounts(){
    const ticket = this.ticket = (this.ticket || 0)+1
    this.setData({counting:true,incomplete:false})
    const counts = {}
    await Promise.all(records.map(async ({key})=>{
      try { counts[key] = await api.recordCount(key) }
      catch { counts[key] = '—' }
    }))
    if (ticket!==this.ticket) return
    this.setData({counts, counting:false, incomplete:records.some(r=>counts[r.key]==='—')})
  },
  navigate(e){
    const url=e.currentTarget.dataset.url
    if(url==='/pages/grade/index') return wx.switchTab({url})
    go(url)
  },
  tool(e){
    const tool=this.data.tools[e.currentTarget.dataset.index]
    go(tool.url || '/pages/admin/index?type='+tool.type)
  }
})
