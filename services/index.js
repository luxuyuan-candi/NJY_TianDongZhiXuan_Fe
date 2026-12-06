const config = require('../config')
module.exports = config.mock ? require('./mock') : require('./http')
