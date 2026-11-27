const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// Exige o cabeçalho "Authorization: Bearer <jwt>" e valida o token
module.exports = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new AppError('Token não informado', 401));

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (err) {
    return next(new AppError('Token inválido ou expirado', 401));
  }
};
