// Pages use this Promise-based service contract. Replace with an HTTP adapter
// when backend APIs are ready; enforce identity, ownership and roles server-side.
const config = require('../config')
if (!config.mock) throw new Error('真实接口尚未配置，请先实现 HTTP 服务适配器')
module.exports = require('./mock')
