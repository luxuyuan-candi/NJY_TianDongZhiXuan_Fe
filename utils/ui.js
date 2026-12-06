function toast(title) { wx.showToast({ title, icon: 'none' }) }
function confirm(content) { return new Promise(resolve => wx.showModal({ title: '请确认', content, confirmColor: '#264D37', success: r => resolve(r.confirm), fail: () => resolve(false) })) }
async function run(page, task, key = 'loading') {
  if (page.data[key]) return
  page.setData({ [key]: true, error: '' })
  try { return await task() } catch (err) { page.setData({ error: err.message || '操作失败，请重试' }); toast(err.message || '操作失败，请重试') }
  finally { page.setData({ [key]: false }) }
}
function go(url) { wx.navigateTo({ url }) }
function contact(phone) { if (!phone) return toast('联系电话尚未配置'); wx.makePhoneCall({ phoneNumber: phone, fail: () => toast('未拨打电话') }) }
function copy(value) { if (!value) return toast('微信号尚未配置'); wx.setClipboardData({ data: value, fail: () => toast('复制失败，请重试') }) }
function date() { return new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 19).replace('T', ' ') }
function persistImage(path) {
  if (!path || path.startsWith('/assets/') || !/^(wxfile:|https?:\/\/tmp)/.test(path)) return Promise.resolve(path)
  return new Promise((resolve, reject) => wx.getFileSystemManager().saveFile({ tempFilePath: path, success: r => resolve(r.savedFilePath), fail: () => reject(new Error('图片保存失败，请重新选择')) }))
}
module.exports = { toast, confirm, run, go, contact, copy, date, persistImage }
