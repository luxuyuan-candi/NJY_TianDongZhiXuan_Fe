const orders = require('./orders')
const config = require('../config')
const key = config.storagePrefix + 'live:openid'
const files = new Map()
let loginFlight = null
const pendingKeys = new Map()
const paths = {products:'products',categories:'categories',sales:'purchases',lands:'lands',articles:'articles',experts:'experts',diagnoses:'diagnoses',users:'admin/users'}
const statusLabels = {QUEUED:'排队中',RUNNING:'识别中',SUCCEEDED:'已完成',FAILED:'失败'}
function unique(){return Date.now().toString(36)+Math.random().toString(36).slice(2)}
function businessKey(scope,body){const k=scope+':'+JSON.stringify(body);if(!pendingKeys.has(k))pendingKeys.set(k,unique());return {cache:k,value:pendingKeys.get(k)}}
function raw(method,path,data,headers={}){
 return new Promise((resolve,reject)=>wx.request({url:config.apiBase+path,method,data,header:{'content-type':'application/json',...headers},timeout:20000,success:r=>{if(r.statusCode>=200&&r.statusCode<300)resolve(r.data.data);else{const e=new Error(r.data?.error?.message||'服务暂不可用');e.code=r.data?.error?.code;e.requestId=r.data?.requestId;reject(e)}},fail:()=>reject(new Error('网络请求失败，请检查连接后重试'))}))
}
async function identity(){
 const stored=wx.getStorageSync(key);if(stored)return stored
 if(!loginFlight)loginFlight=(async()=>{const code=await new Promise((resolve,reject)=>wx.login({success:r=>r.code?resolve(r.code):reject(new Error('微信身份获取失败')),fail:()=>reject(new Error('微信身份获取失败，请重试'))}));const d=await raw('POST','/auth/login',{code});wx.setStorageSync(key,d.openid);return d.openid})().finally(()=>{loginFlight=null})
 return loginFlight
}
async function request(method,path,data,auth=false,extra={}){
 const headers=auth?{'X-Openid':await identity(),...extra}:extra
 try{return await raw(method,path,data,headers)}catch(e){if(auth&&e.code==='USER_NOT_FOUND'){wx.removeStorageSync(key);return raw(method,path,data,{'X-Openid':await identity(),...extra})}throw e}
}
function time(value){if(!value||!String(value).includes('T'))return value;const d=new Date(new Date(value).getTime()+8*3600000);return d.toISOString().slice(0,19).replace('T',' ')}
function normal(r){if(!r)return r;for(const pair of [['images','fileIds'],['bodyImages','bodyFileIds']]){(r[pair[0]]||[]).forEach((url,i)=>{if(r[pair[1]]?.[i])files.set(url,r[pair[1]][i])})}return {...r,createdAt:time(r.createdAt),updatedAt:time(r.updatedAt),statusLabel:statusLabels[r.status]||r.status,canDelete:r.status==='SUCCEEDED'||r.status==='FAILED'||r.mock===true}}
async function uploadImage(src,business){
 if(files.has(src))return files.get(src)
 if(src.startsWith('http')&&!src.startsWith('http://tmp')&&!src.startsWith('https://tmp'))throw new Error('图片引用已失效，请重新选择')
 const openid=await identity()
 const value=await new Promise((resolve,reject)=>wx.uploadFile({url:config.apiBase+'/files/images',filePath:src,name:'file',formData:{business},header:{'X-Openid':openid},timeout:60000,success:r=>{try{const d=JSON.parse(r.data);if(r.statusCode>=200&&r.statusCode<300)resolve(d.data);else reject(new Error(d.error?.message||'图片上传失败'))}catch(e){reject(new Error('图片上传响应无效'))}},fail:()=>reject(new Error('图片上传失败，请重试'))}))
 files.set(src,value.fileId);files.set(value.url,value.fileId);return value.fileId
}
const countPaths = {sales:'/purchases', diagnoses:'/diagnoses', grades:'/diagnoses/grade/tasks'}
const api={
 dailyPrices(day) {
   return day ? request('GET','/admin/purchases/prices/'+encodeURIComponent(day),null,true)
     : request('GET','/purchases/prices/today')
 },
 savePrices(day,version,prices) {
   return request('PUT','/admin/purchases/prices/'+encodeURIComponent(day),{version,prices},true)
 },
 async recordCount(type) {
   if (type !== 'orders') {
     const data = await request('GET',countPaths[type],{page:1,pageSize:1},true)
     if (!Number.isSafeInteger(data.total)) throw Error('统计暂不可用')
     return data.total
   }
   // The orders endpoint currently exposes hasMore instead of a total.
   let count = 0
   for (let page=1; ; page++) {
     const data = await request('GET','/orders',{page,pageSize:50},true)
     if (Number.isSafeInteger(data.total)) return data.total
     count += data.items.length
     if (!data.hasMore) return count
     if (!data.items.length) throw Error('订单统计暂不可用')
   }
 },
 async me(){return request('GET','/users/me',null,true)},
 async profile(form){const body={name:form.name||'',phone:form.phone||''};if(form.avatar&&(!form.avatar.startsWith('http')||form.avatar.startsWith('http://tmp')||form.avatar.startsWith('https://tmp')))body.avatarFileId=await uploadImage(form.avatar,'avatar');return request('PATCH','/users/me',body,true)},
 async list(type,management=false){const route='/'+(management&&type!=='users'?'admin/':'')+paths[type];const auth=management||['sales','diagnoses','users'].includes(type);let page=1;const all=[];while(true){const d=await request('GET',route,{page,pageSize:100},auth);all.push(...d.items.map(normal));if(all.length>=d.total||!d.items.length)break;page++}return all},
 async get(type,id,management=false){return normal(await request('GET','/'+(management?'admin/':'')+paths[type]+'/'+encodeURIComponent(id),null,management||['sales','diagnoses'].includes(type)))},
 async save(type,form){const body={...form};delete body.ownerGrades;const business={products:'product',sales:'purchase',lands:'land',articles:'article',experts:'expert'}[type];if(business){body.fileIds=[];for(const src of form.images||[])body.fileIds.push(await uploadImage(src,business));if(type==='articles'){body.bodyFileIds=[];for(const src of form.bodyImages||[])body.bodyFileIds.push(await uploadImage(src,'article'))}delete body.images;delete body.bodyImages}if(type==='products'){const cats=await api.list('categories');body.categoryId=cats.find(c=>c.name===form.category)?.id;delete body.category}const path='/'+(type==='sales'?'':'admin/')+paths[type]+(form.id?'/'+encodeURIComponent(form.id):'');const idem=businessKey('save:'+type,body);const value=await request(form.id?'PATCH':'POST',path,body,true,{'Idempotency-Key':idem.value});pendingKeys.delete(idem.cache);return normal(value)},
 async purchases({q, supplyDate, status, page, pageSize=20}) {
   const data = await request('GET','/admin/purchases',{q, supplyDate, status, page, pageSize},true)
   return {...data, items:data.items.map(normal)}
 },
 async saveGrades(id, version, grades) {
   const data = await request('PATCH','/admin/purchases/'+encodeURIComponent(id)+'/grades',{version,grades},true)
   return {...data,updatedAt:time(data.updatedAt)}
 },
 async saleStatus(id,status){let current;try{current=await api.get('sales',id)}catch(e){current=await api.get('sales',id,true)}const me=await api.me();if(current.owner===me.id&&(status==='已撤回'||(status==='待联系'&&current.status==='已撤回')))return request('POST','/purchases/'+id+'/'+(status==='已撤回'?'withdraw':'resubmit'),{version:current.version},true);return request('PATCH','/admin/purchases/'+id+'/status',{version:current.version,status},true)},
 async service(){return request('GET','/customer-service')},async saveService(value){return request('PATCH','/admin/customer-service',value,true)},
 async grade(src) {
   const body = {fileIds:[await uploadImage(src,'diagnosis')]}
   const idem = businessKey('grade',body)
   const task = await request('POST','/diagnoses/grade/tasks',body,true,{'Idempotency-Key':idem.value})
   pendingKeys.delete(idem.cache)
   return normal(task)
 },
 async gradeHistory(page) {
   const data = await request('GET','/diagnoses/grade/tasks',{page,pageSize:12},true)
   return {rows:data.items.map(normal),hasMore:page*12<data.total}
 },
 async diagnose(images){const body={fileIds:[]};for(const src of images)body.fileIds.push(await uploadImage(src,'diagnosis'));const idem=businessKey('diagnose',body);const r=await request('POST','/diagnoses',body,true,{'Idempotency-Key':idem.value});pendingKeys.delete(idem.cache);return normal(r)},
 async retryDiagnosis(id){const idem=businessKey('retry:'+id,{});const r=await request('POST','/diagnoses/'+id+'/retry',{},true,{'Idempotency-Key':idem.value});pendingKeys.delete(idem.cache);return normal(r)},
 async removeDiagnosis(id){return request('DELETE','/diagnoses/'+id,null,true)},
 async role(id,role){return request('PATCH','/admin/users/'+encodeURIComponent(id)+'/role',{role},true)},
 async submitOrder(rows) {
   const key = await cartKey()
   const body = {items: orders.items(rows)}
   const pending = key + ':pending'
   const signature = JSON.stringify([orders.selected(rows).map(r => r.id), body])
   const prior = wx.getStorageSync(pending)
   const token = prior && prior.signature === signature ? prior.token : unique()
   wx.setStorageSync(pending, {signature, token})
   const order = await request('POST', '/orders', body, true, {'Idempotency-Key': token})
   orders.removeSubmitted(key, rows)
   wx.removeStorageSync(pending)
   return normal(order)
 },
 async orders(page = 1) {
   const data = await request('GET', '/orders', {page, pageSize: 10}, true)
   return {...data, items: data.items.map(normal)}
 },
 async cart(){const rows=wx.getStorageSync(await cartKey())||[];if(!rows.length)return [];const ids=[...new Set(rows.map(x=>x.productId))];const found=[];for(let i=0;i<ids.length;i+=100)found.push(...await request('POST','/products/batch-query',{ids:ids.slice(i,i+100)}));const products=new Map(found.filter(x=>x.available).map(x=>[x.id,x.product]));return rows.map(row=>{const p=products.get(row.productId);const s=p?.specs.find(x=>x.id===row.specId);const reason=!p?'商品已下架':!s?'规格已失效':Number(row.quantity)>Number(s.stock)?'库存不足，请调整数量':Number(row.quantity)<Number(s.min)?'低于当前起订量':'';const amount=s?(Math.round(Math.round(Number(s.price)*100)*Math.round(Number(row.quantity)*100)/100)/100).toFixed(2):'0.00';return {...row,name:p?.name||row.name,image:p?.images[0]||row.image,specName:s?.name||row.specName,price:s?.price||'--',min:s?.min||0,stock:s?.stock||0,valid:!reason,reason,checked:!reason&&row.checked,amount}})},
 async addCart(productId,specId,quantity){const p=await api.get('products',productId);const s=p.specs.find(x=>x.id===specId);if(!s||!number(quantity)||Number(quantity)<Number(s.min)||Number(quantity)>Number(s.stock))throw new Error('数量须满足起订量与库存，最多两位小数');const k=await cartKey();const rows=wx.getStorageSync(k)||[];const old=rows.find(r=>r.productId===productId&&r.specId===specId);if(old){const n=Math.round((Number(old.quantity)+Number(quantity))*100)/100;if(n>Number(s.stock))throw new Error('购物车累计数量超过库存');old.quantity=String(n);old.checked=true}else rows.push({id:unique(),productId,specId,quantity:String(quantity),checked:true,name:p.name,image:p.images[0],specName:s.name});wx.setStorageSync(k,rows)},
 async changeCart(id,value){if(value.quantity!==undefined&&!number(value.quantity))throw new Error('数量须大于 0，最多两位小数');const k=await cartKey();wx.setStorageSync(k,(wx.getStorageSync(k)||[]).map(r=>r.id===id?{...r,...value}:r))},
 async removeCart(id){const k=await cartKey();wx.setStorageSync(k,(wx.getStorageSync(k)||[]).filter(r=>r.id!==id))}
}
function number(n){return /^(0|[1-9]\d*)(\.\d{1,2})?$/.test(String(n))&&Number(n)>0}
async function cartKey(){return config.storagePrefix+'cart:live:'+await identity()}
module.exports=api
