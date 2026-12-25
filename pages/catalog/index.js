const api=require('../../services/index'); const {run,go}=require('../../utils/ui');
const titles={products:'买天冬',lands:'种植基地',articles:'天冬资讯',experts:'专家咨询'};
Page({data:{loading:false,error:'',type:'products',title:'买天冬',rows:[],visible:[],keyword:'',category:'全部',categories:[]},
 onLoad(q){this.setData({type:titles[q.type]?q.type:'products'});this.setData({title:titles[this.data.type]});wx.setNavigationBarTitle({title:this.data.title})},onShow(){this.load()},
 load(){return run(this,async()=>{let rows=await api.list(this.data.type);if(this.data.type==='products')rows=rows.map(p=>Object.assign(p,{priceLabel:Math.min(...p.specs.map(s=>Number(s.price))).toFixed(2)}));const categories=this.data.type==='products'?['全部',...(await api.list('categories')).map(c=>c.name)]:[];this.setData({rows,categories});this.filter()})},
 input(e){this.setData({keyword:e.detail.value});this.filter()}, choose(e){this.setData({category:e.currentTarget.dataset.name});this.filter()},
 filter(){const q=this.data.keyword.trim().toLowerCase();this.setData({visible:this.data.rows.filter(r=>(this.data.category==='全部'||r.category===this.data.category)&&[r.name,r.operator,r.contact,r.origin,r.specialty,r.summary,(r.region||[]).join('')].join(' ').toLowerCase().includes(q))})},
 open(e){go('/pages/detail/index?type='+this.data.type+'&id='+e.detail.id)}
})