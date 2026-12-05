const api=require('../../services/index');const {run,go,toast,contact,copy}=require('../../utils/ui');
Page({data:{loading:false,saving:false,error:'',item:null,type:'products',specIndex:0,spec:null,quantity:'',service:null},
 onLoad(q){this.setData({id:q.id,type:q.type||'products'})},onShow(){this.load()},
 load(){return run(this,async()=>{const item=await api.get(this.data.type,this.data.id);const spec=item.specs?item.specs[this.data.specIndex]||item.specs[0]:null;this.setData({item,spec,quantity:this.data.quantity||(spec?spec.min:''),service:await api.service()});wx.setNavigationBarTitle({title:this.data.type==='products'?'商品详情':this.data.type==='lands'?'土地详情':this.data.type==='experts'?'专家资料':'天冬资讯'})})},
 specChange(e){const i=Number(e.currentTarget.dataset.index);this.setData({specIndex:i,spec:this.data.item.specs[i],quantity:this.data.item.specs[i].min})},quantity(e){this.setData({quantity:e.detail.value})},
 add(){return run(this,async()=>{await api.me();await api.addCart(this.data.id,this.data.spec.id,this.data.quantity);toast('已加入意向购物车')},'saving')},
 cart(){wx.switchTab({url:'/pages/cart/index'})},service(){wx.switchTab({url:'/pages/service/index'})},
 call(){contact(this.data.type==='experts'?this.data.item.phone:this.data.service.phone)},copy(){copy(this.data.type==='experts'?this.data.item.wechat:this.data.service.wechat)},
 preview(e){wx.previewImage({current:e.currentTarget.dataset.src,urls:this.data.item.images.concat(this.data.item.bodyImages||[])})}
})