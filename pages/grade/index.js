const syncTab = require('../../utils/tab')
const api = require('../../services/index')
const { toast, go } = require('../../utils/ui')

Page({
  onShow(){syncTab(this)},
  data: { image:'', saving:false, error:'' },
  choose(e) {
    if (this.data.saving) return
    wx.chooseMedia({
      count:1, mediaType:['image'], sourceType:[e.currentTarget.dataset.source],
      sizeType:['original'],
      success: res => {
        const file = res.tempFiles[0]
        if (file.size > 10*1024*1024) return toast('请使用 10 MB 以内的照片')
        this.setData({image:file.tempFilePath,error:''})
      },
      fail: err => { if (!/cancel/.test(err.errMsg)) toast('请选择图片或检查相机权限') }
    })
  },
  preview() { wx.previewImage({urls:[this.data.image]}) },
  history() { go('/pages/grade-history/index') },
  async submit() {
    if (this.data.saving || !this.data.image) return
    this.setData({saving:true,error:''})
    try {
      const task = await api.grade(this.data.image)
      this.setData({image:''})
      go('/pages/result/index?grade=1&id='+task.id)
    } catch (e) {
      this.setData({error:e.message || '上传失败，请重试'})
    } finally { this.setData({saving:false}) }
  }
})
