const AppError = require('./AppError');

// limit (padrão 12, -1 = tudo) e page (padrão 1)
function parsePagination(query) {
  let limit = 12;
  let page = 1;

  if (query.limit !== undefined) {
    limit = Number(query.limit);
    if (!Number.isInteger(limit) || limit === 0 || limit < -1) throw new AppError('limit inválido');
  }
  if (query.page !== undefined) {
    page = Number(query.page);
    if (!Number.isInteger(page) || page < 1) throw new AppError('page inválido');
  }
  return { limit, page, offset: limit === -1 ? 0 : (page - 1) * limit };
}

// fields=name,slug -> ['name','slug'] (valida contra a lista permitida)
function parseFields(query, allowed) {
  if (!query.fields) return null;
  const fields = String(query.fields).split(',').map((f) => f.trim()).filter(Boolean);
  const invalid = fields.filter((f) => !allowed.includes(f));
  if (!fields.length || invalid.length) throw new AppError(`fields inválido: ${invalid.join(', ')}`);
  return fields;
}

function parseBoolean(value, name) {
  if (value === true || value === 1 || value === '1' || value === 'true') return true;
  if (value === false || value === 0 || value === '0' || value === 'false') return false;
  throw new AppError(`${name} deve ser booleano`);
}

// Lista de ids inteiros positivos, sem repetição
function toIdArray(value, name) {
  if (!Array.isArray(value)) throw new AppError(`${name} deve ser uma lista`);
  const ids = value.map(Number);
  if (ids.some((n) => !Number.isInteger(n) || n < 1)) throw new AppError(`${name} contém id inválido`);
  return [...new Set(ids)];
}

// "15,24" -> [15, 24]
function parseIdList(value, name) {
  return toIdArray(String(value).split(',').map((s) => s.trim()), name);
}

module.exports = { parsePagination, parseFields, parseBoolean, toIdArray, parseIdList };
