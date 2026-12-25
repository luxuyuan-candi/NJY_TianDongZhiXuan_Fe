const api = require('../../services/index')
const {run, go, confirm, toast, contact, copy} = require('../../utils/ui')
const purchase = require('../../services/purchase')

Page({
  data: {loading:false,saving:false,error:'',item:null,isOwner:false,management:false,
    editing:false,graded:false,qr:null,qrState:'',recorder:'',summary:null,gradeError:'',conflict:false},
  onLoad(q) { this.setData({id:q.id,management:q.manage==='1'}) },
  onShow() {
    // Returning from preview or clipboard must not discard unsaved weights.
    if (!this.data.editing && !this.data.qr) return this.load()
  },
  showItem(item) {
    const grades = this.data.management ? item.grades : item.ownerGrades
    const graded = !!grades?.length
    const source = item.batchSource
    const changed = source && (['name','address','supplyDate','category'].some(k=>source[k]!==item[k])
      || source.region.join('')!==item.region.join(''))
    const recorder = graded
      ? (item.enteredBy || '历史未记录')
      : (item.pendingEnteredBy || this.currentAdmin)
    this.setData({item,graded,qr:null,qrState:'',recorder:this.data.management ? recorder : '',sourceChanged:!!changed,editing:false,gradeError:'',conflict:false,
      summary:purchase.calculate(purchase.initial(grades))})
  },
  load() {
    return run(this,async()=>{
      const item = await api.get('sales',this.data.id,this.data.management)
      const me = await api.me()
      this.currentAdmin = (me.name || '').trim() || me.role || '当前管理员'
      this.setData({isOwner:item.owner===me.id})
      this.showItem(item)
    })
  },
  edit() { go('/pages/editor/index?type=sales&id='+this.data.id) },
  editGrades() {
    if (this.data.management && this.data.item.status!=='已撤回' && !this.data.saving)
      this.setData({editing:true,gradeError:''})
  },
  cancelGrades() { if (!this.data.saving) this.showItem(this.data.item) },
  inputGrade(e) {
    if (this.data.saving || !this.data.editing) return
    const {index,field} = e.currentTarget.dataset
    const rows = this.data.summary.lines.slice()
    rows[index] = {...rows[index],[field]:e.detail.value}
    this.setData({summary:purchase.calculate(rows),gradeError:''})
  },
  async saveGrades() {
    const {saving,editing,summary,item,graded,conflict} = this.data
    if (!editing || saving || conflict) return
    if (summary.error) return this.setData({gradeError:summary.error})
    this.setData({saving:true,gradeError:''})
    try {
      const message = graded ? '修改后沿用原批号和二维码。' : '保存后生成四级批号和专属二维码。'
      if (!await confirm('实收 '+summary.weight+' 公斤，合计 ¥'+summary.total+'。'+message)) return
      const data = await api.saveGrades(item.id,item.version,purchase.payload(summary.lines))
      this.showItem({...item,...data})
      toast(graded ? '分级已更新' : '分级已保存，批号已生成')
    } catch(e) {
      this.setData({gradeError:e.message || '保存失败，请重试',conflict:['VERSION_CONFLICT','STATE_CONFLICT'].includes(e.code)})
    } finally { this.setData({saving:false}) }
  },
  openQr(e) {
    const {management,item,editing,summary} = this.data
    if (!management || editing || item.status === '已撤回') return
    const line = summary.lines[e.currentTarget.dataset.index]
    if (!line?.qrUrl) return
    const {batchNo,grade,weight,qrUrl} = line
    this.setData({qr:{batchNo,grade,weight,qrUrl},qrState:'loading'})
  },
  qrResult(e) {
    if (this.data.qr?.batchNo === e.currentTarget.dataset.number)
      this.setData({qrState:e.type === 'load' ? 'ready' : 'error'})
  },
  retryQr() { this.setData({qrState:'loading'}) },
  previewQr() {
    const {qr,qrState} = this.data
    if (qr && qrState === 'ready') wx.previewImage({current:qr.qrUrl,urls:[qr.qrUrl]})
  },
  closeQr() { this.setData({qr:null,qrState:''}) },
  stopTap() {},
  copyBatch(e) { copy(e.currentTarget.dataset.number) },
  async change(e) {
    if (this.data.editing || this.data.saving) return
    const status=e.currentTarget.dataset.status
    if (!await confirm(status==='已撤回'?'确定撤回这条出售信息？':'确定将状态更新为“'+status+'”？')) return
    return run(this,async()=>{
      await api.saleStatus(this.data.id,status)
      this.showItem(await api.get('sales',this.data.id,this.data.management))
      toast('状态已更新')
    },'saving')
  },
  call() { contact(this.data.item.phone) },
  preview(e) { wx.previewImage({current:e.currentTarget.dataset.src,urls:this.data.item.images}) }
})
