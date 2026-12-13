const syncTab = require('../../utils/tab')
const api=require('../../services/index');const {run,confirm,toast}=require('../../utils/ui');
Page({data:{loading:false,saving:false,submitting:false,error:'',rows:[],total:'0.00',count:0,all:false},onShow(){syncTab(this);this.load()},load(){return run(this,()=>this.refresh())},
 submit(){
   if(!this.data.count || this.data.loading || this.data.saving)return
   return run(this,async()=>{
     const {rows,count,total}=this.data
     if(!await confirm('提交已选的 '+count+' 项商品，合计 ¥'+total+'？订单线下处理，无需在线支付。'))return
     this.setData({submitting:true})
     try {
       await api.submitOrder(rows)
       const keep=rows.filter(r=>!r.valid || !r.checked)
       this.setData({rows:keep,total:'0.00',count:0,all:false})
       wx.navigateTo({url:'/pages/orders/index',success:()=>toast('订单已提交'),fail:()=>toast('已提交，可在我的订单中查看')})
     } finally {
       this.setData({submitting:false})
     }
   },'saving')
 },
 async refresh(){const rows=await api.cart();const valid=rows.filter(r=>r.valid);const checked=rows.filter(r=>r.checked&&r.valid);this.setData({rows,total:(checked.reduce((s,r)=>s+Math.round(Number(r.amount)*100),0)/100).toFixed(2),count:checked.length,all:valid.length>0&&valid.every(r=>r.checked)})},
 toggle(e){const r=this.data.rows.find(x=>x.id===e.currentTarget.dataset.id);if(!r.valid)return;return run(this,async()=>{await api.changeCart(r.id,{checked:!r.checked});await this.refresh()},'saving')},
 all(){return run(this,async()=>{const checked=!this.data.all;await Promise.all(this.data.rows.filter(r=>r.valid).map(r=>api.changeCart(r.id,{checked})));await this.refresh()},'saving')},
 quantity(e){const id=e.currentTarget.dataset.id;return run(this,async()=>{try{await api.changeCart(id,{quantity:e.detail.value.trim()})}finally{await this.refresh()}},'saving')},
 async remove(e){if(!await confirm('确定将该商品移出购物车？'))return;return run(this,async()=>{await api.removeCart(e.currentTarget.dataset.id);await this.refresh();toast('已移除商品')},'saving')},browse(){wx.navigateTo({url:'/pages/catalog/index?type=products'})},open(e){wx.navigateTo({url:'/pages/detail/index?type=products&id='+e.currentTarget.dataset.id})}
})