const request = require('supertest');
const app = require('../src/app');

// Cenários que respondem antes de consultar o banco (não precisam do MySQL)
describe('rotas - autenticação e validação', () => {
  test.each([
    ['post', '/v1/category'],
    ['put', '/v1/category/1'],
    ['delete', '/v1/category/1'],
    ['post', '/v1/product'],
    ['put', '/v1/product/1'],
    ['delete', '/v1/product/1'],
    ['put', '/v1/user/1'],
    ['delete', '/v1/user/1'],
  ])('%s %s sem token -> 401', async (method, url) => {
    const res = await request(app)[method](url).send({});
    expect(res.status).toBe(401);
  });

  test('POST /v1/user com senhas diferentes -> 400', async () => {
    const res = await request(app).post('/v1/user').send({
      firstname: 'Ana', surname: 'Lima', email: 'ana@mail.com', password: '123', confirmPassword: '456',
    });
    expect(res.status).toBe(400);
  });

  test('POST /v1/user/token sem dados -> 400', async () => {
    const res = await request(app).post('/v1/user/token').send({});
    expect(res.status).toBe(400);
  });

  test('GET /v1/category/search com limit inválido -> 400', async () => {
    const res = await request(app).get('/v1/category/search?limit=abc');
    expect(res.status).toBe(400);
  });

  test('GET /v1/product/search com price-range inválido -> 400', async () => {
    const res = await request(app).get('/v1/product/search?price-range=abc');
    expect(res.status).toBe(400);
  });

  test('JSON malformado -> 400', async () => {
    const res = await request(app).post('/v1/user').set('Content-Type', 'application/json').send('{ invalido');
    expect(res.status).toBe(400);
  });

  test('rota inexistente -> 404', async () => {
    const res = await request(app).get('/v1/nada');
    expect(res.status).toBe(404);
  });
});
