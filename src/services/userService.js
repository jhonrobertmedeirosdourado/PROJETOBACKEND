const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const AppError = require('../utils/AppError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const PUBLIC_FIELDS = ['id', 'firstname', 'surname', 'email']; // nunca expõe o hash da senha

function validateProfile({ firstname, surname, email }) {
  if (!isStr(firstname) || !isStr(surname) || !isStr(email)) {
    throw new AppError('firstname, surname e email são obrigatórios');
  }
  if (!EMAIL_RE.test(email)) throw new AppError('email inválido');
}

async function getById(id) {
  const user = await User.findByPk(id, { attributes: PUBLIC_FIELDS });
  if (!user) throw new AppError('Usuário não encontrado', 404);
  return user;
}

async function create(data) {
  validateProfile(data);
  if (!isStr(data.password)) throw new AppError('password é obrigatório');
  if (data.password !== data.confirmPassword) throw new AppError('As senhas não conferem');
  if (await User.findOne({ where: { email: data.email } })) throw new AppError('Email já cadastrado');

  const hash = await bcrypt.hash(data.password, 10);
  const user = await User.create({
    firstname: data.firstname,
    surname: data.surname,
    email: data.email,
    password: hash,
  });
  return { id: user.id, firstname: user.firstname, surname: user.surname, email: user.email };
}

async function update(id, data) {
  const user = await User.findByPk(id);
  if (!user) throw new AppError('Usuário não encontrado', 404);
  validateProfile(data);

  const other = await User.findOne({ where: { email: data.email } });
  if (other && other.id !== user.id) throw new AppError('Email já cadastrado');

  await user.update({ firstname: data.firstname, surname: data.surname, email: data.email });
}

async function remove(id) {
  const user = await User.findByPk(id);
  if (!user) throw new AppError('Usuário não encontrado', 404);
  await user.destroy();
}

// Gera o JWT se email/senha estiverem corretos
async function generateToken({ email, password }) {
  if (!isStr(email) || !isStr(password)) throw new AppError('email e password são obrigatórios');

  const user = await User.findOne({ where: { email } });
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) throw new AppError('Email ou senha inválidos');

  return jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

module.exports = { getById, create, update, remove, generateToken };
