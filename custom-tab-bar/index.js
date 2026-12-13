const tabs = [
  {
    "pagePath": "pages/index/index",
    "text": "首页",
    "iconPath": "assets/tab-home.png",
    "selectedIconPath": "assets/tab-home-active.png"
  },
  {
    "pagePath": "pages/service/index",
    "text": "客服",
    "iconPath": "assets/tab-service.png",
    "selectedIconPath": "assets/tab-service-active.png"
  },
  {
    "pagePath": "pages/grade/index",
    "text": "智能辨别",
    "iconPath": "assets/tab-grade.png",
    "selectedIconPath": "assets/tab-grade-active.png"
  },
  {
    "pagePath": "pages/cart/index",
    "text": "购物车",
    "iconPath": "assets/tab-cart.png",
    "selectedIconPath": "assets/tab-cart-active.png"
  },
  {
    "pagePath": "pages/profile/index",
    "text": "我的",
    "iconPath": "assets/tab-user.png",
    "selectedIconPath": "assets/tab-user-active.png"
  }
]

Component({
  data: { tabs, current: '' },
  methods: {
    select(e) {
      const path = e.currentTarget.dataset.path
      if (path === this.data.current || this.switching) return
      this.switching = true
      wx.switchTab({
        url: '/' + path,
        complete: () => { this.switching = false }
      })
    }
  }
})
