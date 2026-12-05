// LINGOUP IDIOMAS — servidor com banco de dados.
// Rotas: cadastro, login, cursos, lições, progresso, provas, certificado, assinatura/Pix.
const express = require('express');
const path = require('path');
const { getDb, initDb } = require('./db');
const { validatePassword, hashPassword, checkPassword, signToken, authMiddleware } = require('./auth');

const app = express();
const PORT = process.env.PORT || 3000;
const PIX_KEY = process.env.PIX_KEY || 'Borgex.sualoja@gmail.com';
const PLANS = { single: { priceCents: 1990, label: 'Um curso' }, all: { priceCents: 2990, label: 'Todos os cursos' } };

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

initDb();
const db = getDb();

function publicCourse(row) {
  const data = JSON.parse(row.data_json);
  return {
    code: data.code, name: data.name, flag: data.flag, city: data.city,
    character: data.character, lang: data.lang,
    levels: data.levels, modules: data.modules, lessonCount: data.lessons.length,
  };
}
function courseData(code) {
  const row = db.prepare('SELECT * FROM courses WHERE code = ?').get(code);
  return row ? JSON.parse(row.data_json) : null;
}
function hasAccess(userId, courseCode) {
  const subs = db.prepare("SELECT * FROM subscriptions WHERE user_id = ? AND status = 'active'").all(userId);
  return subs.some(s => s.plan === 'all' || (s.plan === 'single' && s.course_code === courseCode));
}

// ---------- Saúde ----------
app.get('/api/health', (req, res) => res.json({ ok: true, school: 'LINGOUP IDIOMAS' }));

// ---------- Cadastro (depois vai para a tela de login, não entra direto) ----------
app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Preencha nome, e-mail e senha.' });
  const pwError = validatePassword(password);
  if (pwError) return res.status(400).json({ error: pwError });
  const cleanEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return res.status(400).json({ error: 'E-mail inválido.' });
  try {
    const hash = await hashPassword(password);
    const info = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)').run(String(name).trim(), cleanEmail, hash);
    return res.status(201).json({ message: 'Conta criada com sucesso! Agora faça login com e-mail e senha.', userId: info.lastInsertRowid });
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) return res.status(409).json({ error: 'Já existe uma conta com esse e-mail. Faça login.' });
    throw e;
  }
});

// ---------- Login ----------
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Informe e-mail e senha.' });
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).trim().toLowerCase());
  if (!user) return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
  const ok = await checkPassword(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
  return res.json({ token: signToken(user), user: { id: user.id, name: user.name, email: user.email } });
});

app.get('/api/me', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?').get(req.user.id);
  const subs = db.prepare('SELECT * FROM subscriptions WHERE user_id = ?').all(req.user.id);
  res.json({ user, subscriptions: subs });
});

// ---------- Cursos ----------
app.get('/api/courses', (req, res) => {
  const rows = db.prepare('SELECT * FROM courses ORDER BY name').all();
  res.json(rows.map(publicCourse));
});

app.get('/api/courses/:code', (req, res) => {
  const data = courseData(req.params.code);
  if (!data) return res.status(404).json({ error: 'Curso não encontrado.' });
  res.json(data);
});

// ---------- Assinatura / Pix (manual: sem confirmação automática) ----------
app.post('/api/subscribe', authMiddleware, (req, res) => {
  const { plan, courseCode } = req.body || {};
  if (!PLANS[plan]) return res.status(400).json({ error: 'Plano inválido.' });
  if (plan === 'single' && !courseData(courseCode)) return res.status(400).json({ error: 'Escolha um curso.' });
  db.prepare(`INSERT INTO subscriptions (user_id, plan, course_code, price_cents, status, pix_key)
    VALUES (?, ?, ?, ?, 'pending', ?)
    ON CONFLICT(user_id, plan, course_code) DO NOTHING`)
    .run(req.user.id, plan, plan === 'single' ? courseCode : null, PLANS[plan].priceCents, PIX_KEY);
  res.json({
    message: 'Assinatura criada como pendente. Pague com a chave Pix e aguarde a liberação.',
    plan, priceCents: PLANS[plan].priceCents, pixKey: PIX_KEY,
    note: 'Pagamento por Pix é manual e não tem confirmação automática. A escola confere o pagamento e libera o acesso.',
  });
});

// Liberação manual (uso interno da escola — em produção, proteger com senha de administrador).
app.post('/api/subscribe/:id/activate', authMiddleware, (req, res) => {
  db.prepare("UPDATE subscriptions SET status = 'active' WHERE id = ? AND user_id = ?").run(req.params.id, req.user.id);
  res.json({ message: 'Assinatura ativada.' });
});

// ---------- Progresso ----------
app.get('/api/progress', authMiddleware, (req, res) => {
  const rows = db.prepare('SELECT * FROM progress WHERE user_id = ?').all(req.user.id);
  res.json(rows);
});

app.post('/api/progress', authMiddleware, (req, res) => {
  const { courseCode, lessonId, completed, score } = req.body || {};
  if (!courseCode || !lessonId) return res.status(400).json({ error: 'Informe o curso e a lição.' });
  db.prepare(`INSERT INTO progress (user_id, course_code, lesson_id, completed, score, updated_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, course_code, lesson_id)
    DO UPDATE SET completed = excluded.completed, score = excluded.score, updated_at = datetime('now')`)
    .run(req.user.id, courseCode, lessonId, completed ? 1 : 0, score ?? null);
  res.json({ message: 'Progresso salvo.' });
});

// ---------- Prova de nível (10 questões, precisa de 7 acertos) ----------
app.post('/api/exam', authMiddleware, (req, res) => {
  const { courseCode, level, answers } = req.body || {};
  const data = courseData(courseCode);
  if (!data) return res.status(404).json({ error: 'Curso não encontrado.' });
  if (!Array.isArray(answers) || answers.length === 0) return res.status(400).json({ error: 'Responda a prova.' });
  // Prova gerada a partir das frases das lições do nível: pergunta a tradução.
  const lessons = data.lessons.filter(l => l.level === level);
  const questions = lessons.slice(0, 10).map((lesson, i) => {
    const p = lesson.phrases[i % lesson.phrases.length];
    return { question: `O que significa "${p.text}"?`, answer: p.translation };
  });
  let score = 0;
  answers.forEach((a, i) => { if (questions[i] && String(a).trim().toLowerCase() === questions[i].answer.toLowerCase()) score++; });
  const passed = score >= 7;
  db.prepare('INSERT INTO quiz_attempts (user_id, course_code, level, score, total, passed) VALUES (?, ?, ?, ?, ?, ?)')
    .run(req.user.id, courseCode, level, score, questions.length, passed ? 1 : 0);
  // Certificado: só após passar na prova do Avançado.
  let certificate = null;
  if (passed && level === 'avancado') {
    db.prepare('INSERT OR IGNORE INTO certificates (user_id, course_code) VALUES (?, ?)').run(req.user.id, courseCode);
    certificate = db.prepare('SELECT * FROM certificates WHERE user_id = ? AND course_code = ?').get(req.user.id, courseCode);
  }
  res.json({ score, total: questions.length, passed, certificate });
});

app.get('/api/certificates', authMiddleware, (req, res) => {
  const rows = db.prepare('SELECT * FROM certificates WHERE user_id = ?').all(req.user.id);
  res.json(rows);
});

app.get('/api/certificates/:courseCode', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT name FROM users WHERE id = ?').get(req.user.id);
  const cert = db.prepare('SELECT * FROM certificates WHERE user_id = ? AND course_code = ?').get(req.user.id, req.params.courseCode);
  if (!cert) return res.status(404).json({ error: 'Certificado ainda não emitido. Conclua o nível Avançado.' });
  const course = courseData(req.params.courseCode);
  res.json({ student: user.name, course: course.name, issuedAt: cert.issued_at, school: 'LINGOUP IDIOMAS' });
});

// ---------- Erros ----------
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Erro interno do servidor.' }); });

app.listen(PORT, () => console.log(`LINGOUP IDIOMAS rodando em http://localhost:${PORT}`));
module.exports = app;
