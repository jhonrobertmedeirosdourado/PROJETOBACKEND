# PROJETO BACK-END – API de E-commerce

API REST com **Node.js + Express + Sequelize + MySQL**, autenticação **JWT**, documentação **Swagger** e testes com **Jest**.

**Equipe:** _Jhon Robert Medeiros Dourado_

## Funcionalidades
- CRUD de **usuários**, **categorias** e **produtos** (com imagens em base64, opções e vínculo com categorias)
- Login com JWT; todo `POST`, `PUT` e `DELETE` exige token (exceto cadastro de usuário e geração do token)
- Busca de produtos com `match`, `category_ids`, `price-range`, `option[id]`, `fields`, `limit` e `page`
- Migrations, tratamento centralizado de erros e status HTTP corretos

## Pré-requisitos
- Node.js 18+ e npm
- MySQL rodando localmente

## Setup
```bash
git clone <url-do-repositorio>
cd projeto-backend
npm install
cp .env.example .env        # ajuste DB_USER, DB_PASS e JWT_SECRET
npm run db:create           # cria o banco definido em DB_NAME
npm run db:migrate          # cria as tabelas
npm run dev                 # sobe em http://localhost:3000
```
- Swagger: http://localhost:3000/api-docs
- Desfazer migrations: `npm run db:migrate:undo:all`
- Testes: `npm test` (não precisam do MySQL)

## Variáveis de ambiente (.env)
| Variável | Descrição |
|---|---|
| PORT / BASE_URL | Porta e URL pública (usada nos links das imagens) |
| DB_HOST, DB_PORT, DB_USER, DB_PASS, DB_NAME | Conexão com o MySQL |
| JWT_SECRET / JWT_EXPIRES_IN | Segredo e validade do token |

## Endpoints
| Método | Rota | Auth |
|---|---|---|
| POST | /v1/user/token | – |
| POST | /v1/user | – |
| GET | /v1/user/:id | – |
| PUT / DELETE | /v1/user/:id | JWT |
| GET | /v1/category/search | – |
| GET | /v1/category/:id | – |
| POST | /v1/category | JWT |
| PUT / DELETE | /v1/category/:id | JWT |
| GET | /v1/product/search | – |
| GET | /v1/product/:id | – |
| POST | /v1/product | JWT |
| PUT / DELETE | /v1/product/:id | JWT |

Use o cabeçalho `Authorization: Bearer <token>`. Exemplos completos em `/api-docs`.

## Estrutura (MVC + services)
```
src/
  config/       conexão com o banco
  database/     migrations
  models/       models Sequelize e relacionamentos
  controllers/  camada HTTP
  services/     regras de negócio e acesso a dados
  routes/       definição das rotas
  middleware/   autenticação JWT e erros
  docs/         especificação Swagger
tests/          testes Jest
```

## Decisões de projeto
- **Token ausente ou inválido → 401** (o enunciado cita 400 em um ponto e 401 em outro; adotamos o correto).
- Cadastro de usuário e geração de token são públicos, senão não haveria como obter o primeiro JWT.
- Senhas guardadas com hash bcrypt; a API nunca devolve a senha.
- Imagens recebidas em base64 são salvas em `public/media` e servidas em `/media`.
- `radius` aceita `4` ou `"4px"`; opções aceitam `values` (lista ou texto separado por vírgula).
- Se `price_with_discount` não for enviado no cadastro, usa o valor de `price`.
- Excluir produto/categoria remove os vínculos via `ON DELETE CASCADE`.
