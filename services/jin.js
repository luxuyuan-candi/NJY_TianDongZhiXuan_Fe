// Only the UI uses jin. Keep the API, cached cart and retry signatures in their original units.
function hundredths(value) {
  const raw = String(value).trim()
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) throw Error('重量最多两位小数')
  const n = Math.round(Number(raw)*100)
  if (!Number.isSafeInteger(n)) throw Error('重量超出范围')
  return n
}
function jin(value) { return (hundredths(value)*2/100).toFixed(2) }
function kg(value) {
  const n = hundredths(value)
  if (n%2) throw Error('重量请按 0.02 斤的倍数填写')
  return (n/200).toFixed(2)
}
function displayPrice(value) {
  if (value==='--') return value
  const n = hundredths(value)
  return (n/200).toFixed(n%2 ? 3 : 2)
}
function apiPrice(value) {
  const raw = String(value).trim()
  if (!/^\d+(?:\.\d{1,2}5?)?$/.test(raw)) throw Error('单价请按 0.005 元/斤的倍数填写')
  const n = Math.round(Number(raw)*200)
  if (!Number.isSafeInteger(n)) throw Error('单价超出范围')
  return (n/100).toFixed(2)
}
function spec(row, write) {
  const weight = write ? kg : jin
  return {...row,min:weight(row.min),stock:weight(row.stock),price:(write?apiPrice:displayPrice)(row.price)}
}
function grade(row, write=false) {
  return {...row,weight:(write?kg:jin)(row.weight),price:(write?apiPrice:displayPrice)(row.price)}
}
function record(type,row,write=false) {
  if (!row) return row
  if (type==='products') return {...row,specs:row.specs.map(s=>spec(s,write))}
  if (type!=='sales') return row
  const item = row.weight===undefined ? {...row} : grade(row,write)
  for (const key of ['grades','ownerGrades']) {
    if (item[key]) item[key]=item[key].map(g=>grade(g,write))
  }
  return item
}
function order(row) {
  return {...row,items:row.items.map(i=>({...i,quantity:jin(i.quantity),price:displayPrice(i.price)}))}
}
function quote(row) { return {...row,prices:row.prices.map(displayPrice)} }
function adapt(api) {
  return {...api,
    async list(type,...args) {return (await api.list(type,...args)).map(r=>record(type,r))},
    async get(type,...args) {return record(type,await api.get(type,...args))},
    async save(type,form) {return record(type,await api.save(type,record(type,form,true)))},
    async purchases(filter) {
      const page=await api.purchases(filter)
      return {...page,items:page.items.map(r=>record('sales',r))}
    },
    async saveGrades(id,version,rows) {
      return record('sales',await api.saveGrades(id,version,rows.map(g=>grade(g,true))))
    },
    async dailyPrices(day) {return quote(await api.dailyPrices(day))},
    async savePrices(day,version,prices) {return quote(await api.savePrices(day,version,prices.map(apiPrice)))},
    async cart() {
      return (await api.cart()).map(r=>({...spec(r,false),quantity:jin(r.quantity),storedQuantity:r.quantity}))
    },
    async addCart(id,specId,q) {return api.addCart(id,specId,String(Number(kg(q))))},
    async changeCart(id,patch) {
      return api.changeCart(id,patch.quantity===undefined ? patch : {...patch,quantity:String(Number(kg(patch.quantity)))})
    },
    async submitOrder(rows) {
      const items=rows.filter(r=>r.valid && r.checked).map(r=>({
        ...r,quantity:r.storedQuantity!==undefined && jin(r.storedQuantity)===r.quantity ? r.storedQuantity : kg(r.quantity),
        price:apiPrice(r.price)
      }))
      return order(await api.submitOrder(items))
    },
    async orders(page) {
      const result=await api.orders(page)
      return {...result,items:result.items.map(order)}
    }
  }
}
function minimumPrice(specs) {
  const price=Math.min(...specs.map(s=>Number(s.price)))
  return price.toFixed(Math.round(price*1000)%10 ? 3 : 2)
}
module.exports={adapt,minimumPrice}
