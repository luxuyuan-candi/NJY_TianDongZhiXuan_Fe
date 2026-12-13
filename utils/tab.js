function syncTab(page) {
  const bar = page.getTabBar && page.getTabBar()
  if (bar && page.route !== bar.data.current) bar.setData({current:page.route})
}
module.exports = syncTab
