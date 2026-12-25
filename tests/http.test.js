const {test,beforeEach}=require('node:test');const assert=require('node:assert/strict');const store=new Map();let calls=[],requests=[],uploads=0;global.wx={getStorageSync:k=>store.get(k),setStorageSync:(k,v)=>store.set(k,v),removeStorageSync:k=>store.delete(k),login:o=>o.success({code:'test-code'}),uploadFile:o=>{uploads++;o.success({statusCode:201,data:JSON.stringify({data:{fileId:'new-file',url:'https://assets/new'}})})},request:o=>{calls.push(o);const handler=requests.shift();if(!handler)throw Error('Unexpected request '+o.url);const d=handler(o);o.success({statusCode:d.status||200,data:d.body||{data:d.data}})}};function api(){delete require.cache[require.resolve('../services/http')];return require('../services/http')}beforeEach(()=>{store.clear();calls=[];requests=[];uploads=0});
test('real adapter obtains OpenID, uses header and never creates a token',async()=>{const a=api();requests=[o=>({data:{openid:'real-openid'}}),o=>{assert.equal(o.header['X-Openid'],'real-openid');return {data:{id:'real-openid',role:'普通用户'}}}];assert.equal((await a.me()).id,'real-openid');assert.ok(!calls.some(c=>c.header.Authorization));assert.equal(calls[0].data.code,'test-code')});
test('real adapter retains remote file references and uploads new images',async()=>{const a=api();store.set('tdzx:v1:live:openid','id');requests=[()=>({data:{id:'x',version:1,images:['https://assets/old'],fileIds:['old-file'],name:'地块'}}),o=>{assert.deepEqual(o.data.fileIds,['old-file','new-file']);assert.equal(o.method,'PATCH');return {data:{...o.data,id:'x'}}}];const item=await a.get('lands','x',true);await a.save('lands',{...item,images:[...item.images,'wxfile://tmp/new.jpg']});assert.equal(uploads,1)});
test('pagination collects all rows without dropping later pages',async()=>{const a=api();requests=[()=>({data:{items:[{id:'1'}],total:2}}),()=>({data:{items:[{id:'2'}],total:2}})];assert.equal((await a.list('products')).length,2);assert.equal(calls[1].data.page,2)});
test('failed task retry uses a new endpoint and task id',async()=>{const a=api();store.set('tdzx:v1:live:openid','id');requests=[o=>{assert.ok(o.url.endsWith('/diagnoses/failed/retry'));assert.ok(o.header['Idempotency-Key']);return {status:202,data:{id:'new',status:'QUEUED'}}}];const r=await a.retryDiagnosis('failed');assert.equal(r.id,'new');assert.equal(r.statusLabel,'排队中');assert.equal(r.canDelete,false)});

test('order retry after restart reuses key and removes only submitted rows',async()=>{
  const key='tdzx:v1:cart:live:id'
  store.set('tdzx:v1:live:openid','id')
  const row={id:'r',productId:'p',specId:'s',price:'2.01',quantity:'1',valid:true,checked:true}
  const keep={...row,id:'r2',checked:false}
  const rows=[row,keep]
  store.set(key,rows)
  requests=[o=>{o.fail();return {}},o=>({data:{id:'order'}})]
  await assert.rejects(api().submitOrder(rows),/网络/)
  assert.deepEqual(store.get(key),rows)
  await api().submitOrder(rows)
  assert.ok(calls[0].header['Idempotency-Key'])
  assert.equal(calls[0].header['Idempotency-Key'],calls[1].header['Idempotency-Key'])
  assert.equal(calls[1].data.items.length,1)
  assert.deepEqual(store.get(key),[keep])
})

test('grade upload and history use the dedicated grade routes',async()=>{
  const service=api()
  store.set('tdzx:v1:live:openid','id')
  requests=[o=>{
    assert.ok(o.url.endsWith('/diagnoses/grade/tasks'))
    assert.deepEqual(o.data.fileIds,['new-file'])
    assert.ok(o.header['Idempotency-Key'])
    return {data:{id:'g1',status:'QUEUED'}}
  },o=>{
    assert.ok(o.url.endsWith('/diagnoses/grade/tasks'))
    assert.equal(o.header['X-Openid'],'id')
    return {data:{items:[{id:'g1',status:'SUCCEEDED'}],total:1}}
  }]
  assert.equal((await service.grade('wxfile://tmp/photo.jpg')).id,'g1')
  assert.equal((await service.gradeHistory(1)).rows[0].statusLabel,'已完成')
})

test('profile counts all order pages and uses owner totals for independent record types',async()=>{
  const service=api()
  store.set('tdzx:v1:live:openid','id')
  requests=[()=>({data:{items:Array(50).fill({}),hasMore:true}}),
    o=>{assert.equal(o.data.page,2);return {data:{items:[{}],hasMore:false}}},
    ...['/purchases','/diagnoses','/diagnoses/grade/tasks'].map((path,i)=>o=>{
      assert.equal(o.header['X-Openid'],'id')
      assert.ok(o.url.endsWith(path))
      assert.equal(o.data.pageSize,1)
      return {data:{items:[],total:i+100}}
    })]
  assert.equal(await service.recordCount('orders'),51)
  assert.equal(await service.recordCount('sales'),100)
  assert.equal(await service.recordCount('diagnoses'),101)
  assert.equal(await service.recordCount('grades'),102)
})

test('admin purchases send filters, page and version to the protected endpoints',async()=>{
 const a=api()
 const filters={q:'基地',supplyDate:'2026-12-20',status:'已完成',page:2}
 requests=[()=>({data:{openid:'admin'}}),o=>{
   assert.ok(o.url.endsWith('/admin/purchases'))
   assert.deepEqual(o.data,{...filters,pageSize:20})
   assert.equal(o.header['X-Openid'],'admin')
   return {data:{items:[],total:20}}
 },o=>{
   assert.ok(o.url.endsWith('/admin/purchases/a/grades'))
   assert.equal(o.method,'PATCH')
   assert.equal(o.header['X-Openid'],'admin')
   assert.deepEqual(o.data,{version:5,grades:[]})
   return {data:{version:6}}
 }]
 await a.purchases(filters)
 assert.equal((await a.saveGrades('a',5,[])).version,6)
})

test('today is public, date selection and price writes send admin identity',async()=>{
 const a=api(), day='2026-12-20', prices=['21','16','11','8']
 store.set('tdzx:v1:live:openid','admin')
 requests=[()=>({data:{prices:[]}}),()=>({data:{version:0}}),()=>({data:{version:1,prices}})]
 await a.dailyPrices()
 await a.dailyPrices(day)
 await a.savePrices(day,0,prices)
 assert.ok(calls[0].url.endsWith('/purchases/prices/today'))
 assert.equal(calls[0].header['X-Openid'],undefined)
 for(const call of calls.slice(1)){
   assert.ok(call.url.endsWith('/admin/purchases/prices/'+day))
   assert.equal(call.header['X-Openid'],'admin')
 }
 assert.equal(calls[2].method,'PUT')
 assert.deepEqual(calls[2].data,{version:0,prices})
})
