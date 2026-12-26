const test = require('node:test')
const assert = require('node:assert/strict')
const {adapt,minimumPrice} = require('../services/jin')
const {calculate,payload} = require('../services/purchase')

test('cart retains old quantities and prices on submit, steps by one jin',async()=>{
  const stored={min:'1.00',stock:'15.00',quantity:'2.5',price:'12.01',amount:'30.03',valid:true,checked:true}
  const api=adapt({
    cart:async()=>[stored],
    addCart:async(id,s,q)=>assert.equal(q,'0.5'),
    changeCart:async(id,p)=>assert.equal(p.quantity,'3'),
    submitOrder:async rows=>{
      assert.equal(rows[0].quantity,'2.5')
      assert.equal(rows[0].price,'12.01')
      return {items:rows,total:'30.03'}
    },
    orders:async()=>({items:[{items:[stored],total:'30.03'}]})
  })
  const [r]=await api.cart()
  assert.deepEqual([r.min,r.stock,r.price,r.quantity,r.amount],['2.00','30.00','6.005','5.00','30.03'])
  await api.addCart('p','s','1')
  await api.changeCart('r',{quantity:'6'})
  assert.equal((await api.submitOrder([r])).items[0].quantity,'5.00')
  assert.equal((await api.orders()).items[0].items[0].price,'6.005')
})

test('sale, owner and grade details round trip including half-cent price',async()=>{
  const grade={weight:'17.23',price:'12.01',grade:1}
  const sale={...grade,ownerGrades:[grade],grades:[grade]}
  const api=adapt({
    get:async()=>sale, purchases:async()=>({items:[sale]}),
    save:async(t,r)=>{assert.deepEqual(r,sale);return r},
    saveGrades:async(id,v,rows)=>{assert.deepEqual(rows,[grade]);return {grades:rows}}
  })
  const shown=await api.get('sales','id')
  assert.equal(shown.ownerGrades[0].weight,'34.46')
  assert.equal(shown.price,'6.005')
  assert.deepEqual((await api.purchases()).items[0],shown)
  await api.save('sales',shown)
  assert.equal(calculate(shown.grades).total,'206.93')
  assert.deepEqual((await api.saveGrades('id',1,payload(shown.grades))).grades,shown.grades)
  await assert.rejects(api.save('sales',{weight:'0.01',price:'1'}),/0.02/)
})

test('catalog and four daily prices round trip without rounding half cents',async()=>{
  const product={specs:[{price:'19.81',min:'1.50',stock:'100.00'}]}
  const quote={prices:['20.00','15.01','12.00','8.00']}
  const api=adapt({
    list:async()=>[product],
    save:async(t,r)=>{assert.deepEqual(r,product);return r},
    dailyPrices:async()=>quote,
    savePrices:async(d,v,prices)=>{assert.deepEqual(prices,quote.prices);return {prices}}
  })
  const [p]=await api.list('products')
  assert.equal(minimumPrice(p.specs),'9.905')
  await api.save('products',p)
  const q=await api.dailyPrices()
  assert.deepEqual(q.prices,['10.00','7.505','6.00','4.00'])
  assert.deepEqual(await api.savePrices('day',1,q.prices),q)
})
