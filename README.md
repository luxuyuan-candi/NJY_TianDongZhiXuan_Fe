# 天冬智选微信小程序前端

原生微信小程序，19 个页面。当前 config.js 中 mock=false，数据连接到 https://www.njwjxy.cn:30443/tiandong/api，购物车仍在当前设备本地保存。

## 运行与上传

微信开发者工具导入当前目录，使用项目 AppID 即可编译；不需要构建 npm。实际微信身份通过 wx.login 与后端交换 OpenID，无账号密码登录。管理员入口根据后端保存的角色显示，不使用演示身份切换。真实密钥不放在小程序中。

图片统一上传后端文件服务，记录使用 fileId，页面使用公开 URL。病虫智诊提交返回任务，前台轮询状态，退出后继续后台执行；失败可重新诊断，排队和识别中不能删除。

## 主要目录

services/http.js 是真实服务适配器；services/mock.js 仅用于明确切换 mock=true 的本地开发和自动测试，不在真实接口失败时自动回退为模拟数据。

assets 保存静态宣传插画与短片；商品、土地、资讯、专家和客服数据由后端管理。初始商品内容为可编辑示例，真实联系电话需要管理员配置。

## 验证

运行 node scripts/check.js 和 node --test tests/*.test.js。测试涵盖页面业务、模拟服务和真实 HTTP 适配器契约。微信 request/uploadFile/downloadFile 域名需在微信平台配置 www.njwjxy.cn，并在真机验证端口和证书。

发布上传通过微信开发者工具登录态执行，上传开发版本不等同于提交审核或正式发布。代码目录不包含 AppSecret、AI Key 或服务器密码。
