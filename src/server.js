require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./models');

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await sequelize.authenticate();
    console.log('Conectado ao MySQL');
    app.listen(PORT, () => console.log(`API rodando em http://localhost:${PORT} | Docs: http://localhost:${PORT}/api-docs`));
  } catch (err) {
    console.error('Falha ao conectar no banco:', err.message);
    process.exit(1);
  }
})();
