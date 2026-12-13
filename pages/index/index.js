const syncTab = require('../../utils/tab')
const api = require('../../services/index')
const { run, go } = require('../../utils/ui')
Page({
 data: { loading: false, error: '', products: [], articles: [], entries: [ {name:'卖天冬',icon:'sell',url:'/pages/sales/index'},{name:'买天冬',icon:'bag',url:'/pages/catalog/index?type=products'},{name:'找天冬地',icon:'land',url:'/pages/catalog/index?type=lands'},{name:'病虫智诊',icon:'scan',url:'/pages/diagnosis/index'},{name:'专家咨询',icon:'expert',url:'/pages/catalog/index?type=experts'} ] },
 onShow() { syncTab(this); this.load() },
 load() { return run(this, async () => { const [products, articles] = await Promise.all([api.list('products'),api.list('articles')]); this.setData({ products: products.map(p=>Object.assign(p,{priceLabel:Math.min(...p.specs.map(s=>Number(s.price))).toFixed(2)})), articles: articles.slice(0,2) }) }) },
 navigate(e) { go(e.currentTarget.dataset.url) },
 open(e) { go('/pages/detail/index?type='+e.detail.type+'&id='+e.detail.id) },
 search() { go('/pages/search/index') }
})
