// LINGOUP IDIOMAS — servidor com banco de dados.
// Rotas: cadastro, login, cursos, lições, progresso, provas, certificado, assinatura/Pix.
//
// Banco: Postgres quando DATABASE_URL está definida (produção, Render),
// SQLite local quando não está (ver server/db.js). As consultas usam "?" e
// true/false para booleanos — a camada de banco traduz para cada banco.
const express = require('express');
const path = require('path');
const db = require('./db');
const { validatePassword, hashPassword, checkPassword, signToken, authMiddleware } = require('./auth');

const app = express();
const PORT = process.env.PORT || 3000;
const PIX_KEY = process.env.PIX_KEY || 'Borgex.sualoja@gmail.com';
const PLANS = { single: { priceCents: 1990, label: 'Um curso' }, all: { priceCents: 2990, label: 'Todos os cursos' } };

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

function publicCourse(row) {
  const data = typeof row.data_json === 'string' ? JSON.parse(row.data_json) : row.data_json;
  return {
    code: data.code, name: data.name, flag: data.flag, city: data.city,
    character: data.character, lang: data.lang,
    levels: data.levels, modules: data.modules, lessonCount: data.lessons.length,
  };
}
async function courseData(code) {
  const row = await db.get('SELECT * FROM courses WHERE code = ?', [code]);
  if (!row) return null;
  return typeof row.data_json === 'string' ? JSON.parse(row.data_json) : row.data_json;
}
async function hasAccess(userId, courseCode) {
  const subs = await db.all("SELECT * FROM subscriptions WHERE user_id = ? AND status = 'active'", [userId]);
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
    const info = await db.run('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [String(name).trim(), cleanEmail, hash]);
    return res.status(201).json({ message: 'Conta criada com sucesso! Agora faça login com e-mail e senha.', userId: info.lastInsertRowid });
  } catch (e) {
    if (e.code === '23505' || String(e.message).includes('UNIQUE') || String(e.message).includes('duplicate key')) {
      return res.status(409).json({ error: 'Já existe uma conta com esse e-mail. Faça login.' });
    }
    throw e;
  }
});

// ---------- Login ----------
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Informe e-mail e senha.' });
  const user = await db.get('SELECT * FROM users WHERE email = ?', [String(email).trim().toLowerCase()]);
  if (!user) return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
  const ok = await checkPassword(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
  return res.json({ token: signToken(user), user: { id: user.id, name: user.name, email: user.email } });
});

app.get('/api/me', authMiddleware, async (req, res) => {
  const user = await db.get('SELECT id, name, email, created_at FROM users WHERE id = ?', [req.user.id]);
  const subs = await db.all('SELECT * FROM subscriptions WHERE user_id = ?', [req.user.id]);
  res.json({ user, subscriptions: subs });
});

// ---------- Cursos ----------
app.get('/api/courses', async (req, res) => {
  const rows = await db.all('SELECT * FROM courses ORDER BY name');
  res.json(rows.map(publicCourse));
});

app.get('/api/courses/:code', async (req, res) => {
  const data = await courseData(req.params.code);
  if (!data) return res.status(404).json({ error: 'Curso não encontrado.' });
  res.json(data);
});

// ---------- Assinatura / Pix (manual: sem confirmação automática) ----------
app.post('/api/subscribe', authMiddleware, async (req, res) => {
  const { plan, courseCode } = req.body || {};
  if (!PLANS[plan]) return res.status(400).json({ error: 'Plano inválido.' });
  if (plan === 'single' && !(await courseData(courseCode))) return res.status(400).json({ error: 'Escolha um curso.' });
  await db.run(`INSERT INTO subscriptions (user_id, plan, course_code, price_cents, status, pix_key)
    VALUES (?, ?, ?, ?, 'pending', ?)
    ON CONFLICT(user_id, plan, course_code) DO NOTHING`,
    [req.user.id, plan, plan === 'single' ? courseCode : null, PLANS[plan].priceCents, PIX_KEY]);
  res.json({
    message: 'Assinatura criada como pendente. Pague com a chave Pix e aguarde a liberação.',
    plan, priceCents: PLANS[plan].priceCents, pixKey: PIX_KEY,
    note: 'Pagamento por Pix é manual e não tem confirmação automática. A escola confere o pagamento e libera o acesso.',
  });
});

// Liberação manual (uso interno da escola — em produção, proteger com senha de administrador).
app.post('/api/subscribe/:id/activate', authMiddleware, async (req, res) => {
  await db.run("UPDATE subscriptions SET status = 'active' WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
  res.json({ message: 'Assinatura ativada.' });
});

// ---------- Progresso ----------
app.get('/api/progress', authMiddleware, async (req, res) => {
  const rows = await db.all('SELECT * FROM progress WHERE user_id = ?', [req.user.id]);
  res.json(rows);
});

app.post('/api/progress', authMiddleware, async (req, res) => {
  const { courseCode, lessonId, completed, score } = req.body || {};
  if (!courseCode || !lessonId) return res.status(400).json({ error: 'Informe o curso e a lição.' });
  await db.run(`INSERT INTO progress (user_id, course_code, lesson_id, completed, score, updated_at)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, course_code, lesson_id)
    DO UPDATE SET completed = excluded.completed, score = excluded.score, updated_at = CURRENT_TIMESTAMP`,
    [req.user.id, courseCode, lessonId, completed ? true : false, score ?? null]);
  res.json({ message: 'Progresso salvo.' });
});

// ---------- Prova de nível (10 questões, precisa de 7 acertos) ----------
app.post('/api/exam', authMiddleware, async (req, res) => {
  const { courseCode, level, answers } = req.body || {};
  const data = await courseData(courseCode);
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
  await db.run('INSERT INTO quiz_attempts (user_id, course_code, level, score, total, passed) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user.id, courseCode, level, score, questions.length, passed]);
  // Certificado: só após passar na prova do Avançado.
  let certificate = null;
  if (passed && level === 'avancado') {
    await db.run('INSERT INTO certificates (user_id, course_code) VALUES (?, ?) ON CONFLICT (user_id, course_code) DO NOTHING', [req.user.id, courseCode]);
    certificate = await db.get('SELECT * FROM certificates WHERE user_id = ? AND course_code = ?', [req.user.id, courseCode]);
  }
  res.json({ score, total: questions.length, passed, certificate });
});

app.get('/api/certificates', authMiddleware, async (req, res) => {
  const rows = await db.all('SELECT * FROM certificates WHERE user_id = ?', [req.user.id]);
  res.json(rows);
});

app.get('/api/certificates/:courseCode', authMiddleware, async (req, res) => {
  const user = await db.get('SELECT name FROM users WHERE id = ?', [req.user.id]);
  const cert = await db.get('SELECT * FROM certificates WHERE user_id = ? AND course_code = ?', [req.user.id, req.params.courseCode]);
  if (!cert) return res.status(404).json({ error: 'Certificado ainda não emitido. Conclua o nível Avançado.' });
  const course = await courseData(req.params.courseCode);
  res.json({ student: user.name, course: course.name, issuedAt: cert.issued_at, school: 'LINGOUP IDIOMAS' });
});

// ---------- Erros ----------
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Erro interno do servidor.' }); });

// O banco precisa estar pronto antes de aceitar requisições: cria as tabelas
// (Postgres ou SQLite) e faz o seed dos cursos, e só então escuta a porta.
db.initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`LINGOUP IDIOMAS rodando em http://localhost:${PORT} (banco: ${db.isPostgres ? 'Postgres' : 'SQLite'})`));
  })
  .catch((err) => {
    console.error('Não foi possível iniciar o banco de dados:', err);
    process.exit(1);
  });

module.exports = app;
