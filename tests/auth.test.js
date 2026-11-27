const jwt = require('jsonwebtoken');
const auth = require('../src/middleware/auth');

const run = (authorization) => {
  const next = jest.fn();
  const req = { headers: authorization ? { authorization } : {} };
  auth(req, {}, next);
  return { req, next };
};

describe('middleware de autenticação', () => {
  test('sem cabeçalho -> 401', () => {
    expect(run().next.mock.calls[0][0].status).toBe(401);
  });

  test('token inválido -> 401', () => {
    expect(run('Bearer invalido').next.mock.calls[0][0].status).toBe(401);
  });

  test('token válido libera a requisição', () => {
    const token = jwt.sign({ id: 1 }, process.env.JWT_SECRET);
    const { req, next } = run(`Bearer ${token}`);
    expect(next).toHaveBeenCalledWith();
    expect(req.user.id).toBe(1);
  });
});
