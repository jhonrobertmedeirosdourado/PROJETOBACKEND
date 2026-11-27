const { Category } = require('../models');
const AppError = require('../utils/AppError');
const { parsePagination, parseFields, parseBoolean } = require('../utils/query');

const FIELDS = ['id', 'name', 'slug', 'use_in_menu'];
const isStr = (v) => typeof v === 'string' && v.trim() !== '';

// Valida o corpo; em "partial" só valida o que foi enviado
function validateBody(body, partial = false) {
  const data = {};
  if (!partial || body.name !== undefined) {
    if (!isStr(body.name)) throw new AppError('name é obrigatório');
    data.name = body.name;
  }
  if (!partial || body.slug !== undefined) {
    if (!isStr(body.slug)) throw new AppError('slug é obrigatório');
    data.slug = body.slug;
  }
  if (body.use_in_menu !== undefined) data.use_in_menu = parseBoolean(body.use_in_menu, 'use_in_menu');
  return data;
}

// Listagem com paginação, seleção de campos e filtro por use_in_menu
async function search(query) {
  const { limit, page, offset } = parsePagination(query);
  const fields = parseFields(query, FIELDS);

  const where = {};
  if (query.use_in_menu !== undefined) where.use_in_menu = parseBoolean(query.use_in_menu, 'use_in_menu');

  const { rows, count } = await Category.findAndCountAll({
    where,
    attributes: fields || FIELDS,
    order: [['id', 'ASC']],
    ...(limit !== -1 && { limit, offset }),
  });

  return { data: rows, total: count, limit, page };
}

async function getById(id) {
  const category = await Category.findByPk(id, { attributes: FIELDS });
  if (!category) throw new AppError('Categoria não encontrada', 404);
  return category;
}

async function create(body) {
  const category = await Category.create(validateBody(body));
  return getById(category.id);
}

async function update(id, body) {
  const category = await Category.findByPk(id);
  if (!category) throw new AppError('Categoria não encontrada', 404);
  await category.update(validateBody(body, true));
}

async function remove(id) {
  const category = await Category.findByPk(id);
  if (!category) throw new AppError('Categoria não encontrada', 404);
  await category.destroy(); // product_categories é limpa por ON DELETE CASCADE
}

module.exports = { search, getById, create, update, remove };
