const api = require('../../services/index')
const {date,toast,confirm} = require('../../utils/ui')

Page({
  data:{management:false,day:'',values:[],version:0,loading:false,saving:false,
    dirty:false,error:'',formError:'',conflict:false},
  onLoad(q) {
    const management=q.manage==='1'
    this.setData({management})
    wx.setNavigationBarTitle({title:management?'每日价格管理':'今日天冬参考价'})
  },
  onShow() {
    this.active=true
    if (!this.data.management || !this.data.day) return this.load()
  },
  onHide(){this.active=false;clearTimeout(this.timer)},
  onUnload(){this.active=false;clearTimeout(this.timer)},
  retry(){return this.load(this.data.day)},
  async load(day) {
    const {management,saving}=this.data
    if (saving) return
    const key=this.key=(this.key||0)+1
    clearTimeout(this.timer)
    this.setData({day:day||date().slice(0,10),loading:true,error:'',values:[],dirty:false,
      formError:'',conflict:false,version:0})
    try {
      if (management && !['管理员','超级管理员'].includes((await api.me()).role)) throw Error('此页面需要管理员权限')
      const result=await api.dailyPrices(management?(day||date().slice(0,10)):undefined)
      if (key!==this.key) return
      this.setData({day:result.date,values:result.prices.length?result.prices:['','','',''],version:result.version})
    } catch(e) {
      if (key===this.key) this.setData({error:e.message || '价格加载失败'})
    } finally {
      if (key===this.key) {
        this.setData({loading:false})
        if (!management && this.active!==false) this.timer=setTimeout(()=>this.load(),60000)
      }
    }
  },
  async selectDay(e) {
    if (this.data.saving || this.data.loading || !this.data.management || this.data.day===e.detail.value) return
    if (this.data.dirty && !await confirm('切换日期会放弃未保存的价格，继续吗？')) return
    return this.load(e.detail.value)
  },
  input(e) {
    if (!this.data.management || this.data.saving) return
    this.setData({['values['+e.currentTarget.dataset.index+']']:e.detail.value,dirty:true,formError:''})
  },
  async save() {
    const {management,loading,saving,day,values,version,conflict,error}=this.data
    if (!management || saving || loading || conflict || error) return
    const bad=values.findIndex(v=>!/^(0|[1-9][0-9]{0,5})(\.[0-9]{1,2}5?)?$/.test(v) || Number(v)<=0 || Number(v)>499999.995)
    if (bad!==-1) return this.setData({formError:(bad+1)+' 级请填正数，上限 499999.995 元/斤，最多两位小数或第三位为 5'})
    this.setData({saving:true,formError:''})
    try {
      if (!await confirm('保存 '+day+' 的四级参考价？该日期的价格会在当天公开展示。')) return
      const result=await api.savePrices(day,version,values)
      this.setData({version:result.version,values:result.prices,dirty:false})
      toast('价格已保存')
    } catch(e) {
      this.setData({formError:e.message||'保存失败，请重试',conflict:['VERSION_CONFLICT','CONFLICT'].includes(e.code)})
    } finally { this.setData({saving:false}) }
  }
})
