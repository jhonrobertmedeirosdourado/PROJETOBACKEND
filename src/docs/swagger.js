// Documentação OpenAPI 3 da API (servida em /api-docs)
const json = (ref) => ({ 'application/json': { schema: { $ref: `#/components/schemas/${ref}` } } });
const body = (ref) => ({ required: true, content: json(ref) });
const errRes = (description) => ({ description, content: json('Error') });
const R400 = errRes('Dados inválidos');
const R401 = errRes('Token ausente ou inválido');
const R404 = errRes('Recurso não encontrado');
const secured = [{ bearerAuth: [] }];
const id = { name: 'id', in: 'path', required: true, schema: { type: 'integer' } };
const q = (name, description, type = 'string') => ({ name, in: 'query', description, schema: { type } });

const paging = [
  q('limit', 'Itens por página (padrão 12; -1 retorna tudo)', 'integer'),
  q('page', 'Página (padrão 1)', 'integer'),
  q('fields', 'Campos a retornar, separados por vírgula'),
];

module.exports = {
  openapi: '3.0.3',
  info: { title: 'Projeto Back-end - API', version: '1.0.0', description: 'API REST de e-commerce com JWT.' },
  servers: [{ url: '/' }],
  tags: [{ name: 'Users' }, { name: 'Categories' }, { name: 'Products' }],
  paths: {
    '/v1/user/token': {
      post: {
        tags: ['Users'], summary: 'Gera o token JWT', requestBody: body('Login'),
        responses: { 200: { description: 'Token gerado', content: json('Token') }, 400: R400 },
      },
    },
    '/v1/user': {
      post: {
        tags: ['Users'], summary: 'Cadastra usuário', requestBody: body('UserCreate'),
        responses: { 201: { description: 'Criado', content: json('User') }, 400: R400 },
      },
    },
    '/v1/user/{id}': {
      get: {
        tags: ['Users'], summary: 'Busca usuário por ID', parameters: [id],
        responses: { 200: { description: 'OK', content: json('User') }, 404: R404 },
      },
      put: {
        tags: ['Users'], summary: 'Atualiza usuário', security: secured, parameters: [id], requestBody: body('UserUpdate'),
        responses: { 204: { description: 'Atualizado' }, 400: R400, 401: R401, 404: R404 },
      },
      delete: {
        tags: ['Users'], summary: 'Remove usuário', security: secured, parameters: [id],
        responses: { 204: { description: 'Removido' }, 401: R401, 404: R404 },
      },
    },
    '/v1/category/search': {
      get: {
        tags: ['Categories'], summary: 'Lista categorias',
        parameters: [...paging, q('use_in_menu', 'Filtra categorias exibidas no menu', 'boolean')],
        responses: { 200: { description: 'OK', content: json('CategoryList') }, 400: R400 },
      },
    },
    '/v1/category': {
      post: {
        tags: ['Categories'], summary: 'Cria categoria', security: secured, requestBody: body('Category'),
        responses: { 201: { description: 'Criada', content: json('Category') }, 400: R400, 401: R401 },
      },
    },
    '/v1/category/{id}': {
      get: {
        tags: ['Categories'], summary: 'Busca categoria por ID', parameters: [id],
        responses: { 200: { description: 'OK', content: json('Category') }, 404: R404 },
      },
      put: {
        tags: ['Categories'], summary: 'Atualiza categoria', security: secured, parameters: [id], requestBody: body('Category'),
        responses: { 204: { description: 'Atualizada' }, 400: R400, 401: R401, 404: R404 },
      },
      delete: {
        tags: ['Categories'], summary: 'Remove categoria', security: secured, parameters: [id],
        responses: { 204: { description: 'Removida' }, 401: R401, 404: R404 },
      },
    },
    '/v1/product/search': {
      get: {
        tags: ['Products'], summary: 'Lista produtos com filtros',
        parameters: [
          ...paging,
          q('match', 'Termo buscado no nome ou na descrição'),
          q('category_ids', 'IDs de categorias separados por vírgula (ex.: 15,24)'),
          q('price-range', 'Faixa de preço min-max (ex.: 100-200)'),
          q('option[45]', 'Valores da opção de id 45 (ex.: GG,PP)'),
        ],
        responses: { 200: { description: 'OK', content: json('ProductList') }, 400: R400 },
      },
    },
    '/v1/product': {
      post: {
        tags: ['Products'], summary: 'Cria produto', security: secured, requestBody: body('ProductInput'),
        responses: { 201: { description: 'Criado', content: json('Product') }, 400: R400, 401: R401 },
      },
    },
    '/v1/product/{id}': {
      get: {
        tags: ['Products'], summary: 'Busca produto por ID', parameters: [id],
        responses: { 200: { description: 'OK', content: json('Product') }, 404: R404 },
      },
      put: {
        tags: ['Products'], summary: 'Atualiza produto (campos, categorias, imagens e opções)',
        security: secured, parameters: [id], requestBody: body('ProductInput'),
        responses: { 204: { description: 'Atualizado' }, 400: R400, 401: R401, 404: R404 },
      },
      delete: {
        tags: ['Products'], summary: 'Remove produto', security: secured, parameters: [id],
        responses: { 204: { description: 'Removido' }, 401: R401, 404: R404 },
      },
    },
  },
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: { type: 'object', properties: { message: { type: 'string' } } },
      Token: { type: 'object', properties: { token: { type: 'string' } } },
      Login: {
        type: 'object', required: ['email', 'password'],
        properties: { email: { type: 'string', example: 'user@mail.com' }, password: { type: 'string', example: '123@123' } },
      },
      User: {
        type: 'object',
        properties: { id: { type: 'integer' }, firstname: { type: 'string' }, surname: { type: 'string' }, email: { type: 'string' } },
      },
      UserCreate: {
        type: 'object', required: ['firstname', 'surname', 'email', 'password', 'confirmPassword'],
        properties: {
          firstname: { type: 'string', example: 'Maria' }, surname: { type: 'string', example: 'Silva' },
          email: { type: 'string', example: 'maria@mail.com' }, password: { type: 'string', example: '123@123' },
          confirmPassword: { type: 'string', example: '123@123' },
        },
      },
      UserUpdate: {
        type: 'object', required: ['firstname', 'surname', 'email'],
        properties: { firstname: { type: 'string' }, surname: { type: 'string' }, email: { type: 'string' } },
      },
      Category: {
        type: 'object', required: ['name', 'slug'],
        properties: {
          id: { type: 'integer', readOnly: true }, name: { type: 'string', example: 'Shoes' },
          slug: { type: 'string', example: 'shoes' }, use_in_menu: { type: 'boolean', example: true },
        },
      },
      CategoryList: {
        type: 'object',
        properties: {
          data: { type: 'array', items: { $ref: '#/components/schemas/Category' } },
          total: { type: 'integer' }, limit: { type: 'integer' }, page: { type: 'integer' },
        },
      },
      ImageInput: {
        type: 'object',
        description: 'Nova imagem: type + content (base64). Existente: id + deleted:true para remover, ou id + content para substituir.',
        properties: { id: { type: 'integer' }, type: { type: 'string', example: 'image/png' }, content: { type: 'string' }, deleted: { type: 'boolean' } },
      },
      OptionInput: {
        type: 'object',
        description: 'Nova opção (title e values obrigatórios) ou existente (id; deleted:true remove).',
        properties: {
          id: { type: 'integer' }, title: { type: 'string', example: 'Tamanho' },
          shape: { type: 'string', enum: ['square', 'circle'] }, radius: { type: 'integer', example: 4 },
          type: { type: 'string', enum: ['text', 'color'] },
          values: { type: 'array', items: { type: 'string' }, example: ['PP', 'M', 'GG'] }, deleted: { type: 'boolean' },
        },
      },
      ProductInput: {
        type: 'object', required: ['name', 'slug', 'price'],
        properties: {
          enabled: { type: 'boolean' }, name: { type: 'string', example: 'Produto 01' }, slug: { type: 'string', example: 'produto-01' },
          use_in_menu: { type: 'boolean' }, stock: { type: 'integer', example: 10 }, description: { type: 'string' },
          price: { type: 'number', example: 119.9 }, price_with_discount: { type: 'number', example: 99.9 },
          category_ids: { type: 'array', items: { type: 'integer' } },
          images: { type: 'array', items: { $ref: '#/components/schemas/ImageInput' } },
          options: { type: 'array', items: { $ref: '#/components/schemas/OptionInput' } },
        },
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'integer' }, enabled: { type: 'boolean' }, name: { type: 'string' }, slug: { type: 'string' },
          use_in_menu: { type: 'boolean' }, stock: { type: 'integer' }, description: { type: 'string' },
          price: { type: 'number' }, price_with_discount: { type: 'number' },
          category_ids: { type: 'array', items: { type: 'integer' } },
          images: { type: 'array', items: { type: 'object', properties: { id: { type: 'integer' }, content: { type: 'string' } } } },
          options: { type: 'array', items: { $ref: '#/components/schemas/OptionInput' } },
        },
      },
      ProductList: {
        type: 'object',
        properties: {
          data: { type: 'array', items: { $ref: '#/components/schemas/Product' } },
          total: { type: 'integer' }, limit: { type: 'integer' }, page: { type: 'integer' },
        },
      },
    },
  },
};
