const purchase = require('./purchase')
const seed = require('./seed')
const orders = require('./orders')
const config = require('../config')
const { date } = require('../utils/ui')
const clone = v => JSON.parse(JSON.stringify(v))
const key = config.storagePrefix + 'db'
function db() { return wx.getStorageSync(key) || clone(seed) }
function write(data) { wx.setStorageSync(key, data) }
function current(data = db()) { const id = wx.getStorageSync(config.storagePrefix + 'identity') || 'demo-user'; return data.users.find(u => u.id === id) || data.users[0] }
function admin(data) { if (!['管理员', '超级管理员'].includes(current(data).role)) throw Error('此操作需要管理员权限') }
function recorder(user) { return (user.name || '').trim() || user.role + ' · ' + user.id.toUpperCase().slice(-8) }
function superuser(data) { if (current(data).role !== '超级管理员') throw Error('此操作需要超级管理员权限') }
function publicItem(type, item) { return type === 'lands' ? !!(item.directory || (item.operator && item.contact && item.phone)) : type === 'products' ? item.status === '上架' : type === 'articles' ? item.status === '发布' : true }
function stamp() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7) }
const number = (v, zero = false) => /^(0|[1-9]\d*)(\.\d{1,2})?$/.test(String(v)) && (zero ? Number(v) >= 0 : Number(v) > 0)
const phone = v => /^(1\d{10}|0\d{2,3}-?\d{7,8}|400-?\d{3}-?\d{4})$/.test(v)
function required(item, names) { names.forEach(n => { if (item[n] === undefined || item[n] === null || String(item[n]).trim() === '') throw Error('请完整填写必填资料') }) }
function images(item, max = 9) { if (!Array.isArray(item.images) || !item.images.length || item.images.length > max) throw Error('请上传 1～' + max + ' 张图片') }
function region(item) { if (!item.region || item.region.length !== 3 || item.region.some(x => !x)) throw Error('请选择省、市、区县') }
function validate(type, item, data) {
 if (type === 'products') {
  required(item, ['name', 'category', 'origin', 'status']); images(item)
  if (!data.categories.some(c => c.name === item.category)) throw Error('请选择有效商品分类')
  if (!['上架', '下架'].includes(item.status)) throw Error('商品状态无效')
  if (!item.specs || !item.specs.length) throw Error('至少添加一种规格')
  const names = new Set()
  item.specs.forEach(s => { required(s, ['name']); if (names.has(s.name.trim())) throw Error('规格名称不能重复'); names.add(s.name.trim()); if (!number(s.price) || !number(s.min) || !number(s.stock, true)) throw Error('请检查价格、起订量和库存（最多两位小数）'); s.id = s.id || stamp() })
 } else if (type === 'lands') {
  required(item, item.directory ? ['name'] : ['name', 'operator', 'contact', 'phone']); region(item)
  if (item.images?.length) images(item)
  if (!item.directory && !number(item.area)) throw Error('种植面积须大于 0，最多两位小数')
  if (item.phone && !phone(item.phone)) throw Error('电话号码格式错误')
  item.needsUpdate=false
 } else if (type === 'articles') { required(item, ['name', 'body', 'status']); images(item, 1); if (!['发布', '下架'].includes(item.status)) throw Error('资讯状态无效') }
 else if (type === 'experts') { required(item, ['name', 'specialty']); if (!item.phone && !item.wechat) throw Error('电话与微信至少填写一项'); if (item.phone && !phone(item.phone)) throw Error('联系电话格式不正确') }
 else if (type === 'categories') { required(item, ['name']); if (data.categories.some(c => c.name === item.name && c.id !== item.id)) throw Error('分类名称已存在') }
 else if (type === 'sales') {
  required(item, ['name', 'phone', 'category', 'weight', 'address', 'price', 'supplyDate']); region(item); images(item)
  if (!/^1\d{10}$/.test(item.phone)) throw Error('请填写正确的 11 位手机号')
  if (!number(item.weight) || !number(item.price)) throw Error('重量和预售价须大于 0，最多两位小数')
  if (!['鲜天冬', '干天冬'].includes(item.category)) throw Error('请选择天冬类型')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(item.supplyDate)) throw Error('请选择供货日期')
 }
}
function cartKey() { return config.storagePrefix + 'cart:' + current().id }
const api = {
 async dailyPrices(day) {
   const data=db()
   if (day) admin(data)
   const key=day || date().slice(0,10)
   return clone(data.quotes?.[key] || {date:key,version:0,prices:[]})
 },
 async savePrices(day,version,prices) {
   const data=db()
   admin(data)
   if (prices.length!==4 || prices.some(v=>!number(v) || Number(v)>=1000000)) throw Error('请核对四级价格')
   data.quotes=data.quotes||{}
   if ((data.quotes[day]?.version||0)!==version) throw Object.assign(Error('价格已变更，请重新加载'),{code:'VERSION_CONFLICT'})
   const row={date:day,prices:prices.map(v=>Number(v).toFixed(2)),version:version+1}
   data.quotes[day]=row
   write(data)
   return clone(row)
 },
 async recordCount(type) {
   if (type==='orders') return (wx.getStorageSync(cartKey()+':orders') || []).length
   if (type==='grades') return (await api.gradeHistory(1)).rows.length
   return (await api.list(type)).length
 },
 async grade(){throw Error('模拟模式无法测量图片，请连接辨别服务')},
 async gradeHistory(){return {rows:[],hasMore:false}},
 async me() { return clone(current()) },
 async profile(values) { const data = db(); const u = current(data); if (values.phone && !/^1\d{10}$/.test(values.phone)) throw Error('手机号格式不正确'); Object.assign(u, { name: (values.name || '').trim(), phone: (values.phone || '').trim(), avatar: values.avatar || '' }); write(data); return clone(u) },
 async list(type, management = false) {
  const data = db(); if (!Array.isArray(data[type])) throw Error('未知数据类型')
  if (management) admin(data)
  if (type === 'users') superuser(data)
  let rows = data[type]
  if (type === 'sales') rows = rows.filter(r => management || r.owner === current(data).id).map(row => {
    const {grades, batchSource, enteredBy, pendingEnteredBy, ...sale} = row
    if (!management) return sale
    const entry = grades?.length ? {enteredBy:enteredBy || null}
      : sale.status==='已撤回' ? {} : {pendingEnteredBy:recorder(current(data))}
    return {...sale, version:sale.version || 1, grades:grades || [], batchSource, ...entry}
  })
  else if (type === 'diagnoses') rows = rows.filter(r => r.owner === current(data).id)
  else if (!management) rows = rows.filter(r => publicItem(type, r))
  return clone(rows)
 },
 async get(type, id, management = false) { const list = await api.list(type, management); const item = list.find(r => r.id === id); if (!item) throw Error('内容不存在或已下架')
   if (type==='sales' && !management) {
     const record=db().sales.find(r=>r.id===id)
     item.ownerGrades=(record.grades||[]).map(({grade,weight,price,amount})=>({grade,weight,price,amount}))
   }
   return item
 },
 async save(type, values) {
  const data = db(); const item = clone(values); const old = (data[type] || []).find(r => r.id === item.id)
  if (type === 'sales') { if (old && old.owner !== current(data).id) throw Error('只能编辑本人的出售信息'); if (old && old.status === '已完成') throw Error('已完成信息不可修改') }
  else { admin(data); if (!['products', 'lands', 'articles', 'experts', 'categories'].includes(type)) throw Error('此类型不可编辑') }
  if(type==='lands') item.directory=old?.directory
  delete item.ownerGrades
  validate(type, item, data); item.id = item.id || stamp()
  if (type === 'sales') Object.assign(item, { grades: old?.grades, batchSource: old?.batchSource, enteredBy: old?.enteredBy, version: old ? (old.version || 1)+1 : 1, owner: current(data).id, status: old ? old.status : '待联系', createdAt: old ? old.createdAt : date(), updatedAt: date() })
  if (type === 'articles') item.date = old ? old.date : date().slice(0, 10)
  if (type === 'categories' && old && old.name !== item.name) data.products.forEach(p => { if (p.category === old.name) p.category = item.name })
  if (old) data[type] = data[type].map(r => r.id === item.id ? item : r); else data[type].unshift(item)
  write(data); return type==='sales' ? api.get(type,item.id) : clone(item)
 },
 async purchases({q, supplyDate, status, page}) {
   const all=await api.list('sales',true)
   const rows=all.filter(r => (!status || r.status===status) && (!supplyDate || r.supplyDate===supplyDate)
     && [r.name,r.region.join('')+r.address,r.supplyDate,...r.grades.map(g=>g.batchNo)].some(s=>s.toUpperCase().includes(q.trim().toUpperCase())))
   return {items:rows.slice((page-1)*20,page*20),total:rows.length,page,pageSize:20}
 },
 async saveGrades(id, version, grades) {
   const data=db()
   admin(data)
   const s=data.sales.find(x=>x.id===id)
   if (!s || s.status==='已撤回') throw Error('记录不存在或已撤回')
   if ((s.version||1)!==version) throw Error('资料已更新，请重新加载')
   if (grades.length!==4 || grades.some((g,i)=>g.grade!==i+1)) throw Error('请提交 1 至 4 级分级结果')
   const day=date().slice(0,10).replace(/-/g,'')
   data.serials=data.serials||{}
   if (!s.grades?.length) data.serials[day]=(data.serials[day]||0)+1
   const prefix='TD'+day+'-'+String(data.serials[day]).padStart(2,'0')
   const lines=purchase.calculate(purchase.payload(grades)).lines
   if (!s.grades?.length) s.enteredBy=recorder(current(data))
   s.grades=lines.map((g,i)=>({...g,batchNo:s.grades?.[i]?.batchNo || prefix+'-S'+g.grade}))
   const {name,region,address,supplyDate,category}=s
   s.batchSource=s.batchSource||{name,region,address,supplyDate,category}
   s.version=version+1
   s.updatedAt=date()
   write(data)
   return clone({grades:s.grades,version:s.version,updatedAt:s.updatedAt,batchSource:s.batchSource,enteredBy:s.enteredBy || null})
 },
 async saleStatus(id, status) {
  const data = db(); const s = data.sales.find(x => x.id === id); if (!s) throw Error('记录不存在')
  if (status === '已撤回' || (status === '待联系' && s.status === '已撤回')) { if (s.owner !== current(data).id || s.status === '已完成') throw Error('无法修改此记录') }
  else { admin(data); if (!['待联系', '洽谈中', '已完成'].includes(status) || ['已撤回', '已完成'].includes(s.status)) throw Error('当前状态无法更新') }
  s.version = (s.version || 1)+1; s.status = status; s.updatedAt = date(); write(data)
 },
 async service() { return clone(db().service) },
 async saveService(value) { const data = db(); admin(data); required(value, ['phone', 'wechat', 'hours']); if (!phone(value.phone)) throw Error('客服电话格式不正确'); data.service = clone(value); write(data) },
 async submitOrder(rows) {
   const chosen = orders.selected(await api.cart())
   if (!chosen.length || chosen.length > 100 || JSON.stringify(orders.items(chosen)) !== JSON.stringify(orders.items(rows))) {
     throw Error('请刷新后选择 1 至 100 项有效商品')
   }
   const key = cartKey()
   const total = (chosen.reduce((sum, r) => sum + Math.round(Number(r.amount) * 100), 0) / 100).toFixed(2)
   const order = {id: stamp(), createdAt: date(), status: '已提交', items: chosen, total}
   wx.setStorageSync(key + ':orders', [order, ...(wx.getStorageSync(key + ':orders') || [])])
   orders.removeSubmitted(key, chosen)
   return order
 },
 async orders(page = 1) {
   const rows = wx.getStorageSync(cartKey() + ':orders') || []
   return {items: rows.slice((page - 1) * 10, page * 10), hasMore: rows.length > page * 10}
 },
 async cart() {
  const data = db(); return (wx.getStorageSync(cartKey()) || []).map(row => {
   const p = data.products.find(x => x.id === row.productId); const s = p && p.specs.find(x => x.id === row.specId)
   const reason = !p || p.status !== '上架' ? '商品已下架' : !s ? '规格已失效' : Number(row.quantity) > Number(s.stock) ? '库存不足，请调整数量' : Number(row.quantity) < Number(s.min) ? '低于当前起订量' : ''
   const amount = s ? (Math.round(Math.round(Number(s.price) * 100) * Math.round(Number(row.quantity) * 100) / 100) / 100).toFixed(2) : '0.00'
   return Object.assign({}, row, { name: p ? p.name : row.name, image: p ? p.images[0] : row.image, specName: s ? s.name : row.specName, price: s ? Number(s.price).toFixed(2) : '--', min: s ? s.min : 0, stock: s ? s.stock : 0, reason, valid: !reason, checked: !reason && !!row.checked, amount })
  })
 },
 async addCart(productId, specId, quantity) {
  const p = await api.get('products', productId); const s = p.specs.find(x => x.id === specId)
  if (!s || !number(quantity) || Number(quantity) < Number(s.min) || Number(quantity) > Number(s.stock)) throw Error('数量须满足起订量和库存，最多两位小数')
  const rows = wx.getStorageSync(cartKey()) || []; const old = rows.find(r => r.productId === productId && r.specId === specId)
  if (old) { const total = Math.round((Number(old.quantity) + Number(quantity)) * 100) / 100; if (total > Number(s.stock)) throw Error('购物车累计数量超过库存'); old.quantity = String(total); old.checked = true }
  else rows.push({ id: stamp(), productId, specId, quantity: String(quantity), checked: true, name: p.name, image: p.images[0], specName: s.name })
  wx.setStorageSync(cartKey(), rows)
 },
 async changeCart(id, values) { const rows = wx.getStorageSync(cartKey()) || []; if (values.quantity !== undefined && !number(values.quantity)) throw Error('数量须大于 0，最多两位小数'); wx.setStorageSync(cartKey(), rows.map(r => r.id === id ? Object.assign(r, values) : r)) },
 async removeCart(id) { wx.setStorageSync(cartKey(), (wx.getStorageSync(cartKey()) || []).filter(r => r.id !== id)) },
 async diagnose(images) {
  if (!images.length || images.length > 3) throw Error('请上传 1～3 张图片')
  await new Promise(resolve => setTimeout(resolve, 850))
  const data = db(); const row = { id: stamp(), owner: current(data).id, images: clone(images), name: '模拟诊断 · 疑似叶片异常', basis: '此结果为固定模拟数据，未对上传图片进行真实识别。', advice: '演示建议：记录植株整体及局部状态，联系专家进一步确认。请勿依据此模拟结果施药。', createdAt: date(), mock: true }; data.diagnoses.unshift(row); write(data); return clone(row)
 },
 async removeDiagnosis(id) { const data = db(); const row = data.diagnoses.find(r => r.id === id); if (!row || row.owner !== current(data).id) throw Error('记录不存在或无权操作'); data.diagnoses = data.diagnoses.filter(r => r.id !== id); write(data) },
 async role(id, role) { const data = db(); superuser(data); const u = data.users.find(r => r.id === id); if (!u || !['普通用户', '管理员', '超级管理员'].includes(role)) throw Error('用户或角色无效'); if (u.role === '超级管理员' && role !== '超级管理员' && data.users.filter(r => r.role === '超级管理员').length === 1) throw Error('不能降级最后一位超级管理员'); u.role = role; write(data) },
 async demoIdentity(id) { if (!config.mock) throw Error('演示功能未启用'); if (!db().users.some(u => u.id === id)) throw Error('演示用户不存在'); wx.setStorageSync(config.storagePrefix + 'identity', id) },
 async reset() { if (!config.mock) throw Error('演示功能未启用'); wx.getStorageInfoSync().keys.filter(k => k.startsWith(config.storagePrefix)).forEach(k => wx.removeStorageSync(k)) }
}
module.exports = api
