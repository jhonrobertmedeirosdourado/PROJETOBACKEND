const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AppError = require('../utils/AppError');

const MEDIA_DIR = path.resolve(process.env.MEDIA_DIR || 'public/media');
const EXT_BY_TYPE = { 'image/png': 'png', 'image/jpg': 'jpg', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' };

// URL pública que o cliente usa para baixar a imagem
const publicUrl = (relPath) => `${process.env.BASE_URL || 'http://localhost:3000'}/media/${relPath}`;

const isUrl = (v) => typeof v === 'string' && /^https?:\/\//i.test(v);

// Valida e decodifica uma imagem base64 -> { ext, buffer }
function decodeImage({ type, content }, fallbackExt) {
  const ext = type ? EXT_BY_TYPE[type] : fallbackExt;
  if (!ext) throw new AppError('Tipo de imagem inválido');
  if (typeof content !== 'string' || !content) throw new AppError('Conteúdo da imagem é obrigatório');

  const base64 = content.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw new AppError('Imagem deve estar em base64');
  return { ext, buffer: Buffer.from(base64, 'base64') };
}

// Define o caminho de destino; o arquivo só é gravado depois do commit (writePlans)
function planImage(productId, { ext, buffer }) {
  const rel = `product-${productId}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  return { rel, buffer };
}

function writePlans(plans) {
  for (const { rel, buffer } of plans) {
    const file = path.join(MEDIA_DIR, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, buffer);
  }
}

const removeFile = (rel) => fs.rmSync(path.join(MEDIA_DIR, rel), { force: true });
const removeProductMedia = (productId) =>
  fs.rmSync(path.join(MEDIA_DIR, `product-${productId}`), { recursive: true, force: true });

module.exports = { MEDIA_DIR, publicUrl, isUrl, decodeImage, planImage, writePlans, removeFile, removeProductMedia };
