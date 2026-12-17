require('../config').mock = true
const {test,beforeEach}=require('node:test');const assert=require('node:assert/strict');const path=require('node:path');const store=new Map();let navigation=[];let nextConfirm=true;const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
global.wx={getStorageSync:k=>clone(store.get(k)),setStorageSync:(k,v)=>store.set(k,clone(v)),removeStorageSync:k=>store.delete(k),getStorageInfoSync:()=>({keys:[...store.keys()]}),setNavigationBarTitle:()=>{},navigateTo:o=>navigation.push(o.url),switchTab:o=>navigation.push(o.url),navigateBack:()=>navigation.push('back'),showToast:()=>{},showModal:o=>o.success({confirm:nextConfirm}),previewImage:()=>{},makePhoneCall:()=>{},setClipboardData:()=>{}};
const api=require('../services');function page(name){let def;global.Page=d=>{def=d};const file=path.join(__dirname,'../pages',name,'index.js');delete require.cache[require.resolve(file)];require(file);const p=Object.assign({},def,{data:clone(def.data)});p.setData=values=>{for(const [key,value] of Object.entries(values)){const parts=key.replace(/\[(\d+)\]/g,'.$1').split('.');let obj=p.data;for(let i=0;i<parts.length-1;i++){if(!obj[parts[i]])obj[parts[i]]={};obj=obj[parts[i]]}obj[parts.at(-1)]=clone(value)}};return p}
async function settle(p){for(let i=0;i<100&&p.data.loading;i++)await new Promise(setImmediate);assert.equal(p.data.loading,false)}
function event(value,dataset={}){return {detail:{value},currentTarget:{dataset}}}beforeEach(()=>{store.clear();navigation=[];nextConfirm=true});
test('home loads prices; catalog category and keyword filters work',async()=>{let home=page('index');await home.load();assert.equal(home.data.error,'');assert.equal(home.data.products.length,3);assert.equal(home.data.products[0].priceLabel,'22.00');let list=page('catalog');list.onLoad({type:'products'});await list.load();list.choose(event('',{name:'干天冬'}));assert.equal(list.data.visible.length,1);list.input(event('贵州'));assert.equal(list.data.visible.length,0);list.choose(event('',{name:'全部'}));assert.equal(list.data.visible.length,1)});
test('search finds all four entity types and honors result tabs',async()=>{let p=page('search');await p.load();for(const [keyword,type] of [['天冬','products'],['土地','lands'],['陈老师','experts'],['冬季','articles']]){p.input(event(keyword));p.search();assert.ok(p.data.visible.some(g=>g.type===type),keyword)}p.choose(event('',{name:'商品'}));assert.equal(p.data.visible.length,0);p.input(event('天冬'));p.search();assert.equal(p.data.visible.length,1);assert.equal(p.data.visible[0].type,'products')});
test('detail selection adds the chosen specification to cart; cart totals only valid rows',async()=>{let detail=page('detail');detail.onLoad({type:'products',id:'p1'});await detail.load();detail.specChange(event('',{index:1}));assert.equal(detail.data.spec.name,'普通中果');assert.equal(detail.data.quantity,'10');await detail.add();assert.equal(detail.data.saving,false);let cart=page('cart');await cart.load();assert.equal(cart.data.total,'220.00');await cart.all();assert.equal(cart.data.total,'0.00');await cart.all();assert.equal(cart.data.total,'220.00');nextConfirm=false;await cart.remove(event('',{id:cart.data.rows[0].id}));assert.equal(cart.data.rows.length,1);nextConfirm=true;await cart.remove(event('',{id:cart.data.rows[0].id}));assert.equal(cart.data.rows.length,0)});
test('sale editor saves own data without overwriting profile and retains state',async()=>{let p=page('editor');p.onLoad({type:'sales',id:'sale-demo'});await settle(p);assert.equal(p.data.fields.length,9);p.input(event('李师傅',{key:'name'}));p.input(event('18.50',{key:'price'}));await p.save();assert.equal(p.data.error,'');assert.equal((await api.get('sales','sale-demo')).name,'李师傅');assert.equal((await api.me()).name,'');assert.ok(navigation.includes('back'))});
test('sale editor rejects missing fields and keeps the form',async()=>{let p=page('editor');p.onLoad({type:'sales'});await settle(p);p.input(event('保留输入',{key:'name'}));await p.save();assert.match(p.data.error,/请填写/);assert.equal(p.data.form.name,'保留输入');assert.equal(p.data.saving,false);assert.equal(navigation.length,0)});
test('ordinary identity cannot open management editor or management lists',async()=>{let p=page('editor');p.onLoad({type:'products',id:'p1'});await settle(p);assert.match(p.data.error,/管理员/);assert.equal(p.data.fields.length,0);let admin=page('admin');await admin.load();assert.match(admin.data.error,/管理员/);assert.equal(admin.data.rows.length,0)});
test('admin editor manages dynamic specifications and saves changes',async()=>{await api.demoIdentity('demo-admin');let p=page('editor');p.onLoad({type:'products',id:'p1'});await settle(p);assert.equal(p.data.fields.find(f=>f.key==='category').options.length,2);p.specInput(event('31.50',{index:0,key:'price'}));p.addSpec();assert.equal(p.data.form.specs.length,3);p.removeSpec(event('',{index:2}));await p.save();assert.equal((await api.get('products','p1')).specs[0].price,'31.50')});
test('land, article, expert, category and service forms load and validate',async()=>{await api.demoIdentity('demo-admin');for(const [type,id]of [['lands','l1'],['articles','a1'],['experts','e1'],['categories','c1'],['service',undefined]]){let p=page('editor');p.onLoad({type,id});await settle(p);assert.equal(p.data.error,'',type);await p.save();assert.equal(p.data.error,'',type)}});
test('mock diagnosis reaches report and history; cancellation retains record',async()=>{let p=page('diagnosis');p.sample();await p.submit();assert.equal(p.data.error,'');assert.equal(navigation.length,1);const id=navigation[0].split('id=')[1];let result=page('result');result.onLoad({id});await result.load();assert.equal(result.data.item.mock,true);let history=page('history');await history.load();assert.equal(history.data.rows.length,1);nextConfirm=false;await history.remove(event('',{id}));assert.equal(history.data.rows.length,1);nextConfirm=true;await history.remove(event('',{id}));assert.equal(history.data.rows.length,0)});
test('profile and service have working load and edit flow',async()=>{let p=page('account');await p.load();p.input(event('种植户小陈',{key:'name'}));await p.save();let profile=page('profile');await profile.load();assert.equal(profile.data.user.name,'种植户小陈');assert.equal(profile.data.counts.sales,1);let service=page('service');await service.load();assert.equal(service.data.service.hours.length>0,true)});

test('quantity button changes refresh the detail selection and cart amount',async()=>{let detail=page('detail');detail.onLoad({type:'products',id:'p1'});await detail.load();const {change}=require('../utils/quantity');const original=detail.data.quantity;detail.quantity(event(change(original,detail.data.spec.min,detail.data.spec.stock,1)));assert.equal(Number(detail.data.quantity),Number(original)+1);await detail.add();let cart=page('cart');await cart.load();const row=cart.data.rows[0];await cart.quantity(event(change(row.quantity,row.min,row.stock,1),{id:row.id}));assert.equal(Number(cart.data.rows[0].quantity),Number(row.quantity)+1);assert.equal(cart.data.total,(Number(cart.data.rows[0].price)*Number(cart.data.rows[0].quantity)).toFixed(2));detail.specChange(event('',{index:1}));assert.equal(detail.data.quantity,detail.data.spec.min)});

test('product cart opens a drawer without navigation and keeps quantity and totals synchronized',async()=>{const p=page('detail');p.onLoad({type:'products',id:'p1'});await p.load();await p.cart();assert.equal(p.data.cartVisible,true);assert.equal(p.data.cartRows.length,0);assert.equal(navigation.length,0);p.closeCart();await p.add();await p.cart();assert.equal(p.data.cartRows.length,1);const row=p.data.cartRows[0];await p.cartQuantity(event(String(Number(row.quantity)+1),{id:row.id}));assert.equal(Number(p.data.cartRows[0].quantity),Number(row.quantity)+1);const full=page('cart');await full.load();assert.equal(p.data.cartTotal,full.data.total);await p.cartToggle(event('',{id:row.id}));assert.equal(p.data.cartTotal,'0.00');p.closeCart();assert.equal(p.data.cartVisible,false);assert.equal(navigation.length,0)});
test('drawer load failures stay inside the drawer and can be retried',async()=>{const p=page('detail');const original=api.cart;try{api.cart=async()=>{throw Error('暂时无法连接购物车')};await p.cart();assert.equal(p.data.cartVisible,true);assert.equal(p.data.error,'');assert.match(p.data.cartError,/无法连接/);assert.equal(p.data.cartLoading,false)}finally{api.cart=original}await p.refreshCart();assert.equal(p.data.cartError,'');assert.equal(p.data.cartRows.length,0)});

test('customer service opens in place, exposes contact actions and shares one drawer at a time',async()=>{const p=page('detail');p.onLoad({type:'products',id:'p1'});await p.load();await p.cart();await p.service();assert.equal(p.data.serviceVisible,true);assert.equal(p.data.cartVisible,false);assert.equal(navigation.length,0);const phone=wx.makePhoneCall,clipboard=wx.setClipboardData;const calls=[];try{wx.makePhoneCall=o=>calls.push(o.phoneNumber);wx.setClipboardData=o=>calls.push(o.data);p.serviceCall();p.serviceCopy();assert.deepEqual(calls,[p.data.service.phone,p.data.service.wechat]);p.setData({service:{phone:'',wechat:''}});p.serviceCall();p.serviceCopy();assert.equal(calls.length,2)}finally{wx.makePhoneCall=phone;wx.setClipboardData=clipboard}p.closeService();assert.equal(p.data.serviceVisible,false);await p.service();await p.cart();assert.equal(p.data.serviceVisible,false);assert.equal(p.data.cartVisible,true);assert.equal(navigation.length,0)});
test('customer service errors are isolated from the product and retry succeeds',async()=>{const p=page('detail');const original=api.service;try{api.service=async()=>{throw Error('客服信息暂不可用')};await p.service();assert.equal(p.data.serviceVisible,true);assert.equal(p.data.error,'');assert.match(p.data.serviceError,/暂不可用/);assert.equal(p.data.serviceLoading,false)}finally{api.service=original}await p.refreshService();assert.equal(p.data.serviceError,'');assert.ok(p.data.service.phone)});

test('drawer removal respects cancellation, updates the full cart and shows empty state after last item',async()=>{const p=page('detail');p.onLoad({type:'products',id:'p1'});await p.load();await p.add();await p.cart();const id=p.data.cartRows[0].id;nextConfirm=false;await p.cartRemove(event('',{id}));assert.equal(p.data.cartRows.length,1);assert.equal(p.data.cartSaving,false);nextConfirm=true;await p.cartRemove(event('',{id}));assert.equal(p.data.cartRows.length,0);assert.equal(p.data.cartTotal,'0.00');assert.equal(p.data.cartCount,0);assert.equal(p.data.cartVisible,true);assert.equal(p.data.cartSaving,false);assert.equal((await api.cart()).length,0)});

test('checkout keeps unselected items and history belongs to the buyer',async()=>{
  const detail=page('detail')
  detail.onLoad({type:'products',id:'p1'})
  await detail.load()
  await detail.add()
  detail.specChange(event('',{index:1}))
  await detail.add()
  const cart=page('cart')
  await cart.load()
  const keep=cart.data.rows[0].id
  await cart.toggle(event('',{id:keep}))
  nextConfirm=false
  await cart.submit()
  assert.equal((await api.cart()).length,2)
  nextConfirm=true
  await Promise.all([cart.submit(),cart.submit()])
  assert.deepEqual((await api.cart()).map(r=>r.id),[keep])
  assert.equal(navigation.at(-1),'/pages/orders/index')
  const history=page('orders')
  await history.load()
  assert.equal(history.data.rows.length,1)
  assert.equal(history.data.rows[0].total,'220.00')
  await api.demoIdentity('demo-admin')
  await history.load()
  assert.equal(history.data.rows.length,0)
})

test('order details use the selected snapshot, preserve pagination and copy the order number',async()=>{
  const oldPages=global.getCurrentPages, oldCopy=wx.setClipboardData, oldOrders=api.orders
  const rows=Array.from({length:11},(_,i)=>({id:'order-'+i,items:[{specId:'s',name:'天冬',price:'2.50',quantity:'2',amount:'5.00'}],total:'5.00'}))
  const calls=[]
  try {
    api.orders=async n=>{calls.push(n);return {items:rows.slice((n-1)*10,n*10),hasMore:n===1}}
    const list=page('orders')
    await list.onLoad()
    await list.more()
    list.open(event('',{id:'order-10'}))
    assert.equal(navigation.at(-1),'/pages/order-detail/index?id=order-10&page=2')
    global.getCurrentPages=()=>[{route:'pages/orders/index',data:list.data},{}]
    const detail=page('order-detail')
    await detail.onLoad({id:'order-10',page:'2'})
    assert.deepEqual(detail.data.order,rows[10])
    assert.deepEqual(calls,[1,2])
    let copied
    wx.setClipboardData=o=>{copied=o.data}
    detail.copyNumber()
    assert.equal(copied,'order-10')
    if(list.onShow)await list.onShow()
    assert.equal(list.data.rows.length,11)
    global.getCurrentPages=()=>[{}]
    const fresh=page('order-detail')
    await fresh.onLoad({id:'order-10',page:'2'})
    assert.deepEqual(fresh.data.order,rows[10])
    const missing=page('order-detail')
    await missing.onLoad({id:'missing'})
    assert.equal(missing.data.order,null)
    assert.match(missing.data.error,/未找到/)
  } finally {
    global.getCurrentPages=oldPages
    wx.setClipboardData=oldCopy
    api.orders=oldOrders
  }
})

test('grade camera and album open a separate history and annotated preview',async()=>{
  const saved={chooseMedia:wx.chooseMedia,previewImage:wx.previewImage}
  const old={grade:api.grade,gradeHistory:api.gradeHistory,get:api.get}
  const seen=[]
  const task={id:'g1',status:'SUCCEEDED',kind:'grade',images:['original'],resultImage:'marked'}
  try{
    wx.chooseMedia=o=>{seen.push(o.sourceType[0]);o.success({tempFiles:[{size:900,tempFilePath:'source'}]})}
    api.grade=async src=>{assert.equal(src,'source');return task}
    api.gradeHistory=async()=>({rows:[task],hasMore:false})
    api.get=async()=>task
    const grade=page('grade')
    for(const source of ['camera','album'])grade.choose(event('',{source}))
    assert.deepEqual(seen,['camera','album'])
    await grade.submit()
    assert.equal(navigation.at(-1),'/pages/result/index?grade=1&id=g1')
    const history=page('grade-history')
    await history.load()
    history.open(event('',{id:history.data.rows[0].id}))
    const result=page('result')
    result.onLoad({grade:'1',id:'g1'})
    await result.load()
    assert.equal(result.data.grading,true)
    let preview
    wx.previewImage=o=>{preview=o}
    result.showPhoto(event('',{src:'marked'}))
    assert.deepEqual(preview,{urls:['marked','original'],current:'marked'})
  }finally{Object.assign(wx,saved);Object.assign(api,old)}
})

test('grade readings align with image numbers, including legacy and rounded limits',async()=>{
  const original=api.get
  try{
    api.get=async()=>({status:'SUCCEEDED',measurements:[
      {grade:'3',diameterCm:1},{grade:'1',diameterCm:1.5},
      {grade:'2',diameterCm:1.25},{grade:'×',diameterCm:null}
    ]})
    const result=page('result')
    result.onLoad({grade:'1',id:'g'})
    await result.load()
    assert.deepEqual(result.data.item.readings.map(r=>r.diameter),['<1.0 厘米','>1.5 厘米','1.3 厘米','—'])
    assert.equal(result.data.item.readings[1].near,true)
    assert.equal(result.data.item.readings[2].number,3)
    assert.equal(result.data.item.hasGrade4,false)
  }finally{api.get=original}
})

test('profile separates personal records, links to each history and retries an unavailable count',async()=>{
  const original=api.recordCount
  try{
    const p=page('profile')
    const counts={orders:51,sales:0,diagnoses:3,grades:9}
    api.recordCount=async key=>{if(key==='grades')throw Error('offline');return counts[key]}
    await p.onShow()
    assert.deepEqual(p.data.counts,{...counts,grades:'—'})
    assert.equal(p.data.incomplete,true)
    assert.equal(p.data.error,'')
    api.recordCount=async key=>counts[key]
    await p.refreshCounts()
    assert.deepEqual(p.data.counts,counts)
    assert.equal(p.data.incomplete,false)
    for(const r of p.data.records)p.navigate(event('',{url:r.url}))
    assert.deepEqual(navigation,['/pages/orders/index','/pages/sales/index','/pages/history/index','/pages/grade-history/index'])
  }finally{api.recordCount=original}
})

test('grade 4 shows defect reasons and diameters without diameter boundary warnings',async()=>{
  const original=api.get
  try{
    const result=page('result')
    result.onLoad({grade:'1',id:'g4'})
    api.get=async()=>({status:'SUCCEEDED',counts:{'4':3},measurements:[
      {grade:'4',defect:'irregular',diameterCm:1},
      {grade:'4',defect:'broken',diameterCm:1.5},
      {grade:'4',defect:'both',diameterCm:1.62}
    ]})
    await result.load()
    const {readings,hasGrade4}=result.data.item
    assert.equal(hasGrade4,true)
    assert.deepEqual(readings.map(r=>r.reason),['异形','断根','异形且断根'])
    assert.deepEqual(readings.map(r=>r.diameter),['1.0 厘米','1.5 厘米','1.6 厘米'])
    assert.ok(readings.every(r=>r.label==='4 级'&&!r.near))
    api.get=async()=>({status:'SUCCEEDED',counts:{'4':0},measurements:[{grade:'2',diameterCm:1.5}]})
    await result.refresh()
    assert.equal(result.data.item.hasGrade4,true)
    assert.equal(result.data.item.readings[0].near,true)
  }finally{api.get=original}
})

test('new readings use whole millimetres without double rounding and warn near limits',async()=>{
  const original=api.get
  try{
    api.get=async()=>({status:'SUCCEEDED',measurements:[
      {grade:'3',diameterCm:.95,diameterMm:9},
      {grade:'1',diameterCm:1.54,diameterMm:15},
      {grade:'2',diameterCm:1.4,diameterMm:14},
      {grade:'2',diameterCm:1.247,diameterMm:12},
      {grade:'4',diameterCm:.95,diameterMm:10,defect:'broken'}
    ]})
    const result=page('result')
    result.onLoad({grade:'1',id:'gm'})
    await result.load()
    const rows=result.data.item.readings
    assert.deepEqual(rows.map(r=>r.diameter),['0.9 厘米','>1.5 厘米','1.4 厘米','1.2 厘米','1.0 厘米'])
    assert.deepEqual(rows.map(r=>r.near),[true,true,true,false,false])
  }finally{api.get=original}
})
