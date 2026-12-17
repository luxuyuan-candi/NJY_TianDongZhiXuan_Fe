const api=require('../../services/index');const {run,go,toast}=require('../../utils/ui');
const defectNames = {irregular:'异形', broken:'断根', both:'异形且断根'}
function withMeasurements(item) {
  if (!item || !item.measurements) return item
  const readings = item.measurements.map((row,index) => {
    const cm = row.diameterCm
    const fourth = row.grade === '4'
    const valid = row.grade !== '×' && typeof cm === 'number' && Number.isFinite(cm)
    // Stored images from earlier releases have only a centimetre reading.
    const mm = Number.isInteger(row.diameterMm) ? row.diameterMm : Math.round(cm * 10)
    const prefix = mm===10 && row.grade==='3' ? '<' : mm===15 && row.grade==='1' ? '>' : ''
    return {
      number:index+1,
      label:row.grade === '×' ? '非鲜天冬' : row.grade+' 级',
      reason:fourth ? (defectNames[row.defect] || '异形或断根') : '',
      diameter:valid ? prefix+(mm/10).toFixed(1)+' 厘米' : '—',
      near:valid && !fourth && (Math.abs(cm-1)<=.100001 || Math.abs(cm-1.5)<=.100001)
    }
  })
  const hasGrade4 = !!(item.counts && item.counts['4'] != null)
  return {...item,readings,hasGrade4}
}
Page({data:{loading:false,saving:false,error:'',item:null,pollError:''},onLoad(q){
   this.id=q.id
   if(q.grade==='1'){
     this.setData({grading:true})
     wx.setNavigationBarTitle({title:'辨别结果'})
   }
 },
 showPhoto(e){
   const item=this.data.item
   const urls=[item.resultImage,item.images[0]].filter(Boolean)
   wx.previewImage({urls,current:e.currentTarget.dataset.src})
 },
 retake(){wx.switchTab({url:'/pages/grade/index'})},onShow(){this.active=true;this.refresh()},onHide(){this.active=false;clearTimeout(this.timer)},onUnload(){this.active=false;clearTimeout(this.timer)},
 async refresh(){clearTimeout(this.timer);if(!this.data.item)return this.load();try{const item=await api.get('diagnoses',this.id);this.setData({item:withMeasurements(item),pollError:''});this.schedule(item)}catch(e){this.setData({pollError:'状态查询失败，正在重试'});if(this.active)this.timer=setTimeout(()=>this.refresh(),10000)}},
 load(){return run(this,async()=>{const item=await api.get('diagnoses',this.id);this.setData({item:withMeasurements(item)});this.schedule(item)})},schedule(item){if(this.active&&['QUEUED','RUNNING'].includes(item.status))this.timer=setTimeout(()=>this.refresh(),3000)},
 retry(){return run(this,async()=>{const item=await api.retryDiagnosis(this.id);wx.redirectTo({url:'/pages/result/index?id='+item.id+(this.data.grading?'&grade=1':'')})},'saving')},experts(){go('/pages/catalog/index?type=experts')},preview(e){wx.previewImage({current:e.currentTarget.dataset.src,urls:this.data.item.images})}
})