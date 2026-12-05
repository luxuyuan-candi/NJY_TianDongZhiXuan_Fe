const { toast, persistImage } = require('../../utils/ui')
Component({ properties: { value: { type: Array, value: [] }, max: { type: Number, value: 9 }, disabled: Boolean }, data: { uploading: false }, methods: {
 async choose() {
  if (this.data.disabled || this.data.uploading || this.data.value.length >= this.data.max) return
  this.setData({ uploading: true })
  try {
   const result = await new Promise((resolve, reject) => wx.chooseMedia({ count: this.data.max - this.data.value.length, mediaType: ['image'], sourceType: ['album', 'camera'], success: resolve, fail: reject }))
   const files = await Promise.all(result.tempFiles.map(f => persistImage(f.tempFilePath)))
   this.triggerEvent('change', { value: this.data.value.concat(files).slice(0, this.data.max) })
  } catch (err) { if (!/cancel/.test(err.errMsg || '')) toast(err.message || '未能选择图片，请重试') }
  finally { this.setData({ uploading: false }) }
 },
 remove(e) { if (this.data.disabled || this.data.uploading) return; this.triggerEvent('change', { value: this.data.value.filter((_, i) => i !== Number(e.currentTarget.dataset.index)) }) },
 preview(e) { wx.previewImage({ current: e.currentTarget.dataset.src, urls: this.data.value }) }
} })
