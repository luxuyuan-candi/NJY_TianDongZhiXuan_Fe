const config = require('../config')
module.exports = config.mock ? require('./mock') : require('./jin').adapt(require('./http'))
