require('dotenv').config();
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const routes = require('./routes');
const swaggerSpec = require('./docs/swagger');
const { MEDIA_DIR } = require('./services/imageService');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(express.json({ limit: '20mb' })); // imagens chegam em base64
app.use('/media', express.static(MEDIA_DIR)); // imagens dos produtos
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec)); // documentação Swagger
app.use('/v1', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
