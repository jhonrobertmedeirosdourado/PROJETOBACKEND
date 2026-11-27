const path = require('path');
const { Op } = require('sequelize');
const { sequelize, Product, ProductImage, ProductOption, ProductCategory } = require('../models');
const AppError = require('../utils/AppError');
const { parsePagination, parseFields, parseBoolean, toIdArray, parseIdList } = require('../utils/query');
const img = require('./imageService');

const SCALAR = ['id', 'enabled', 'name', 'slug', 'use_in_menu', 'stock', 'description', 'price', 'price_with_discount'];
const FIELDS = [...SCALAR, 'category_ids', 'images', 'options'];

const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

function toNumber(v, name, { int = false } = {}) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  if (!Number.isFinite(n) || n < 0 || (int && !Number.isInteger(n))) throw new AppError(`${name} inválido`);
  return n;
}

// ---------- validação do corpo ----------
function validateProductBody(body, partial) {
  if (!isObj(body)) throw new AppError('Corpo da requisição inválido');
  if (!partial) {
    for (const key of ['name', 'slug', 'price']) {
      if (body[key] === undefined) throw new AppError(`${key} é obrigatório`);
    }
  }
  const data = {};
  if (body.name !== undefined) {
    if (!isStr(body.name)) throw new AppError('name inválido');
    data.name = body.name;
  }
  if (body.slug !== undefined) {
    if (!isStr(body.slug)) throw new AppError('slug inválido');
    data.slug = body.slug;
  }
  if (body.enabled !== undefined) data.enabled = parseBoolean(body.enabled, 'enabled');
  if (body.use_in_menu !== undefined) data.use_in_menu = parseBoolean(body.use_in_menu, 'use_in_menu');
  if (body.stock !== undefined) data.stock = toNumber(body.stock, 'stock', { int: true });
  if (body.price !== undefined) data.price = toNumber(body.price, 'price');
  if (body.price_with_discount !== undefined) {
    data.price_with_discount = toNumber(body.price_with_discount, 'price_with_discount');
  }
  if (body.description !== undefined) {
    if (body.description !== null && typeof body.description !== 'string') throw new AppError('description inválida');
    data.description = body.description;
  }
  return data;
}

// Normaliza uma opção do produto (aceita "values" ou "value", lista ou texto)
function normalizeOption(opt, partial) {
  if (!isObj(opt)) throw new AppError('Opção inválida');
  const out = {};

  if (!partial || opt.title !== undefined) {
    if (!isStr(opt.title)) throw new AppError('title da opção é obrigatório');
    out.title = opt.title;
  }
  if (opt.shape !== undefined) {
    if (!['square', 'circle'].includes(opt.shape)) throw new AppError('shape deve ser square ou circle');
    out.shape = opt.shape;
  }
  if (opt.type !== undefined) {
    if (!['text', 'color'].includes(opt.type)) throw new AppError('type deve ser text ou color');
    out.type = opt.type;
  }
  if (opt.radius !== undefined) {
    const radius = parseInt(opt.radius, 10); // aceita 4 ou "4px"
    if (!Number.isInteger(radius) || radius < 0) throw new AppError('radius inválido');
    out.radius = radius;
  }

  const raw = opt.values !== undefined ? opt.values : opt.value;
  if (raw !== undefined) {
    const list = (Array.isArray(raw) ? raw : String(raw).split(',')).map((v) => String(v).trim()).filter(Boolean);
    if (!list.length) throw new AppError('values da opção não pode ser vazio');
    out.values = list.join(',');
  } else if (!partial) {
    throw new AppError('values da opção é obrigatório');
  }
  return out;
}

// ---------- leitura ----------
// Só carrega as relações que o cliente pediu (consultas mais enxutas)
function buildInclude(fields) {
  const want = (k) => !fields || fields.includes(k);
  const include = [];
  if (want('category_ids')) {
    include.push({ model: ProductCategory, as: 'productCategories', attributes: ['product_id', 'category_id'], separate: true });
  }
  if (want('images')) {
    include.push({ model: ProductImage, as: 'images', attributes: ['id', 'product_id', 'path'], separate: true, order: [['id', 'ASC']] });
  }
  if (want('options')) {
    include.push({
      model: ProductOption,
      as: 'options',
      attributes: ['id', 'product_id', 'title', 'shape', 'radius', 'type', 'values'],
      separate: true,
      order: [['id', 'ASC']],
    });
  }
  return include;
}

// Converte o model no formato de resposta da API
function serialize(product, fields) {
  const j = product.toJSON();
  const out = {};
  for (const key of SCALAR) {
    if (j[key] !== undefined && (!fields || fields.includes(key))) out[key] = j[key];
  }
  if (j.productCategories) out.category_ids = j.productCategories.map((pc) => pc.category_id);
  if (j.images) out.images = j.images.map((i) => ({ id: i.id, content: img.publicUrl(i.path) }));
  if (j.options) {
    out.options = j.options.map((o) => ({
      id: o.id,
      title: o.title,
      shape: o.shape,
      radius: o.radius,
      type: o.type,
      values: o.values.split(','),
    }));
  }
  return out;
}

async function getById(id) {
  const product = await Product.findByPk(id, { include: buildInclude(null) });
  if (!product) throw new AppError('Produto não encontrado', 404);
  return serialize(product, null);
}

// Escapa % e _ para o LIKE não tratar o termo como curinga
const escapeLike = (s) => s.replace(/[\\%_]/g, '\\$&');

async function search(query) {
  const { limit, page, offset } = parsePagination(query);
  const fields = parseFields(query, FIELDS);
  const where = {};
  const idSets = []; // cada filtro relacional gera um conjunto de ids; usamos a interseção

  if (query.match) {
    const term = `%${escapeLike(String(query.match))}%`;
    where[Op.or] = [{ name: { [Op.like]: term } }, { description: { [Op.like]: term } }];
  }

  if (query.category_ids) {
    const ids = parseIdList(query.category_ids, 'category_ids');
    const rows = await ProductCategory.findAll({ where: { category_id: ids }, attributes: ['product_id'], raw: true });
    idSets.push(rows.map((r) => r.product_id));
  }

  if (query['price-range']) {
    const m = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(String(query['price-range']));
    if (!m || Number(m[1]) > Number(m[2])) throw new AppError('price-range inválido (use min-max)');
    where.price = { [Op.between]: [Number(m[1]), Number(m[2])] };
  }

  if (query.option !== undefined) {
    if (!isObj(query.option)) throw new AppError('option inválido (use option[id]=valor1,valor2)');
    for (const [optionId, raw] of Object.entries(query.option)) {
      if (!/^\d+$/.test(optionId)) throw new AppError('id da opção inválido');
      const wanted = String(raw).split(',').map((s) => s.trim()).filter(Boolean);
      const rows = await ProductOption.findAll({ where: { id: optionId }, attributes: ['product_id', 'values'], raw: true });
      idSets.push(rows.filter((o) => o.values.split(',').some((v) => wanted.includes(v.trim()))).map((o) => o.product_id));
    }
  }

  if (idSets.length) {
    const [first, ...rest] = idSets;
    where.id = { [Op.in]: first.filter((id) => rest.every((set) => set.includes(id))) };
  }

  // Sempre busca o id (necessário para as relações); só devolve o que foi pedido
  const attributes = fields ? [...new Set(['id', ...fields.filter((f) => SCALAR.includes(f))])] : SCALAR;

  const { rows, count } = await Product.findAndCountAll({
    where,
    attributes,
    include: buildInclude(fields),
    order: [['id', 'ASC']],
    ...(limit !== -1 && { limit, offset }),
  });

  return { data: rows.map((p) => serialize(p, fields)), total: count, limit, page };
}

// ---------- escrita ----------
async function create(body) {
  const data = validateProductBody(body, false);
  if (data.price_with_discount === undefined) data.price_with_discount = data.price;

  const categoryIds = body.category_ids === undefined ? [] : toIdArray(body.category_ids, 'category_ids');
  if (body.images !== undefined && !Array.isArray(body.images)) throw new AppError('images deve ser uma lista');
  if (body.options !== undefined && !Array.isArray(body.options)) throw new AppError('options deve ser uma lista');

  const decoded = (body.images || []).map((i) => {
    if (!isObj(i)) throw new AppError('Imagem inválida');
    return img.decodeImage(i);
  });
  const options = (body.options || []).map((o) => normalizeOption(o, false));

  const plans = [];
  const id = await sequelize.transaction(async (t) => {
    const product = await Product.create(data, { transaction: t });

    if (categoryIds.length) {
      await ProductCategory.bulkCreate(categoryIds.map((category_id) => ({ product_id: product.id, category_id })), { transaction: t });
    }
    for (const d of decoded) {
      const plan = img.planImage(product.id, d);
      plans.push(plan);
      await ProductImage.create({ product_id: product.id, path: plan.rel, enabled: true }, { transaction: t });
    }
    if (options.length) {
      await ProductOption.bulkCreate(options.map((o) => ({ ...o, product_id: product.id })), { transaction: t });
    }
    return product.id;
  });

  img.writePlans(plans); // grava os arquivos só depois do commit
  return getById(id);
}

async function update(id, body) {
  const product = await Product.findByPk(id);
  if (!product) throw new AppError('Produto não encontrado', 404);

  const data = validateProductBody(body, true);
  const categoryIds = body.category_ids === undefined ? null : toIdArray(body.category_ids, 'category_ids');
  if (body.images !== undefined && !Array.isArray(body.images)) throw new AppError('images deve ser uma lista');
  if (body.options !== undefined && !Array.isArray(body.options)) throw new AppError('options deve ser uma lista');

  const plans = [];
  const filesToRemove = [];

  await sequelize.transaction(async (t) => {
    if (Object.keys(data).length) await product.update(data, { transaction: t });

    // category_ids substitui o vínculo atual
    if (categoryIds) {
      await ProductCategory.destroy({ where: { product_id: product.id }, transaction: t });
      if (categoryIds.length) {
        await ProductCategory.bulkCreate(categoryIds.map((category_id) => ({ product_id: product.id, category_id })), { transaction: t });
      }
    }

    // Imagens: { id, deleted } remove | { id, content } substitui | sem id cria
    for (const item of body.images || []) {
      if (!isObj(item)) throw new AppError('Imagem inválida');

      if (item.id !== undefined) {
        const row = await ProductImage.findOne({ where: { id: item.id, product_id: product.id }, transaction: t });
        if (!row) throw new AppError(`Imagem ${item.id} não pertence a este produto`);

        if (item.deleted === true) {
          await row.destroy({ transaction: t });
          filesToRemove.push(row.path);
        } else if (item.content !== undefined && !img.isUrl(item.content)) {
          const plan = img.planImage(product.id, img.decodeImage(item, path.extname(row.path).slice(1)));
          plans.push(plan);
          filesToRemove.push(row.path);
          await row.update({ path: plan.rel }, { transaction: t });
        }
        // content com URL = imagem já existente, nada a fazer
      } else {
        const plan = img.planImage(product.id, img.decodeImage(item));
        plans.push(plan);
        await ProductImage.create({ product_id: product.id, path: plan.rel, enabled: true }, { transaction: t });
      }
    }

    // Opções: { id, deleted } remove | { id, ...campos } atualiza | sem id cria
    for (const item of body.options || []) {
      if (!isObj(item)) throw new AppError('Opção inválida');

      if (item.id !== undefined) {
        const row = await ProductOption.findOne({ where: { id: item.id, product_id: product.id }, transaction: t });
        if (!row) throw new AppError(`Opção ${item.id} não pertence a este produto`);

        if (item.deleted === true) await row.destroy({ transaction: t });
        else await row.update(normalizeOption(item, true), { transaction: t });
      } else {
        await ProductOption.create({ ...normalizeOption(item, false), product_id: product.id }, { transaction: t });
      }
    }
  });

  img.writePlans(plans);
  filesToRemove.forEach(img.removeFile);
}

async function remove(id) {
  const product = await Product.findByPk(id);
  if (!product) throw new AppError('Produto não encontrado', 404);
  await product.destroy(); // imagens, opções e vínculos caem por ON DELETE CASCADE
  img.removeProductMedia(id);
}

module.exports = { search, getById, create, update, remove };
