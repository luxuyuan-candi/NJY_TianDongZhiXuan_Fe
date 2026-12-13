const api = require('../../services/index')
const {run,go,toast} = require('../../utils/ui')
Page({
  data:{rows:[],page:0,hasMore:false,loading:false,busy:false,error:''},
  onShow(){ return this.load() },
  load(){ return run(this,async()=>{
    const data=await api.gradeHistory(1)
    this.setData({...data,page:1})
  }) },
  async more(){
    if(this.data.busy || !this.data.hasMore) return
    this.setData({busy:true})
    try {
      const page=this.data.page+1
      const {rows,hasMore}=await api.gradeHistory(page)
      this.setData({rows:this.data.rows.concat(rows),page,hasMore})
    } catch(e){toast(e.message)} finally {this.setData({busy:false})}
  },
  open(e){go('/pages/result/index?grade=1&id='+e.currentTarget.dataset.id)},
  create(){wx.switchTab({url:'/pages/grade/index'})}
})
