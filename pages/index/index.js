const syncTab = require('../../utils/tab')
const api = require('../../services/index')
const { run, go } = require('../../utils/ui')
Page({
 data: { prices:[],quoteMessage:'正在获取价格…',loading: false, error: '', products: [], articles: [], entries: [ {name:'卖天冬',icon:'sell',url:'/pages/sales/index'},{name:'买天冬',icon:'bag',url:'/pages/catalog/index?type=products'},{name:'种植基地',icon:'land',url:'/pages/catalog/index?type=lands'},{name:'病虫智诊',icon:'scan',url:'/pages/diagnosis/index'},{name:'专家咨询',icon:'expert',url:'/pages/catalog/index?type=experts'} ] },
 onShow() { syncTab(this); this.load(); this.refreshPrices() },
 onHide() { this.stopPrices() },
 onUnload() { this.stopPrices() },
 stopPrices() { clearTimeout(this.priceTimer); this.priceKey=null },
 async refreshPrices() {
   this.stopPrices()
   const key=this.priceKey={}
   try {
     const {prices}=await api.dailyPrices()
     if (key===this.priceKey) this.setData({prices,quoteMessage:prices.length?'':'今日价格暂未发布'})
   } catch(e) {
     if (key===this.priceKey) this.setData({prices:[],quoteMessage:'价格暂时无法获取'})
   } finally {
     if (key===this.priceKey) this.priceTimer=setTimeout(()=>this.refreshPrices(),60000)
   }
 },
 load() { return run(this, async () => { const [products, articles] = await Promise.all([api.list('products'),api.list('articles')]); this.setData({ products: products.map(p=>Object.assign(p,{priceLabel:Math.min(...p.specs.map(s=>Number(s.price))).toFixed(2)})), articles: articles.slice(0,2) }) }) },
 navigate(e) { go(e.currentTarget.dataset.url) },
 open(e) { go('/pages/detail/index?type='+e.detail.type+'&id='+e.detail.id) },
 search() { go('/pages/search/index') }
})
