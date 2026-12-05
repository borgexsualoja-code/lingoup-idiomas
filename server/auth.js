// Autenticação: senha de no máximo 6 dígitos, guardada apenas como hash.
// Nunca guardar senha em texto puro.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'troque-esta-chave-secreta-antes-de-publicar';

function validatePassword(password) {
  if (typeof password !== 'string' || !/^\d{1,6}$/.test(password)) {
    return 'A senha deve ter no máximo 6 dígitos (somente números, de 1 a 6 dígitos).';
  }
  return null;
}

async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

async function checkPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Login necessário.' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Sessão expirada. Faça login novamente.' });
  }
}

// Login opcional: quando há um token válido, preenche req.user; sem
// token (ou com token inválido), segue como visitante, sem erro. Usado
// para mostrar a 1ª lição grátis e esconder o conteúdo das lições pagas
// de quem ainda não assinou.
function optionalAuthMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try { req.user = jwt.verify(token, JWT_SECRET); } catch { /* segue como visitante */ }
  }
  next();
}

module.exports = { validatePassword, hashPassword, checkPassword, signToken, authMiddleware, optionalAuthMiddleware };
