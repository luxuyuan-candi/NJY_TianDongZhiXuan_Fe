# 天冬智选微信小程序前端

原生微信小程序，1.0.11 注册 23 条路由（含仅 mock 启用的演示页）。当前 config.js 中 mock=false，数据连接到 https://www.njwjxy.cn:30443/tiandong/api，购物车仍在当前设备本地保存。

## 运行与上传

微信开发者工具导入当前目录，使用项目 AppID 即可编译；不需要构建 npm。实际微信身份通过 wx.login 与后端交换 OpenID，无账号密码登录。管理员入口根据后端保存的角色显示，不使用演示身份切换。真实密钥不放在小程序中。

图片统一上传后端文件服务，记录使用 fileId，页面使用公开 URL。病虫智诊提交返回任务，前台轮询状态，退出后继续后台执行；失败可重新诊断，排队和识别中不能删除。

## 主要目录

services/http.js 是真实服务适配器；services/mock.js 仅用于明确切换 mock=true 的本地开发和自动测试，不在真实接口失败时自动回退为模拟数据。

assets 保存静态宣传插画与短片；商品、土地、资讯、专家和客服数据由后端管理。初始商品内容为可编辑示例，真实联系电话需要管理员配置。

## 验证

运行 node scripts/check.js 和 node --test tests/*.test.js。测试涵盖页面业务、模拟服务和真实 HTTP 适配器契约。微信 request/uploadFile/downloadFile 域名需在微信平台配置 www.njwjxy.cn，并在真机验证端口和证书。

发布上传通过微信开发者工具登录态执行，上传开发版本不等同于提交审核或正式发布。代码目录不包含 AppSecret、AI Key 或服务器密码。

## 界面视觉（2026-12-06）

采用清爽现代的草本品牌：森林绿 #184D38、交互绿 #226E50、浅叶绿 #E2EFE5、雾白 #F4F7F6、白 #FFFFFF、正文 #203C33。中文使用平台系统无衬线字族；标题 40–48rpx、正文 26–28rpx，价格使用无衬线数字。页面采用 32rpx 边距，商品双列、信息卡片分层、明确的主次按钮。

首页结构：品牌与搜索 → 天冬植物主视觉 → 买卖双入口 → 土地/智诊/专家服务 → 产品 → 资讯。去除装饰性英文眉题，主视觉使用原创天冬植物插画，布局将买卖需求放在种植辅助入口之前。我的、客服、智诊使用同一视觉系统；表单、购物车、管理列表共享 styles/common.wxss。保留现有 API 与权限逻辑。

使用经审查的 [Anthropic frontend-design 技能](https://github.com/anthropics/skills/tree/main/skills/frontend-design) 指导视觉改造；本地已安装。插画源码 scripts/brand-assets.js，通过 node scripts/brand-assets.js 可重新生成 assets/botanical.png。不依赖远程字体、组件库或图片服务。

首页新素材由内置 image_gen 生成：assets/hero-generated-v2.jpg，以及 icon-land/scan/expert-generated-v2.png。精确提示词保存在 scripts/imagegen-prompts.json，生成后压缩为本地素材并保留图标 alpha。商品详情与购物车共用 components/quantity-stepper；不再直接输入数量，按 1 公斤加减，以整数百分之一公斤计算并限制起订量/库存，边界按钮禁用。

商品、资讯与咨询样例的新配图原件位于 scripts/generated-samples，已上传独立 MinIO 文件并更新线上样例和本地 mock 种子引用。此目录随 scripts 被排除出小程序代码包，页面通过文件服务公开 URL 加载，避免增加主包体积。新图为生成的演示素材，旧引用备份保存在工作区私密运维目录。

商品详情中的“购物车”按钮打开底部浮层，不跳转页面。浮层使用同一购物车服务与数量组件，支持勾选、数量加减、库存校验、确认删除及参考金额刷新，关闭后留在当前商品；底部导航仍可进入完整购物车。浮层错误独立展示，不覆盖商品详情。

商品详情“客服”按钮同样打开底部浮层，读取当前客服电话、微信与服务时间，支持拨打与复制，缺少联系方式时按钮禁用；与购物车浮层互斥显示，关闭后保留当前商品。

## 1.0.11 功能与文档

首页、客服、智能辨别、购物车、我的构成五项导航。中央辨别按钮上浮并区分选中态。购物车提交选中项生成只读订单快照，支持历史与详情，线下处理。我的提供订单、出售、诊断、辨别四个统计入口。病虫智诊与鲜天冬分级共用异步任务系统，分别保存历史。分级按 2 厘米尺校准，返回标注图、等级数量和逐根直径，临界值建议实测。

每次功能变更同步维护工作区“设计/设计文档/README.md”所列相关文档，并检查代码与文档一致性。

[设计文档索引与版本记录](https://github.com/luxuyuan-candi/NJY_TianDongZhiXuan_Be/blob/main/docs/README.md)
