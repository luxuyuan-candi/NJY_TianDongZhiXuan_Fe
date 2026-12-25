const api=require('../../services/index');const schemas=require('../../services/forms');const {run,toast}=require('../../utils/ui');
Page({data:{loading:false,saving:false,error:'',type:'sales',title:'编辑资料',fields:[],form:{images:[],specs:[]},imageMax:9},
 onLoad(q){this.id=q.id;this.setData({type:q.type||'sales'});this.load()},
 load(){return run(this,async()=>{const type=this.data.type;const schema=schemas[type];if(!schema)throw Error('不支持的表单');const me=await api.me();if(type!=='sales'&&me.role==='普通用户')throw Error('此页面需要管理员权限');let fields=JSON.parse(JSON.stringify(schema.fields));if(type==='products'){const categories=await api.list('categories');fields.find(f=>f.key==='category').options=categories.map(c=>c.name)}let form={images:[],specs:[]};fields.forEach(f=>{if(f.type==='select')form[f.key]=f.options[0]||''});if(this.id)form=await api.get(type,this.id,type!=='sales');else if(type==='service')form=await api.service();else if(type==='sales'){form.name=me.name;form.phone=me.phone}else if(type==='products')form.specs=[{name:'',price:'',min:'',stock:''}];if(type==='sales'&&form.status==='已完成')throw Error('已完成信息不可修改');if(type==='lands' && form.directory) {
   for(const field of fields) {
     if(['area','operator','contact','phone'].includes(field.key)) field.required=false
     if(field.key==='area') Object.assign(field,{type:'text',label:'种植面积说明（含单位）'})
   }
 }
 this.setData({fields,form,title:schema.title,imageMax:type==='articles'||type==='experts'?1:9});wx.setNavigationBarTitle({title:this.id?'编辑'+schema.title:schema.title})})},
 input(e){this.setData({['form.'+e.currentTarget.dataset.key]:e.detail.value})},
 select(e){const key=e.currentTarget.dataset.key;const field=this.data.fields.find(f=>f.key===key);this.setData({['form.'+key]:field.options[Number(e.detail.value)]})},
 region(e){this.setData({'form.region':e.detail.value})},date(e){this.setData({'form.supplyDate':e.detail.value})},images(e){this.setData({['form.'+(e.currentTarget.dataset.key||'images')]:e.detail.value})},
 specInput(e){this.setData({['form.specs['+e.currentTarget.dataset.index+'].'+e.currentTarget.dataset.key]:e.detail.value})},
 addSpec(){this.setData({'form.specs':this.data.form.specs.concat({name:'',price:'',min:'',stock:''})})},removeSpec(e){this.setData({'form.specs':this.data.form.specs.filter((_,i)=>i!==Number(e.currentTarget.dataset.index))})},
 save(){return run(this,async()=>{const form=JSON.parse(JSON.stringify(this.data.form));Object.keys(form).forEach(k=>{if(typeof form[k]==='string')form[k]=form[k].trim()});for(const f of this.data.fields){if(!f.required)continue;const v=form[f.key];if(v===undefined||v===null||v===''||(Array.isArray(v)&&!v.length))throw Error('请填写'+f.label)}if(this.data.type==='service')await api.saveService(form);else await api.save(this.data.type,form);toast('保存成功');wx.navigateBack()},'saving')}
})