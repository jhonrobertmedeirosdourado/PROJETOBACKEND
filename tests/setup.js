// Variáveis mínimas para os testes (não exigem banco rodando)
process.env.JWT_SECRET = 'segredo-de-teste';
process.env.DB_USER = process.env.DB_USER || 'root';
process.env.DB_NAME = process.env.DB_NAME || 'projeto_backend';
