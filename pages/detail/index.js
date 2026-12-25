const api=require('../../services/index');const {run,go,toast,contact,copy,confirm}=require('../../utils/ui');
Page({data:{loading:false,saving:false,error:'',item:null,type:'products',specIndex:0,spec:null,quantity:'',service:null,cartVisible:false,cartLoading:false,cartSaving:false,cartError:'',cartRows:[],cartTotal:'0.00',cartCount:0,serviceVisible:false,serviceLoading:false,serviceError:''},
 onLoad(q){this.setData({id:q.id,type:q.type||'products'})},onShow(){this.load()},
 load(){return run(this,async()=>{const item=await api.get(this.data.type,this.data.id);const spec=item.specs?item.specs[this.data.specIndex]||item.specs[0]:null;this.setData({item,spec,quantity:this.data.quantity||(spec?spec.min:''),service:this.data.type==='products'?await api.service():null});wx.setNavigationBarTitle({title:this.data.type==='products'?'商品详情':this.data.type==='lands'?'种植基地':this.data.type==='experts'?'专家资料':'天冬资讯'})})},
 specChange(e){const i=Number(e.currentTarget.dataset.index);this.setData({specIndex:i,spec:this.data.item.specs[i],quantity:this.data.item.specs[i].min})},quantity(e){this.setData({quantity:e.detail.value})},
 add(){return run(this,async()=>{await api.me();await api.addCart(this.data.id,this.data.spec.id,this.data.quantity);toast('已加入购物车')},'saving')},
 async cart(){this.setData({cartVisible:true,serviceVisible:false});await this.refreshCart()},
 checkout(){this.closeCart();wx.switchTab({url:'/pages/cart/index'})},
 closeCart(){this.setData({cartVisible:false})},stopCartTouch(){},
 async refreshCart(){
  this.setData({cartLoading:true,cartError:''})
  try{const rows=await api.cart();const checked=rows.filter(r=>r.valid&&r.checked);this.setData({cartRows:rows,cartCount:checked.length,cartTotal:(checked.reduce((sum,r)=>sum+Math.round(Number(r.amount)*100),0)/100).toFixed(2)})}
  catch(e){this.setData({cartError:e.message||'购物车加载失败，请重试'})}
  finally{this.setData({cartLoading:false})}
 },
 async changeCartItem(id,value){
  if(this.data.cartSaving||this.data.cartLoading)return
  this.setData({cartSaving:true,cartError:''})
  try{await api.changeCart(id,value);await this.refreshCart()}
  catch(e){this.setData({cartError:e.message||'购物车更新失败，请重试'})}
  finally{this.setData({cartSaving:false})}
 },
 async cartRemove(e){
  if(this.data.cartSaving||this.data.cartLoading)return
  const id=e.currentTarget.dataset.id
  if(!this.data.cartRows.some(r=>r.id===id))return
  this.setData({cartSaving:true,cartError:''})
  try{if(!await confirm('确定将该商品移出购物车？'))return;await api.removeCart(id);await this.refreshCart();toast('已移除商品')}
  catch(e){this.setData({cartError:e.message||'删除失败，请重试'})}
  finally{this.setData({cartSaving:false})}
 },
 cartQuantity(e){return this.changeCartItem(e.currentTarget.dataset.id,{quantity:e.detail.value})},
 cartToggle(e){const row=this.data.cartRows.find(r=>r.id===e.currentTarget.dataset.id);if(row&&row.valid)return this.changeCartItem(row.id,{checked:!row.checked})},async service(){this.setData({serviceVisible:true,cartVisible:false});await this.refreshService()},
 closeService(){this.setData({serviceVisible:false})},
 async refreshService(){this.setData({serviceLoading:true,serviceError:''});try{this.setData({service:this.data.type==='products'?await api.service():null})}catch(e){this.setData({serviceError:e.message||'客服信息加载失败，请重试'})}finally{this.setData({serviceLoading:false})}},
 serviceCall(){if(!this.data.serviceLoading&&this.data.service?.phone)contact(this.data.service.phone)},
 serviceCopy(){if(!this.data.serviceLoading&&this.data.service?.wechat)copy(this.data.service.wechat)},
 call(){contact(['experts','lands'].includes(this.data.type)?this.data.item.phone:this.data.service.phone)},copy(){copy(this.data.type==='experts'?this.data.item.wechat:this.data.service.wechat)},
 preview(e){wx.previewImage({current:e.currentTarget.dataset.src,urls:this.data.item.images.concat(this.data.item.bodyImages||[])})}
})