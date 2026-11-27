const SEQUELIZE_CLIENT_ERRORS = [
  'SequelizeValidationError',
  'SequelizeUniqueConstraintError',
  'SequelizeForeignKeyConstraintError',
];

// 404 para rotas inexistentes
const notFound = (req, res) => res.status(404).json({ message: 'Rota não encontrada' });

// Tratamento centralizado de erros -> status HTTP correto
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'JSON inválido' });
  if (err.type === 'entity.too.large') return res.status(400).json({ message: 'Corpo da requisição muito grande' });
  if (SEQUELIZE_CLIENT_ERRORS.includes(err.name)) {
    return res.status(400).json({ message: 'Dados inválidos ou referência inexistente' });
  }

  const status = err.status || 500;
  if (status === 500) console.error(err);
  return res.status(status).json({ message: status === 500 ? 'Erro interno do servidor' : err.message });
};

module.exports = { notFound, errorHandler };
