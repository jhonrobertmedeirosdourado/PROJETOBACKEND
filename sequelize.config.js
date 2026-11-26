const path = require('path');

// Opções do sequelize-cli (usadas via --options-path nos scripts do package.json).
// Arquivo sem ponto no nome para aparecer normalmente no GitHub e no explorador de arquivos.
// Indica onde ficam config, models e migrations
module.exports = {
  config: path.resolve('src', 'config', 'config.js'),
  'models-path': path.resolve('src', 'models'),
  'migrations-path': path.resolve('src', 'database', 'migrations'),
  'seeders-path': path.resolve('src', 'database', 'seeders'),
};
