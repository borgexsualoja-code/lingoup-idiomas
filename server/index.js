// LINGOUP IDIOMAS — servidor com banco de dados.
// Rotas: cadastro, login, cursos, lições, progresso, provas, certificado, assinatura/Pix.
//
// Banco: Postgres quando DATABASE_URL está definida (produção, Render),
// SQLite local quando não está (ver server/db.js). As consultas usam "?" e
// true/false para booleanos — a camada de banco traduz para cada banco.
const express = require('express');
const path = require('path');
const db = require('./db');
const { validatePassword, hashPassword, checkPassword, signToken, authMiddleware, optionalAuthMiddleware } = require('./auth');
const { READINGS, MUSIC, LEVELS, buildCourses } = require('./seed');
const crypto = require('crypto');
// E-mail pelo Resend (liberação de acesso + recuperação de senha). Sem a
// chave RESEND_API_KEY no Render, só registra no log e não quebra nada.
const { SITE_URL, sendAccessReleasedEmail, sendPasswordResetEmail } = require('./email');
// Asaas Checkout (Pix/cartão hospedado). Só liga com ASAAS_API_KEY +
// ASAAS_WEBHOOK_TOKEN no servidor; sem isso, Pix manual segue igual.
const { createAsaasService } = require('./asaas');

const app = express();
const PORT = process.env.PORT || 3000;
const PIX_KEY = process.env.PIX_KEY || 'Borgex.sualoja@gmail.com';
const PLANS = { single: { priceCents: 1990, label: 'Um curso' }, all: { priceCents: 2990, label: 'Todos os cursos' } };
// Dono da escola (Painel do dono): a conta logada com este e-mail é a do
// dono. Ele cria a conta com esse e-mail e o painel aparece para ele —
// sem senha de administrador separada nem variável de ambiente.
const OWNER_EMAIL = 'borgex.sualoja@gmail.com';
const asaas = createAsaasService({
  db,
  notifyAccessReleased: (sub) => notifyAccessReleased(sub),
});
function isOwner(req) {
  return String((req.user && req.user.email) || '').toLowerCase() === OWNER_EMAIL;
}
function ownerOnly(req, res, next) {
  if (!isOwner(req)) return res.status(403).json({ error: 'Só o dono da escola pode ver esta área.' });
  next();
}
// Voz do personagem: feminina para Emma, Ana, Olena e Layla; masculina para
// Diego, Hugo, Felix e Kenji. Usado quando o curso no banco ainda não tem
// characterGender gravado (seed antigo).
const CHARACTER_GENDER = { Emma: 'female', Diego: 'male', Ana: 'female', Hugo: 'male', Olena: 'female', Felix: 'male', Layla: 'female', Kenji: 'male', Lili: 'female', Max: 'male' };

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

function publicCourse(row) {
  const data = typeof row.data_json === 'string' ? JSON.parse(row.data_json) : row.data_json;
  // Bancos com seed antigo ainda não têm leitura/música gravadas: completa
  // com o conteúdo atual do seed, sem precisar recriar o banco.
  if (!data.reading) data.reading = READINGS[data.code];
  if (!data.music) data.music = MUSIC[data.code];
  // Idade dos Kids corrigida para 3 a 10 anos (antes 9 a 10): o seed antigo
  // gravou a faixa errada no banco, então completa aqui com o valor atual,
  // sem precisar recriar o banco — igual a leitura/música acima.
  if (data.kids) data.ageRange = '3 a 10 anos';
  // Leitura dos Kids corrigida (a Lili e o Max não têm mais idade fixa):
  // o seed antigo gravou "nine years old"/"diez años" no banco.
  if (data.kids && data.reading && /nine years old|diez años/.test(data.reading.text || '')) data.reading = READINGS[data.code];
  return {
    code: data.code, name: data.name, flag: data.flag, city: data.city,
    character: data.character, characterGender: data.characterGender || CHARACTER_GENDER[data.character] || 'female', lang: data.lang,
    kids: data.kids || false, ageRange: data.ageRange || null,
    reading: data.reading, music: data.music,
    levels: data.levels, modules: data.modules, lessonCount: data.lessons.length,
  };
}
// Bancos com seed antigo não têm pronúncia gravada nas lições: completa
// com o conteúdo atual do seed (por lição e por frase), sem recriar o
// banco — igual ao que já é feito com leitura e música acima.
function ensurePronunciation(data) {
  if (!data || !Array.isArray(data.lessons)) return data;
  const fresh = buildCourses().find(c => c.code === data.code);
  if (!fresh) return data;
  data.lessons.forEach((lesson, i) => {
    const freshLesson = fresh.lessons[i];
    if (!freshLesson) return;
    lesson.phrases.forEach((p, j) => {
      if (!p.pronunciation && freshLesson.phrases[j] && freshLesson.phrases[j].pronunciation) {
        p.pronunciation = freshLesson.phrases[j].pronunciation;
      }
    });
  });
  return data;
}
// Bancos com seed antigo ainda têm as lições curtas (5 frases, quiz de 2):
// completa com as lições atuais do seed (12 frases, quiz de 4 e
// mini-diálogo em todos os níveis), sem recriar o banco — igual ao
// backfill de leitura, música e pronúncia acima. Os IDs das lições não
// mudam, então o progresso dos alunos e os certificados continuam
// válidos. A comparação usa as lições 1, 11 e 25 (uma por nível), para
// que uma atualização em qualquer nível seja detectada.
function ensureFreshLessons(data) {
  if (!data || !Array.isArray(data.lessons)) return data;
  const fresh = buildCourses().find(c => c.code === data.code);
  if (!fresh) return data;
  const same = (idx) => {
    const stored = data.lessons[idx];
    const freshLesson = fresh.lessons[idx];
    return stored && freshLesson &&
      stored.phrases.length === freshLesson.phrases.length &&
      JSON.stringify(stored.phrases) === JSON.stringify(freshLesson.phrases);
  };
  if (!same(0) || !same(10) || !same(24)) {
    data.lessons = fresh.lessons;
  }
  return data;
}
async function courseData(code) {
  const row = await db.get('SELECT * FROM courses WHERE code = ?', [code]);
  if (!row) return null;
  const data = typeof row.data_json === 'string' ? JSON.parse(row.data_json) : row.data_json;
  if (!data.characterGender) data.characterGender = CHARACTER_GENDER[data.character] || 'female';
  if (!data.reading) data.reading = READINGS[data.code];
  if (!data.music) data.music = MUSIC[data.code];
  // Idade dos Kids corrigida para 3 a 10 anos (antes 9 a 10) — ver publicCourse.
  if (data.kids) data.ageRange = '3 a 10 anos';
  // Leitura dos Kids corrigida (a Lili e o Max não têm mais idade fixa) — ver publicCourse.
  if (data.kids && data.reading && /nine years old|diez años/.test(data.reading.text || '')) data.reading = READINGS[data.code];
  return ensureFreshLessons(ensurePronunciation(data));
}
// ---------- Vencimento do acesso (30 dias da liberação) ----------
// Cada pagamento libera 30 dias de acesso, contados da liberação pelo
// dono (access_expires_at, gravado na ativação). O Pix não renova
// sozinho: vencido o prazo sem novo pagamento, o acesso encerra — as
// lições já concluídas e o certificado continuam visíveis (ver a rota
// do curso, que mantém as lições concluídas abertas, e as rotas de
// certificado, que não exigem assinatura ativa).
const ACCESS_DAYS = 30;
function accessExpiresAt(from = new Date()) {
  return new Date(from.getTime() + ACCESS_DAYS * 24 * 60 * 60 * 1000).toISOString();
}
// Acesso vigente: assinatura ativa e ainda dentro dos 30 dias. Sem data
// gravada conta como vigente — a migração em server/db.js grava a data
// dos registros antigos na subida do servidor, sem bloquear ninguém.
function isAccessActive(sub) {
  if (!sub || sub.status !== 'active') return false;
  if (!sub.access_expires_at) return true;
  const expires = new Date(sub.access_expires_at).getTime();
  return Number.isNaN(expires) || expires > Date.now();
}
// Status para exibição: ativa vencida aparece como 'expired' (vencida),
// para o aluno ver o pagamento de novo e o dono poder liberar de novo.
function effectiveSubStatus(sub) {
  return sub && sub.status === 'active' && !isAccessActive(sub) ? 'expired' : (sub && sub.status);
}
async function hasAccess(userId, courseCode) {
  const subs = await db.all("SELECT * FROM subscriptions WHERE user_id = ? AND status = 'active'", [userId]);
  return subs.some(s => isAccessActive(s) && (s.plan === 'all' || (s.plan === 'single' && s.course_code === courseCode)));
}

// ---------- Pontos e sequência de dias estudando ----------
// Pontos: 10 por lição concluída + 50 de bônus por prova do Avançado
// aprovada (uma vez por curso). Sequência: dias seguidos (calendário de
// São Paulo) com pelo menos uma lição concluída. Os dias ficam na tabela
// study_days (um por dia), gravados quando o aluno conclui uma lição.
// Se o aluno ainda não estudou hoje, a sequência mostra a corrida que
// terminou ontem — ela só quebra depois de um dia inteiro sem estudar.
const SP_TIMEZONE = 'America/Sao_Paulo';
const spDateFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: SP_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
function saoPauloDate(d = new Date()) { return spDateFormatter.format(d); }
function shiftDate(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
// Converte o updated_at do progresso (UTC: 'YYYY-MM-DD HH:MM:SS' no SQLite
// ou ISO no Postgres) para a data de São Paulo em que a lição foi feita.
function studyDateFromTimestamp(value) {
  if (!value) return null;
  let d;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(value)) {
    d = new Date(value.replace(' ', 'T') + 'Z'); // SQLite: sem fuso, é UTC
  } else {
    d = new Date(value);
  }
  if (Number.isNaN(d.getTime())) return null;
  return saoPauloDate(d);
}
async function recordStudyDay(userId, dateStr) {
  await db.run('INSERT INTO study_days (user_id, study_date) VALUES (?, ?) ON CONFLICT (user_id, study_date) DO NOTHING', [userId, dateStr]);
}
// Backfill (idempotente, roda na subida do servidor): preenche study_days
// com os dias das lições já concluídas, usando o updated_at de cada
// progresso. Nenhum dia é inventado: só entram dias com lição concluída
// e data registrada.
async function backfillStudyDays() {
  const rows = await db.all('SELECT user_id, updated_at FROM progress WHERE completed = ?', [true]);
  let count = 0;
  for (const row of rows) {
    const dateStr = studyDateFromTimestamp(row.updated_at);
    if (!dateStr) continue;
    await recordStudyDay(row.user_id, dateStr);
    count++;
  }
  if (count) console.log(`Pontos/sequência: ${count} dias de estudo recuperados do progresso antigo.`);
}
async function computeStudyStats(userId) {
  const lessons = await db.get('SELECT COUNT(*) AS c FROM progress WHERE user_id = ? AND completed = ?', [userId, true]);
  const lessonsCompleted = Number(lessons ? lessons.c : 0);
  const exams = await db.get("SELECT COUNT(DISTINCT course_code) AS c FROM quiz_attempts WHERE user_id = ? AND passed = ? AND level = 'avancado'", [userId, true]);
  const passedExams = Number(exams ? exams.c : 0);
  const points = lessonsCompleted * 10 + passedExams * 50;
  const dayRows = await db.all('SELECT study_date FROM study_days WHERE user_id = ? ORDER BY study_date', [userId]);
  const days = dayRows.map(r => String(r.study_date).slice(0, 10)).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d));
  const daySet = new Set(days);
  // Melhor sequência de todos os tempos.
  let bestStreak = 0;
  let run = 0;
  let prev = null;
  for (const d of days) {
    run = (prev && shiftDate(prev, 1) === d) ? run + 1 : 1;
    if (run > bestStreak) bestStreak = run;
    prev = d;
  }
  // Sequência atual: começa hoje se estudou hoje; senão, começa ontem.
  // Só é zero quando não estudou nem hoje nem ontem.
  let streakDays = 0;
  let cursor = saoPauloDate();
  if (!daySet.has(cursor)) cursor = shiftDate(cursor, -1);
  while (daySet.has(cursor)) { streakDays++; cursor = shiftDate(cursor, -1); }
  // "Acertou tudo" na Lição 1: selo de exibição (não abre lição paga).
  const perfectRows = await db.all('SELECT qp.course_code AS "courseCode", c.name AS "courseName" FROM quiz_perfect qp LEFT JOIN courses c ON c.code = qp.course_code WHERE qp.user_id = ? ORDER BY qp.created_at', [userId]);
  const perfectLessons = perfectRows.map(r => ({ courseCode: r.courseCode, courseName: r.courseName || r.courseCode }));
  return {
    points, lessonsCompleted, streakDays, bestStreak,
    daysStudied: days.length, lastStudyDay: days.length ? days[days.length - 1] : null,
    perfectLessons,
  };
}
// Pontos e sequência do aluno logado, calculados do progresso real.
app.get('/api/study-stats', authMiddleware, async (req, res) => {
  res.json(await computeStudyStats(req.user.id));
});

// ---------- Desafio "Acertou tudo" na Lição 1 ----------
// O aluno responde o treino da Lição 1 e o cliente envia as respostas;
// o SERVIDOR corrige de novo com o gabarito da lição (múltipla escolha
// pelo índice, digitada com a mesma tolerância da prova) e só grava o
// selo quando todas estão certas — uma só vez por curso. O selo é só
// exibição na conta do aluno: NÃO abre nenhuma lição paga e NÃO mexe
// em assinatura nenhuma. Lições 2–30 continuam exigindo assinatura
// ativa (hasAccess), com ou sem nota máxima.
app.post('/api/quiz-perfect', authMiddleware, async (req, res) => {
  const { courseCode, answers } = req.body || {};
  if (!courseCode || !Array.isArray(answers)) return res.status(400).json({ error: 'Informe o curso e as respostas.' });
  const data = await courseData(courseCode);
  if (!data) return res.status(404).json({ error: 'Curso não encontrado.' });
  const lesson1 = data.lessons.find(l => l.number === 1);
  const quiz = lesson1 ? lesson1.quiz : [];
  if (!quiz.length || answers.length !== quiz.length) return res.status(400).json({ error: 'Respostas incompletas.' });
  let score = 0;
  quiz.forEach((q, i) => {
    const a = answers[i];
    if (q.type === 'typing') {
      if (normalizeAnswer(a) && normalizeAnswer(a) === normalizeAnswer(q.answerText)) score++;
    } else if (a !== null && a !== undefined && a !== '' && Number(a) === q.answer) score++;
  });
  if (score !== quiz.length) return res.json({ perfect: false, score, total: quiz.length });
  await db.run('INSERT INTO quiz_perfect (user_id, course_code) VALUES (?, ?) ON CONFLICT (user_id, course_code) DO NOTHING', [req.user.id, courseCode]);
  res.json({ perfect: true, score, total: quiz.length, courseCode });
});

// ---------- Saúde ----------
app.get('/api/health', (req, res) => res.json({ ok: true, school: 'LINGOUP IDIOMAS' }));

// ---------- Migração temporária de banco (Render -> Neon) ----------
// Endpoint de uso único, protegido por token de ambiente. Sem
// MIGRATION_TOKEN e OLD_DATABASE_URL definidos, responde 404.
// Remover após a migração conferida.
app.post('/api/admin/migrate-db', async (req, res) => {
  const token = process.env.MIGRATION_TOKEN;
  if (!token || !process.env.OLD_DATABASE_URL) return res.status(404).json({ error: 'not found' });
  if (req.get('x-migration-token') !== token) return res.status(403).json({ error: 'forbidden' });
  try {
    const { migrate } = require('../scripts/migrate-to-neon');
    const report = await migrate({
      sourceUrl: process.env.OLD_DATABASE_URL,
      destUrl: process.env.DATABASE_URL,
      log: () => {},
    });
    res.json({ ok: true, report });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ---------- Contador de visitas ----------
// Quantas pessoas já entraram no site. O total fica guardado no banco
// (tabela site_counters), então sobrevive a reinícios do servidor —
// não é um número na memória. O site chama POST /api/visit uma vez por
// visita (o navegador guarda em sessionStorage que já contou nesta
// sessão, para recarregar a página não contar de novo) e GET /api/visits
// para mostrar o total no canto da tela.
app.post('/api/visit', async (req, res) => {
  const row = await db.get("SELECT * FROM site_counters WHERE key = 'visits'");
  if (row) {
    await db.run('UPDATE site_counters SET total = total + 1, updated_at = CURRENT_TIMESTAMP WHERE key = ?', ['visits']);
  } else {
    await db.run("INSERT INTO site_counters (key, total) VALUES ('visits', 1)");
  }
  const total = await db.get("SELECT total FROM site_counters WHERE key = 'visits'");
  res.json({ visits: total ? total.total : 1 });
});
app.get('/api/visits', async (req, res) => {
  const row = await db.get("SELECT total FROM site_counters WHERE key = 'visits'");
  res.json({ visits: row ? row.total : 0 });
});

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

// ---------- Esqueci minha senha (recuperação por e-mail) ----------
// O aluno informa o e-mail e recebe um link com token de validade curta
// (1 hora, uso único; no banco fica só o HASH do token). A resposta é
// sempre a mesma, exista a conta ou não — nunca revela se o e-mail está
// cadastrado. Sem a chave do Resend, nada quebra: o e-mail só não sai
// (fica registrado no log do servidor).
const forgotAttempts = new Map(); // ip+e-mail -> { count, firstAt }
app.post('/api/forgot-password', async (req, res) => {
  const generic = { message: 'Se esse e-mail estiver cadastrado, você receberá um link para redefinir a senha. Confira sua caixa de entrada (e o spam).' };
  try {
    const cleanEmail = String((req.body || {}).email || '').trim().toLowerCase();
    if (!cleanEmail) return res.json(generic);
    const key = `${req.ip || ''}|${cleanEmail}`;
    const now = Date.now();
    const attempt = forgotAttempts.get(key);
    if (attempt && now - attempt.firstAt < 15 * 60 * 1000) {
      attempt.count += 1;
      if (attempt.count > 5) return res.json(generic);
    } else {
      forgotAttempts.set(key, { count: 1, firstAt: now });
    }
    const user = await db.get('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const expiresAt = new Date(now + 60 * 60 * 1000).toISOString();
      await db.run('UPDATE password_resets SET used_at = CURRENT_TIMESTAMP WHERE user_id = ? AND used_at IS NULL', [user.id]);
      await db.run('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)', [user.id, tokenHash, expiresAt]);
      await sendPasswordResetEmail({ to: user.email, studentName: user.name, resetUrl: `${SITE_URL}/?reset_token=${token}` });
    }
  } catch (e) {
    console.error('[senha] Erro no esqueci-minha-senha:', e.message);
  }
  return res.json(generic);
});
// Redefine a senha a partir do link do e-mail. A nova senha respeita a
// mesma regra do cadastro (máximo 6 dígitos — ver validatePassword).
app.post('/api/reset-password', async (req, res) => {
  const { token, newPassword } = req.body || {};
  if (!token || !newPassword) return res.status(400).json({ error: 'Informe o link de redefinição e a nova senha.' });
  const pwError = validatePassword(newPassword);
  if (pwError) return res.status(400).json({ error: pwError });
  const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
  const reset = await db.get('SELECT * FROM password_resets WHERE token_hash = ?', [tokenHash]);
  if (!reset || reset.used_at || new Date(reset.expires_at).getTime() <= Date.now()) {
    return res.status(400).json({ error: 'Este link expirou ou já foi usado. Toque em "Esqueci minha senha" para receber um novo.' });
  }
  const hash = await hashPassword(newPassword);
  await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [hash, reset.user_id]);
  await db.run('UPDATE password_resets SET used_at = CURRENT_TIMESTAMP WHERE user_id = ? AND used_at IS NULL', [reset.user_id]);
  return res.json({ message: 'Senha redefinida com sucesso! Agora faça login com a nova senha.' });
});
app.get('/api/me', authMiddleware, async (req, res) => {
  const user = await db.get('SELECT id, name, email, created_at FROM users WHERE id = ?', [req.user.id]);
  const subs = await db.all('SELECT id, user_id, plan, course_code, price_cents, status, payment_method, access_expires_at, access_source, created_at FROM subscriptions WHERE user_id = ?', [req.user.id]);
  // Ativa vencida (passaram os 30 dias) aparece como 'expired', para o
  // site mostrar o pagamento de novo em vez de esconder como se estivesse
  // tudo liberado.
  res.json({ user, subscriptions: subs.map(s => ({ ...s, status: effectiveSubStatus(s) })) });
});

// ---------- Minha conta / Configurações ----------
// Tudo aqui é do próprio aluno logado: ele só muda ou apaga A PRÓPRIA
// conta — o id vem do token, nunca do corpo da requisição. A conta do
// dono (e-mail Borgex.sualoja@gmail.com) não pode ser apagada por aqui:
// a escola precisa dela para o Painel do dono (403).
app.patch('/api/account', authMiddleware, async (req, res) => {
  const name = String((req.body || {}).name || '').trim();
  if (!name || name.length > 100) return res.status(400).json({ error: 'Informe um nome válido (até 100 caracteres).' });
  await db.run('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);
  const user = await db.get('SELECT id, name, email, created_at FROM users WHERE id = ?', [req.user.id]);
  res.json({ message: 'Nome alterado com sucesso!', user });
});
app.post('/api/account/change-password', authMiddleware, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Informe a senha atual e a nova senha.' });
  const pwError = validatePassword(newPassword);
  if (pwError) return res.status(400).json({ error: pwError });
  const user = await db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!user) return res.status(404).json({ error: 'Conta não encontrada.' });
  if (!(await checkPassword(currentPassword, user.password_hash))) {
    return res.status(401).json({ error: 'Senha atual incorreta. Confira e tente de novo.' });
  }
  const hash = await hashPassword(newPassword);
  await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
  res.json({ message: 'Senha alterada com sucesso!' });
});
// Apaga TODOS os dados de uma conta (progresso, assinaturas, dias de
// estudo, provas, selos, certificados e depoimentos) e a conta em si.
// Usado tanto pela exclusão do próprio aluno quanto pela exclusão feita
// pelo dono no Painel do dono — o resultado é o mesmo nos dois casos.
async function deleteUserAccount(userId) {
  await db.run('DELETE FROM progress WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM subscriptions WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM study_days WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM quiz_attempts WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM quiz_perfect WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM certificates WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM testimonials WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM users WHERE id = ?', [userId]);
}
// Registro das contas excluídas: nome, e-mail, motivo e quem excluiu
// ('owner' = o dono, no Painel do dono; 'self' = o próprio aluno).
// O registro fica na tabela account_deletions e aparece no painel.
async function logAccountDeletion(name, email, reason, deletedBy) {
  await db.run('INSERT INTO account_deletions (name, email, reason, deleted_by) VALUES (?, ?, ?, ?)',
    [String(name || ''), String(email || ''), String(reason || ''), deletedBy === 'self' ? 'self' : 'owner']);
}
app.delete('/api/account', authMiddleware, async (req, res) => {
  const { password, reason } = req.body || {};
  if (!password) return res.status(400).json({ error: 'Informe sua senha para confirmar.' });
  // O motivo é obrigatório: sem ele, a conta não é apagada.
  const cleanReason = String(reason || '').trim();
  if (!cleanReason) return res.status(400).json({ error: 'Informe o motivo da sua saída para continuar.' });
  if (cleanReason.length > 500) return res.status(400).json({ error: 'O motivo deve ter até 500 caracteres.' });
  const user = await db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!user) return res.status(404).json({ error: 'Conta não encontrada.' });
  if (String(user.email).toLowerCase() === OWNER_EMAIL) {
    return res.status(403).json({ error: 'A conta do dono da escola não pode ser apagada por aqui.' });
  }
  if (!(await checkPassword(password, user.password_hash))) {
    return res.status(401).json({ error: 'Senha incorreta. A conta não foi apagada.' });
  }
  await deleteUserAccount(req.user.id);
  await logAccountDeletion(user.name, user.email, cleanReason, 'self');
  res.json({ message: 'Sua conta foi apagada. Até logo!' });
});

// ---------- Cursos ----------
app.get('/api/courses', async (req, res) => {
  const rows = await db.all('SELECT * FROM courses ORDER BY name');
  res.json(rows.map(publicCourse));
});

app.get('/api/courses/:code', optionalAuthMiddleware, async (req, res) => {
  const data = await courseData(req.params.code);
  if (!data) return res.status(404).json({ error: 'Curso não encontrado.' });
  // 1ª lição grátis: o conteúdo das lições 2–30 só vai para quem tem
  // acesso pago ao curso (assinatura ativa). Sem acesso, o aluno vê só
  // os títulos das lições pagas, com locked: true — o conteúdo (frases
  // e treino) não vaza pela API. A Lição 1 vai completa para todo mundo. Exceção: a lição que o próprio aluno já concluiu vai completa, para rever quando quiser, mesmo sem assinatura ativa.
  const access = req.user ? await hasAccess(req.user.id, req.params.code) : false; const doneLessons = new Set((req.user ? await db.all('SELECT lesson_id FROM progress WHERE user_id = ? AND course_code = ? AND completed = ?', [req.user.id, req.params.code, true]) : []).map(r => r.lesson_id)); // Lição concluída fica aberta para sempre, mesmo sem assinatura ativa
  if (access) return res.json(data);
  res.json({
    ...data,
    lessons: data.lessons.map(l => (l.number === 1 || doneLessons.has(String(l.number)) || doneLessons.has(l.id)) ? l : {
      ...l, phrases: [], quiz: [], dialogue: [], locked: true,
    }),
  });
});

// ---------- Acesso pago ao curso ----------
// Diz se o aluno logado tem acesso pago a um curso (assinatura ativa:
// plano "all" ou plano "single" daquele curso). A 1ª lição é grátis e
// não precisa de acesso; as lições 2–30 precisam.
app.get('/api/access/:courseCode', authMiddleware, async (req, res) => {
  const subs = await db.all("SELECT * FROM subscriptions WHERE user_id = ? AND status = 'active'", [req.user.id]);
  const match = subs.find(s => isAccessActive(s) && (s.plan === 'all' || (s.plan === 'single' && s.course_code === req.params.courseCode)));
  res.json({ courseCode: req.params.courseCode, hasAccess: !!match, plan: match ? match.plan : null, accessExpiresAt: match ? match.access_expires_at : null });
});

// ---------- Meu acesso (para esconder o pagamento do que já foi pago) ----------
// O aluno logado vê de uma vez tudo que já tem liberado: se tem o plano
// "all" (todos os cursos) e a lista de cursos do plano "single". O site
// usa isso para NÃO mostrar o QR Code Pix de um curso/plano que o aluno
// já pagou — depois de liberado, o pagamento some e as aulas abrem.
app.get('/api/my-access', authMiddleware, async (req, res) => {
  // Só acesso vigente (dentro dos 30 dias): vencido, o pagamento volta
  // a aparecer para o aluno renovar quando quiser.
  const subs = (await db.all("SELECT * FROM subscriptions WHERE user_id = ? AND status = 'active'", [req.user.id])).filter(isAccessActive);
  const hasAll = subs.some(s => s.plan === 'all');
  const courses = [...new Set(subs.filter(s => s.plan === 'single' && s.course_code).map(s => s.course_code))];
  res.json({ hasAll, courses });
});

// ---------- Formas de pagamento ----------
// Pix manual com a chave da escola continua sempre disponível. Quando
// ASAAS_API_KEY + ASAAS_WEBHOOK_TOKEN estão configurados no servidor,
// aparece também o Asaas Checkout (Pix ou cartão na página segura do
// Asaas). O aluno nunca digita cartão nem CPF neste site.
function paymentMethodsList() {
  const methods = [
    { id: 'pix', label: 'Pix', status: 'active', note: 'Pague por Pix no checkout do site. Depois da confirmação do pagamento, o acesso é liberado.' },
  ];
  if (asaas.isConfigured()) {
    methods.push({
      id: 'asaas',
      label: 'Pix ou cartão pelo Asaas',
      status: 'active',
      note: 'Pague por Pix, cartão de crédito ou débito na página segura do Asaas. Depois da confirmação do pagamento, toque em “Já paguei — verificar liberação”.',
    });
  }
  return methods;
}

app.get('/api/payment-methods', (req, res) => res.json(paymentMethodsList()));

// Assinatura pendente já existente do aluno para o mesmo plano/curso
// (reutilizada em vez de criar outra). Isso também corrige o bug antigo
// do plano "all": inserir 2 vezes criava 2 linhas pendentes, porque o
// ON CONFLICT não casa course_code NULL — aqui a comparação é feita em
// JavaScript, com NULL tratado como null dos dois lados.
async function findPendingSubscription(userId, plan, courseCode) {
  const rows = await db.all("SELECT * FROM subscriptions WHERE user_id = ? AND status = 'pending'", [userId]);
  const want = plan === 'single' ? courseCode : null;
  return rows.find(s => s.plan === plan && (s.course_code || null) === (want || null));
}
async function findOrCreatePendingSubscription(userId, plan, courseCode, method) {
  const existing = await findPendingSubscription(userId, plan, courseCode);
  if (existing) return existing;
  // Renovação: a linha do mesmo plano/curso pode já existir vencida
  // (passaram os 30 dias) ou cancelada — a tabela é única por
  // aluno/plano/curso, então ela volta a pendente para o dono liberar
  // de novo após o novo pagamento, em vez de inserir outra e quebrar.
  // Acesso ainda vigente nunca é rebaixado para pendente.
  const want = plan === 'single' ? courseCode : null;
  const rows = await db.all('SELECT * FROM subscriptions WHERE user_id = ?', [userId]);
  const previous = rows.find(s => s.plan === plan && (s.course_code || null) === (want || null));
  if (previous) {
    if (isAccessActive(previous)) return previous;
    await db.run(
      `UPDATE subscriptions SET status = 'pending', price_cents = ?, payment_method = ?, pix_key = ?, access_expires_at = NULL, access_source = NULL, access_grant_attempt_id = NULL, created_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [PLANS[plan].priceCents, method, PIX_KEY, previous.id]);
    return db.get('SELECT * FROM subscriptions WHERE id = ?', [previous.id]);
  }
  const info = await db.run(`INSERT INTO subscriptions (user_id, plan, course_code, price_cents, status, payment_method, pix_key)
    VALUES (?, ?, ?, ?, 'pending', ?, ?)`,
    [userId, plan, plan === 'single' ? courseCode : null, PLANS[plan].priceCents, method, PIX_KEY]);
  return db.get('SELECT * FROM subscriptions WHERE id = ?', [info.lastInsertRowid]);
}

// ---------- Assinatura / Pix (manual: sem confirmação automática) ----------
// ---------- Assinatura / Pix (manual: sem confirmação automática) ----------
// Só Pix, por decisão do dono da escola: qualquer outra forma de
// pagamento é recusada com 400. O aluno paga com a chave Pix (ou o QR
// Code) e a escola confere o pagamento e libera o acesso à mão.
app.post('/api/subscribe', authMiddleware, async (req, res) => {
  const { plan, courseCode, paymentMethod } = req.body || {};
  const method = paymentMethod || 'pix';
  if (method !== 'pix') return res.status(400).json({ error: 'Use o checkout do site (Pix, crédito ou débito pelo Asaas), quando ele aparecer.' });
  if (!PLANS[plan]) return res.status(400).json({ error: 'Plano inválido.' });
  if (plan === 'single' && !(await courseData(courseCode))) return res.status(400).json({ error: 'Escolha um curso.' });
  await findOrCreatePendingSubscription(req.user.id, plan, courseCode, 'pix');
  return res.json({
    message: 'Assinatura criada como pendente. Conclua o pagamento no checkout do site e aguarde a liberação.',
    plan, priceCents: PLANS[plan].priceCents, paymentMethod: 'pix',
    note: 'O pagamento é feito no checkout do site. A escola confere o pagamento e libera o acesso.',
  });
});


// ---------- Checkout Asaas (Pix/cartão hospedado) ----------
// Cria/reaproveita a assinatura pendente e gera um checkout avulso de
// 30 dias (sem recorrência automática). A resposta só traz a URL do
// Asaas; o acesso só abre depois do webhook confirmado.
app.post('/api/asaas/checkout', authMiddleware, async (req, res) => {
  const { plan, courseCode, customerData, method } = req.body || {};
  if (!PLANS[plan]) return res.status(400).json({ error: 'Plano inválido.' });
  let courseName = null;
  if (plan === 'single') {
    const course = await courseData(courseCode);
    if (!course) return res.status(400).json({ error: 'Escolha um curso.' });
    courseName = course.name;
  }
  if (!asaas.isConfigured()) {
    return res.status(503).json({ error: 'Pagamento pelo Asaas ainda não está ligado. Tente novamente mais tarde abaixo.' });
  }
  try {
    const subscription = await findOrCreatePendingSubscription(req.user.id, plan, courseCode, 'pix');
    // Com o formulário preenchido no site, gera a cobrança e manda para
    // a página segura do Asaas (Pix, crédito ou débito). Sem formulário,
    // mantém o checkout hospedado.
    const checkout = customerData
      ? await asaas.createInvoicePayment({
        subscription,
        planLabel: PLANS[plan].label,
        courseName,
        amountCents: PLANS[plan].priceCents,
        customerData,
        method,
      })
      : await asaas.createCheckout({
        subscription,
        planLabel: PLANS[plan].label,
        courseName,
        amountCents: PLANS[plan].priceCents,
      });
    return res.json({
      message: 'Checkout do Asaas criado. Conclua o pagamento na página segura do Asaas.',
      plan,
      priceCents: PLANS[plan].priceCents,
      paymentMethod: 'asaas',
      checkoutUrl: checkout.checkoutUrl,
      expiresAt: checkout.expiresAt,
      note: 'Voltar para esta página não confirma o pagamento. Depois de pagar, toque em “Já paguei — verificar liberação”.',
    });
  } catch (e) {
    return res.status(e.status || 502).json({ error: e.message || 'Não foi possível criar o checkout do Asaas.' });
  }
});

// Webhook do Asaas: sem login, autenticado pelo header
// asaas-access-token (ASAAS_WEBHOOK_TOKEN). Responde 200 para evento
// processado/ignorado/duplicado e 500 só quando vale repetir depois.
app.post('/api/webhooks/asaas', async (req, res) => {
  if (!asaas.webhookConfigured()) {
    return res.status(503).json({ error: 'Webhook do Asaas não configurado.' });
  }
  if (!asaas.verifyWebhookToken(req.get('asaas-access-token'))) {
    return res.status(401).json({ error: 'Token do webhook inválido.' });
  }
  try {
    const result = await asaas.processWebhook(req.body || {});
    return res.status(200).json({ ok: true, duplicate: !!result.duplicate, action: result.action });
  } catch (e) {
    console.error('[asaas] Falha ao processar webhook:', e.code || e.message);
    return res.status(e.status && e.status < 500 ? e.status : 500).json({ error: 'Falha ao processar o evento.' });
  }
});

// Estado de uma assinatura (do próprio aluno logado).
app.get('/api/subscribe/:id', authMiddleware, async (req, res) => {
  const sub = await db.get('SELECT * FROM subscriptions WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!sub) return res.status(404).json({ error: 'Assinatura não encontrada.' });
  res.json({
    id: sub.id, plan: sub.plan, courseCode: sub.course_code,
    priceCents: sub.price_cents, status: effectiveSubStatus(sub), accessExpiresAt: sub.access_expires_at || null,
    paymentMethod: sub.payment_method,
  });
});

// Liberação manual (uso interno da escola — em produção, proteger com senha de administrador).
// ATENÇÃO: a autoativação pelo próprio aluno foi REMOVIDA. Antes, qualquer
// aluno logado ativava a própria assinatura pendente sem pagar (o UPDATE
// casava user_id = req.user.id). Agora esta rota sempre devolve 403: só o
// dono libera o acesso, pelo Painel do dono (POST /api/admin/...).
app.post('/api/subscribe/:id/activate', authMiddleware, async (req, res) => {
  return res.status(403).json({ error: 'Só a escola libera o acesso, depois de confirmar o pagamento por Pix. Pague com a chave Pix e toque em "Já paguei — verificar liberação" na lição.' });
});

// ---------- Notificação "suas lições estão liberadas" ----------
// Quando o dono libera o acesso, o aluno é avisado de dois jeitos: uma
// notificação dentro do site (aparece quando ele entrar/logar, uma vez,
// com botão para começar a estudar) e um e-mail pelo Resend (quando a
// chave estiver configurada; sem ela, só fica no log — ver email.js).
// Nada aqui pode travar a liberação: qualquer falha só vai para o log.
async function notifyAccessReleased(sub) {
  try {
    const student = await db.get('SELECT id, name, email FROM users WHERE id = ?', [sub.user_id]);
    if (!student) return;
    let courseName = null;
    if (sub.plan === 'single' && sub.course_code) {
      const course = await db.get('SELECT name FROM courses WHERE code = ?', [sub.course_code]);
      courseName = course ? course.name : sub.course_code;
    }
    const planLabel = PLANS[sub.plan] ? PLANS[sub.plan].label : sub.plan;
    const title = '🎉 Suas lições estão liberadas!';
    const message = courseName
      ? `Suas lições de ${courseName} estão liberadas para estudo por 30 dias. Bons estudos!`
      : 'Você tem acesso a todos os 10 cursos (incluindo Kids) por 30 dias. Bons estudos!';
    await db.run('DELETE FROM notifications WHERE subscription_id = ? AND seen_at IS NULL', [sub.id]);
    await db.run(
      'INSERT INTO notifications (user_id, subscription_id, type, title, message, plan, course_code) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [student.id, sub.id, 'access_released', title, message, sub.plan, sub.course_code || null]);
    sendAccessReleasedEmail({ to: student.email, studentName: student.name, planLabel, courseName }).catch((e) => console.error('[notificação] Falha ao enviar e-mail de liberação:', e.message));
  } catch (e) {
    console.error('[notificação] Falha ao avisar liberação de acesso:', e.message);
  }
}
// Notificações não vistas do aluno logado. Só mostra se o acesso ainda
// estiver vigente (não avisa "liberado" de um acesso já vencido/cancelado).
app.get('/api/notifications', authMiddleware, async (req, res) => {
  const rows = await db.all(`SELECT n.*, s.status AS sub_status, s.access_expires_at AS sub_expires_at
    FROM notifications n
    LEFT JOIN subscriptions s ON s.id = n.subscription_id
    WHERE n.user_id = ? AND n.seen_at IS NULL
    ORDER BY n.id ASC`, [req.user.id]);
  const notifications = rows
    .filter(n => !n.subscription_id || isAccessActive({ status: n.sub_status, access_expires_at: n.sub_expires_at }))
    .map(n => ({ id: n.id, type: n.type, title: n.title, message: n.message, plan: n.plan, courseCode: n.course_code, createdAt: n.created_at }));
  res.json({ notifications });
});
// Marca a notificação como vista: ela não aparece de novo nas próximas visitas.
app.post('/api/notifications/:id/seen', authMiddleware, async (req, res) => {
  await db.run('UPDATE notifications SET seen_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ? AND seen_at IS NULL', [req.params.id, req.user.id]);
  res.json({ message: 'Notificação marcada como vista.' });
});
// ---------- Painel do dono (só o dono, e-mail Borgex.sualoja@gmail.com) ----------
// Lista todas as assinaturas (pendentes primeiro, mais recentes primeiro)
// para o dono conferir o Pix recebido e liberar o acesso de cada aluno.
app.get('/api/admin/subscriptions', authMiddleware, ownerOnly, async (req, res) => {
  const rows = await db.all(`SELECT s.id, s.user_id, s.plan, s.course_code, s.price_cents, s.status,
      s.payment_method, s.created_at, s.access_expires_at, s.access_source,
      u.name AS student_name, u.email AS student_email,
      c.name AS course_name,
      pa.status AS asaas_status, pa.billing_type AS asaas_billing_type,
      pa.payment_id AS asaas_payment_id, pa.checkout_id AS asaas_checkout_id,
      pa.created_at AS asaas_created_at
    FROM subscriptions s
    JOIN users u ON u.id = s.user_id
    LEFT JOIN courses c ON c.code = s.course_code
    LEFT JOIN payment_attempts pa ON pa.id = (
      SELECT pa2.id FROM payment_attempts pa2
      WHERE pa2.subscription_id = s.id
      ORDER BY pa2.created_at DESC, pa2.id DESC
      LIMIT 1
    )
    ORDER BY CASE WHEN s.status = 'pending' THEN 0 WHEN s.status = 'active' THEN 1 ELSE 2 END, s.created_at DESC, s.id DESC`);
  const fmt = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  res.json({
    subscriptions: rows.map(s => ({
      id: s.id,
      studentName: s.student_name,
      studentEmail: s.student_email,
      courseCode: s.course_code,
      courseName: s.plan === 'all' ? 'Todos os cursos' : (s.course_name || s.course_code || ''),
      plan: s.plan,
      planLabel: PLANS[s.plan] ? PLANS[s.plan].label : s.plan,
      priceCents: s.price_cents,
      amountBRL: Number((s.price_cents / 100).toFixed(2)),
      status: effectiveSubStatus(s), accessExpiresAt: s.access_expires_at || null, accessExpiresAtSaoPaulo: s.access_expires_at ? fmt.format(new Date(s.access_expires_at)) : null,
      paymentMethod: s.payment_method,
      accessSource: s.access_source || null,
      asaasStatus: s.asaas_status || null,
      asaasBillingType: s.asaas_billing_type || null,
      asaasPaymentId: s.asaas_payment_id || null,
      asaasCheckoutId: s.asaas_checkout_id || null,
      createdAt: s.created_at,
      createdAtSaoPaulo: fmt.format(new Date(s.created_at)),
    })),
  });
});

// Liberar o acesso de um aluno (só o dono). A assinatura passa a ativa e
// o aluno vê as lições abertas ao tocar em "Já paguei — verificar liberação".
// Também serve para LIBERAR NOVAMENTE uma assinatura cancelada: o UPDATE
// não filtra por status, então um cancelado volta a ativo.
app.post('/api/admin/subscriptions/:id/activate', authMiddleware, ownerOnly, async (req, res) => {
  const sub = await db.get('SELECT * FROM subscriptions WHERE id = ?', [req.params.id]);
  if (!sub) return res.status(404).json({ error: 'Assinatura não encontrada.' });
  // Cada pagamento libera 30 dias contados desta liberação.
  await db.run("UPDATE subscriptions SET status = 'active', access_expires_at = ?, access_source = 'manual', access_grant_attempt_id = NULL WHERE id = ?", [accessExpiresAt(), req.params.id]);
  const updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [req.params.id]);
  // Avisa o aluno: notificação dentro do site + e-mail pelo Resend
  // (sem a chave, o e-mail só fica no log). Nunca trava a liberação.
  await notifyAccessReleased(updated);
  res.json({ message: 'Acesso liberado por 30 dias! O aluno já pode estudar.', subscription: { id: updated.id, status: updated.status, plan: updated.plan, courseCode: updated.course_code, accessExpiresAt: updated.access_expires_at } });
});

// Cancelar o acesso de um aluno (só o dono): uma assinatura pendente ou
// ativa vira 'cancelled'. O aluno perde o acesso na hora — hasAccess() só
// conta status='active', e a prova do Avançado também exige acesso ativo —
// e o dono pode desfazer liberando de novo pelo activate acima.
// Cancelar uma assinatura já cancelada não dá erro: devolve sucesso.
app.post('/api/admin/subscriptions/:id/cancel', authMiddleware, ownerOnly, async (req, res) => {
  const sub = await db.get('SELECT * FROM subscriptions WHERE id = ?', [req.params.id]);
  if (!sub) return res.status(404).json({ error: 'Assinatura não encontrada.' });
  await db.run("UPDATE subscriptions SET status = 'cancelled' WHERE id = ?", [req.params.id]);
  await db.run('DELETE FROM notifications WHERE subscription_id = ? AND seen_at IS NULL', [req.params.id]);
  const updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [req.params.id]);
  res.json({ message: 'Acesso cancelado. O aluno não consegue mais abrir as lições deste curso.', subscription: { id: updated.id, status: updated.status, plan: updated.plan, courseCode: updated.course_code } });
});

// Excluir um acesso para sempre (só o dono): apaga o registro da
// assinatura (pendente, ativa ou cancelada). A CONTA do aluno NÃO é
// apagada — só o acesso some. Sem a assinatura, o aluno perde o acesso
// ao curso na hora (hasAccess só conta status='active').
app.delete('/api/admin/subscriptions/:id', authMiddleware, ownerOnly, async (req, res) => {
  const sub = await db.get('SELECT * FROM subscriptions WHERE id = ?', [req.params.id]);
  if (!sub) return res.status(404).json({ error: 'Assinatura não encontrada.' });
  await db.run('DELETE FROM notifications WHERE subscription_id = ?', [req.params.id]);
  await db.run('DELETE FROM subscriptions WHERE id = ?', [req.params.id]);
  res.json({ message: 'Acesso excluído para sempre. A conta do aluno não foi apagada.' });
});

// Excluir a conta de um aluno (só o dono): o motivo é obrigatório e a
// exclusão fica registrada em account_deletions. A conta do dono nunca
// pode ser apagada por aqui. Apaga os mesmos dados da exclusão feita
// pelo próprio aluno (progresso, assinaturas, certificados etc.).
app.delete('/api/admin/students/:id', authMiddleware, ownerOnly, async (req, res) => {
  const { reason } = req.body || {};
  const cleanReason = String(reason || '').trim();
  if (!cleanReason) return res.status(400).json({ error: 'Informe o motivo da exclusão.' });
  if (cleanReason.length > 500) return res.status(400).json({ error: 'O motivo deve ter até 500 caracteres.' });
  const target = await db.get('SELECT id, name, email FROM users WHERE id = ?', [req.params.id]);
  if (!target) return res.status(404).json({ error: 'Aluno não encontrado.' });
  if (String(target.email).toLowerCase() === OWNER_EMAIL) {
    return res.status(403).json({ error: 'A conta do dono da escola não pode ser apagada.' });
  }
  await deleteUserAccount(target.id);
  await logAccountDeletion(target.name, target.email, cleanReason, 'owner');
  res.json({ message: 'Conta do aluno excluída.' });
});

// Contas excluídas (só o dono): nome, e-mail, motivo, quem excluiu e
// data/hora de São Paulo, das mais recentes para as mais antigas.
app.get('/api/admin/account-deletions', authMiddleware, ownerOnly, async (req, res) => {
  const rows = await db.all('SELECT * FROM account_deletions ORDER BY created_at DESC, id DESC');
  const fmt = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  res.json({
    deletions: rows.map(r => ({
      id: r.id,
      name: r.name,
      email: r.email,
      reason: r.reason,
      deletedBy: r.deleted_by,
      deletedByLabel: r.deleted_by === 'self' ? 'Excluída pelo próprio aluno' : 'Excluída pelo dono',
      createdAt: r.created_at,
      createdAtSaoPaulo: fmt.format(new Date(r.created_at)),
    })),
  });
});

// ---------- Alunos do Painel do dono ----------
// Quantos alunos há e quem está estudando: resumo + lista de alunos
// (nunca a conta do dono), com cursos ativos, lições concluídas, pontos,
// sequência e último dia de estudo. Reusa computeStudyStats — as mesmas
// regras dos pontos/sequência do aluno (10 por lição + 50 por prova do
// Avançado aprovada, sequência de dias seguidos no calendário de São
// Paulo). Nenhum dia de estudo é inventado: só entram os dias gravados
// em study_days. Nunca devolve hash de senha nem token.
app.get('/api/admin/students', authMiddleware, ownerOnly, async (req, res) => {
  const users = await db.all('SELECT id, name, email, created_at FROM users WHERE LOWER(email) != ? ORDER BY created_at DESC', [OWNER_EMAIL]);
  const today = saoPauloDate();
  const weekAgo = shiftDate(today, -6); // últimos 7 dias, incluindo hoje
  const fmtDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' });
  // Formata uma data 'YYYY-MM-DD' sem deixar o fuso mudar o dia: meio-dia
  // UTC é de manhã em São Paulo, então o dia formatado é o mesmo.
  const fmtDay = (d) => {
    if (!d) return null;
    const [y, m, day] = String(d).slice(0, 10).split('-').map(Number);
    if (!y || !m || !day) return null;
    return fmtDate.format(new Date(Date.UTC(y, m - 1, day, 12)));
  };
  const students = [];
  for (const u of users) {
    const stats = await computeStudyStats(u.id);
    const subs = (await db.all(`SELECT s.plan, s.course_code, s.status, s.access_expires_at, c.name AS course_name
      FROM subscriptions s LEFT JOIN courses c ON c.code = s.course_code
      WHERE s.user_id = ? AND s.status = 'active'`, [u.id])).filter(isAccessActive);
    const hasAll = subs.some(s => s.plan === 'all');
    const courses = hasAll ? [] : subs.filter(s => s.plan === 'single').map(s => ({ code: s.course_code, name: s.course_name || s.course_code }));
    const last = stats.lastStudyDay;
    const status = last === today ? 'today' : (last && last >= weekAgo ? 'week' : 'inactive');
    const statusLabel = status === 'today' ? '🟢 Estudando hoje' : (status === 'week' ? '🟡 Estudou esta semana' : '⚪ Inativo');
    students.push({
      id: u.id,
      name: u.name, email: u.email,
      registeredAt: fmtDay(studyDateFromTimestamp(u.created_at)),
      hasAll, courses,
      lessonsCompleted: stats.lessonsCompleted,
      points: stats.points,
      streakDays: stats.streakDays, bestStreak: stats.bestStreak,
      lastStudyDay: last,
      lastStudyDayFormatted: fmtDay(last) || 'nunca estudou',
      status, statusLabel,
    });
  }
  // Mais recentemente ativos primeiro; quem nunca estudou vai por último.
  students.sort((a, b) => {
    if (a.lastStudyDay && b.lastStudyDay) return a.lastStudyDay < b.lastStudyDay ? 1 : -1;
    if (a.lastStudyDay) return -1;
    if (b.lastStudyDay) return 1;
    return 0;
  });
  res.json({
    summary: {
      totalStudents: students.length,
      activeSubscribers: students.filter(s => s.hasAll || s.courses.length > 0).length,
      studyingToday: students.filter(s => s.status === 'today').length,
      studyingThisWeek: students.filter(s => s.status === 'today' || s.status === 'week').length,
    },
    students,
  });
});

// ---------- Conversa aberta com o professor (IA) ----------
// O aluno dialoga abertamente com o professor no idioma estudado: o
// professor responde livremente, corrige os erros com carinho e faz uma
// pergunta para a conversa continuar.
//
// ⚠️ HONESTIDADE: não existe diálogo aberto grátis e sem chave. Nenhum
// serviço de IA de verdade funciona sem uma chave de API (mesmo o plano
// gratuito do Gemini exige criar uma chave na conta do Miguel). Por isso
// este endpoint tem DOIS modos:
//
// 1) MODO ABERTO (quando LLM_API_KEY está definida): o servidor chama o
//    modelo (OpenAI ou Gemini, conforme LLM_PROVIDER) com o prompt de
//    professor de cada personagem, e devolve a resposta livre dele, com
//    tradução e correção. É esse modo que faz o diálogo aberto de verdade.
// 2) MODO GUIADO (sem chave — o modo atual): o servidor NÃO finge
//    entender o texto livre. Ele responde com frases das lições do curso,
//    faz uma pergunta do banco de frases para a conversa continuar e, só
//    quando o erro é inequívoco (tabela abaixo, de erros comuns e certos),
//    mostra uma correção. A resposta vem com mode: 'guided' e uma nota
//    explicando que o diálogo aberto ainda não está ativado, para o aluno
//    não achar que está falando com uma IA que entende tudo.
//
// Nada aqui cria conta, pede chave ou paga nada: a chave só existe se o
// Miguel criar a conta dele no provedor e colocar a chave nas variáveis
// de ambiente (ver README.md e .env.example).
const LLM_PROVIDER = (process.env.LLM_PROVIDER || 'openai').toLowerCase();
const LLM_API_KEY = process.env.LLM_API_KEY || '';
const LLM_MODEL = process.env.LLM_MODEL || (LLM_PROVIDER === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini');

function teacherPrompt(course) {
  const genderWord = course.characterGender === 'male' ? 'professor' : 'professora';
  return `Você é ${course.character}, ${genderWord} de ${course.name} da escola LINGOUP IDIOMAS, de ${course.city}. ` +
    `Converse com o aluno SOMENTE em ${course.name} (nunca em português, exceto no campo "translation"). ` +
    `Seja caloroso(a) e natural, como uma aula frente a frente. Use frases curtas e vocabulário adequado a quem está aprendendo. ` +
    `Se o aluno errar, corrija com carinho no campo "correction": mostre a forma certa e explique em uma frase curta. ` +
    `Se não houver erro, deixe "correction" como null. Termine sempre com uma pergunta para a conversa continuar. ` +
    `Responda SOMENTE com JSON neste formato exato: {"reply": "sua resposta em ${course.name}", "translation": "tradução da resposta em português", "correction": "correção ou null"}.`;
}

// Correções certas e inequívocas, de erros comuns — NÃO é "entendimento"
// de texto livre: só dispara quando o padrão exato aparece na mensagem.
const COMMON_CORRECTIONS = [
  { lang: 'en', pattern: /\bme name is\b/i, correction: 'Diga "My name is ..." (meu nome é ...), e não "Me name is".' },
  { lang: 'en', pattern: /\bi (am|have|like|live|want|love|work|study)\b/, correction: 'O pronome "I" (eu) é sempre com letra maiúscula em inglês: "I am", "I like".' },
  { lang: 'es', pattern: /como estas\??$/i, correction: 'O certo é "¿Cómo estás?" — com acento no "ó" e ponto de interrogação no começo e no fim.' },
  { lang: 'es', pattern: /\btengo .* anos\b/i, correction: 'Idade em espanhol é com "años": "Tengo 20 años".' },
  { lang: 'pt', pattern: /\bvoce\b/i, correction: 'O certo é "você", com acento circunflexo.' },
  { lang: 'pt', pattern: /\bnao\b/i, correction: 'O certo é "não", com til.' },
  { lang: 'fr', pattern: /je mappelle/i, correction: 'O certo é "Je m\'appelle" — com apóstrofo e dois "p".' },
  { lang: 'de', pattern: /ich heisse/i, correction: 'O certo é "Ich heiße" — com "ß" (eszett).' },
];
const GUIDED_NOTE = 'Modo guiado: o diálogo aberto com IA ainda não está ativado. Por enquanto, o professor responde com frases das lições e perguntas do curso. Para conversar livremente, a escola precisa ligar a IA (uma chave de API no nome do Miguel).';

function normalizeForMatch(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,'"]/g, '').trim();
}
// Normalização tolerante para corrigir respostas DIGITADAS: ignora
// maiúsculas/minúsculas, espaços extras, acentos e pontuação. Assim
// "cafe", "Café!" e "café" valem o mesmo; letras de outros alfabetos
// (cirílico, árabe, japonês) passam intactas, só sem a pontuação.
function normalizeAnswer(s) {
  return String(s || '').trim().toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ').trim();
}
function guidedReply(course, message, history) {
  const pool = course.lessons.flatMap(l => l.phrases);
  const questions = pool.filter(p => /[?？]$/.test(p.text.trim()));
  const normMsg = normalizeForMatch(message);
  // Correção só quando o erro é certo (tabela acima).
  const langCode = String(course.lang || '').slice(0, 2);
  const hit = COMMON_CORRECTIONS.find(c => c.lang === langCode && c.pattern.test(message));
  const correction = hit ? hit.correction : null;
  // Se o aluno escreveu uma frase das lições, reconhece e continua.
  let idx = pool.findIndex(p => normalizeForMatch(p.text) === normMsg);
  if (idx < 0) idx = history.length + 1;
  const next = pool[(idx + 1) % pool.length];
  const question = questions.length ? questions[(history.length) % questions.length] : null;
  const reply = question && next.text !== question.text ? `${next.text} ${question.text}` : next.text;
  const translation = question && next.text !== question.text ? `${next.translation} ${question.translation}` : next.translation;
  return { mode: 'guided', reply, translation, correction, note: GUIDED_NOTE };
}

async function callLlm(course, message, history) {
  const system = teacherPrompt(course);
  const past = (Array.isArray(history) ? history : []).slice(-10).map(m => ({
    role: m.role === 'user' ? 'user' : 'assistant', text: String(m.text || '').slice(0, 1000),
  }));
  let raw;
  if (LLM_PROVIDER === 'gemini') {
    const contents = [
      { role: 'user', parts: [{ text: system + '\n\nConversa até agora:\n' + past.map(m => `${m.role === 'user' ? 'Aluno' : course.character}: ${m.text}`).join('\n') + `\nAluno: ${message}\nResponda com o JSON pedido.` }] },
    ];
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(LLM_MODEL)}:generateContent?key=${encodeURIComponent(LLM_API_KEY)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents, generationConfig: { responseMimeType: 'application/json', temperature: 0.7, maxOutputTokens: 400 } }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error('Gemini respondeu ' + res.status);
    const data = await res.json();
    raw = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  } else {
    const messages = [{ role: 'system', content: system },
      ...past.map(m => ({ role: m.role, content: m.text })),
      { role: 'user', content: message }];
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + LLM_API_KEY },
      body: JSON.stringify({ model: LLM_MODEL, messages, response_format: { type: 'json_object' }, temperature: 0.7, max_tokens: 400 }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error('OpenAI respondeu ' + res.status);
    const data = await res.json();
    raw = data?.choices?.[0]?.message?.content || '';
  }
  const jsonText = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
  const parsed = JSON.parse(jsonText);
  if (!parsed.reply || typeof parsed.reply !== 'string') throw new Error('Resposta da IA sem texto.');
  return {
    mode: 'open', reply: parsed.reply.trim(),
    translation: typeof parsed.translation === 'string' ? parsed.translation.trim() : '',
    correction: typeof parsed.correction === 'string' && parsed.correction.trim() ? parsed.correction.trim() : null,
    note: null,
  };
}

// Quantas mensagens de chat por IP por minuto (evita abuso do endpoint).
const chatHits = new Map();
function chatRateLimited(ip) {
  const now = Date.now();
  const hits = (chatHits.get(ip) || []).filter(t => now - t < 60000);
  if (hits.length >= 20) return true;
  hits.push(now);
  chatHits.set(ip, hits);
  return false;
}

app.get('/api/chat/status', (req, res) => {
  res.json({
    openDialogue: !!LLM_API_KEY,
    provider: LLM_API_KEY ? LLM_PROVIDER : null,
    mode: LLM_API_KEY ? 'open' : 'guided',
    note: LLM_API_KEY ? null : GUIDED_NOTE,
  });
});

app.post('/api/chat', async (req, res) => {
  const { courseCode, message, history } = req.body || {};
  if (chatRateLimited(req.ip)) return res.status(429).json({ error: 'Muitas mensagens de uma vez. Espere um pouco e tente de novo.' });
  if (!courseCode || typeof message !== 'string' || !message.trim()) return res.status(400).json({ error: 'Escreva ou fale uma mensagem para o professor.' });
  if (message.length > 500) return res.status(400).json({ error: 'Mensagem muito longa. Escreva até 500 caracteres.' });
  const course = await courseData(courseCode);
  if (!course) return res.status(404).json({ error: 'Curso não encontrado.' });
  const cleanHistory = Array.isArray(history) ? history.filter(m => m && typeof m.text === 'string').slice(-20) : [];
  // Sem chave de IA: modo guiado honesto (frases das lições + pergunta).
  if (!LLM_API_KEY) return res.json(guidedReply(course, message.trim(), cleanHistory));
  try {
    const out = await callLlm(course, message.trim(), cleanHistory);
    return res.json(out);
  } catch (e) {
    // A IA falhou (chave inválida, sem crédito, fora do ar): não quebra o
    // chat — volta ao modo guiado e avisa, sem expor o erro técnico.
    console.error('Falha na IA do chat:', e.message);
    const fallback = guidedReply(course, message.trim(), cleanHistory);
    fallback.note = 'A IA do professor está indisponível agora. Respondendo com frases das lições por enquanto — tente de novo em alguns minutos.';
    return res.json(fallback);
  }
});

// ---------- Progresso ----------
app.get('/api/progress', authMiddleware, async (req, res) => {
  const rows = await db.all('SELECT * FROM progress WHERE user_id = ?', [req.user.id]);
  res.json(rows);
});

// ---------- Nível de estudo ----------
// Resumo do nível do aluno em cada curso, para ele acompanhar o nível
// dentro da plataforma: nível atual (Iniciante A1–A2 / Intermediário
// B1–B2 / Avançado C1), lições feitas de 30, porcentagem, barra de
// progresso e o avanço em cada nível (10 lições por nível). Calculado no
// servidor a partir do progresso já salvo — nenhum dado novo é guardado.
function levelSummary(course, doneIds) {
  const levels = LEVELS.map(lv => {
    const lessons = course.lessons.filter(l => l.level === lv.id);
    const done = lessons.filter(l => doneIds.has(l.id)).length;
    return {
      id: lv.id, name: lv.name, range: lv.range, done, total: lessons.length,
      percent: lessons.length ? Math.round(done / lessons.length * 100) : 0,
      completed: lessons.length > 0 && done >= lessons.length,
    };
  });
  const done = levels.reduce((s, l) => s + l.done, 0);
  const total = course.lessons.length;
  // Nível atual: o primeiro nível ainda não concluído. Curso todo feito:
  // Avançado, concluído.
  const current = levels.find(l => !l.completed) || levels[levels.length - 1];
  return {
    courseCode: course.code, course: course.name, flag: course.flag,
    done, total, percent: total ? Math.round(done / total * 100) : 0,
    completed: done >= total,
    currentLevel: { id: current.id, name: current.name, range: current.range },
    examReady: done >= total,
    levels,
  };
}

app.get('/api/progress/summary', authMiddleware, async (req, res) => {
  const rows = await db.all('SELECT * FROM progress WHERE user_id = ?', [req.user.id]);
  const courses = await db.all('SELECT * FROM courses ORDER BY name');
  const out = [];
  for (const row of courses) {
    const data = await courseData(row.code);
    if (!data) continue;
    const doneIds = new Set(rows.filter(r => r.course_code === row.code && r.completed).map(r => r.lesson_id));
    out.push(levelSummary(data, doneIds));
  }
  res.json(out);
});

app.post('/api/progress', authMiddleware, async (req, res) => {
  const { courseCode, lessonId, completed, score } = req.body || {};
  if (!courseCode || !lessonId) return res.status(400).json({ error: 'Informe o curso e a lição.' });
  // 1ª lição grátis, lições 2–30 pagas: sem assinatura ativa, o servidor
  // recusa concluir qualquer lição além da 1ª (403) — o bloqueio não é
  // só na tela. Quem já tem assinatura ativa continua com acesso total.
  if (completed) {
    const course = await courseData(courseCode);
    const lesson = course ? course.lessons.find(l => l.id === lessonId) : null;
    if (lesson && lesson.number > 1 && !(await hasAccess(req.user.id, courseCode))) {
      return res.status(403).json({ error: 'Esta lição é paga. A 1ª lição é grátis para experimentar; para continuar da Lição 2 em diante, assine: R$ 19,90/mês só este curso ou R$ 29,90/mês todos os cursos, pagando por Pix (chave Borgex.sualoja@gmail.com).' });
    }
  }
  await db.run(`INSERT INTO progress (user_id, course_code, lesson_id, completed, score, updated_at)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, course_code, lesson_id)
    DO UPDATE SET completed = excluded.completed, score = excluded.score, updated_at = CURRENT_TIMESTAMP`,
    [req.user.id, courseCode, lessonId, completed ? true : false, score ?? null]);
  // Lição concluída: marca o dia de hoje (São Paulo) na sequência de
  // estudo e devolve os pontos e a sequência atualizados. Se gravar o dia
  // falhar, o progresso da lição já foi salvo acima — não quebra a resposta.
  let studyStats = null;
  if (completed) {
    try {
      await recordStudyDay(req.user.id, saoPauloDate());
      studyStats = await computeStudyStats(req.user.id);
    } catch (e) {
      console.error('Pontos/sequência: não foi possível registrar o dia de estudo:', e.message);
    }
  }
  res.json({ message: 'Progresso salvo.', ...(studyStats ? { studyStats } : {}) });
});

// ---------- Prova do Avançado (20 questões, precisa de 14 acertos) ----------
// A prova do certificado só fica disponível no final de tudo: depois que o
// aluno concluiu as 30 lições do curso. Antes disso, a prova é bloqueada
// (GET devolve locked:true e POST devolve 403) — não adianta passar na
// prova sem terminar o estudo, e o certificado continua exigindo 30/30
// lições + aprovação na prova.
// As 20 questões são todas diferentes entre si: 15 de múltipla escolha
// (12 perguntam o significado de cada frase única do nível Avançado e 3
// perguntam como se diz a frase em português no idioma estudado) e 5
// DIGITADAS — o aluno tem que ESCREVER a frase no idioma estudado
// (type: 'typing', sem opções). A geração é determinística (sem sorteio
// aleatório), para o GET e o POST corrigirem exatamente as mesmas questões.
// As respostas NUNCA vão para o cliente: o GET devolve só pergunta, tipo
// e opções; a correção das digitadas é feita no servidor, com tolerância
// a maiúsculas, acentos, espaços e pontuação (normalizeAnswer).
function buildExamQuestions(data) {
  const advanced = data.lessons.filter(l => l.level === 'avancado');
  // Frases únicas do Avançado, na ordem em que aparecem (o banco de frases
  // se repete entre as lições, então deduzimos pelo texto).
  const seen = new Set();
  const unique = [];
  for (const lesson of advanced) {
    for (const p of lesson.phrases) {
      if (!seen.has(p.text)) { seen.add(p.text); unique.push(p); }
    }
  }
  const translations = unique.map(p => p.translation);
  const texts = unique.map(p => p.text);
  const pickDistractors = (list, correct, count, offset) => {
    const out = [];
    for (let k = 0; k < list.length && out.length < count; k++) {
      const v = list[(offset + k) % list.length];
      if (v !== correct && !out.includes(v)) out.push(v);
    }
    return out;
  };
  const questions = [];
  // 12 questões de múltipla escolha: "O que significa ...?" — uma por frase única.
  unique.slice(0, 12).forEach((p, i) => {
    const options = [p.translation, ...pickDistractors(translations, p.translation, 3, i + 1)];
    const rotated = options.map((_, k) => options[(k + i) % options.length]);
    questions.push({ type: 'mc', question: `O que significa "${p.text}"?`, options: rotated, answer: p.translation });
  });
  // 3 questões de múltipla escolha: "Como se diz ... em <idioma>?" — frases
  // diferentes das perguntas acima (pergunta invertida).
  unique.slice(0, 3).forEach((p, i) => {
    const options = [p.text, ...pickDistractors(texts, p.text, 3, i + 3)];
    const rotated = options.map((_, k) => options[(k + i + 1) % options.length]);
    questions.push({ type: 'mc', question: `Como se diz "${p.translation}" em ${data.name}?`, options: rotated, answer: p.text });
  });
  // 5 questões DIGITADAS: "Escreva em <idioma>: ..." — o aluno digita a
  // frase no idioma estudado. Usam frases diferentes das 3 invertidas
  // acima, para as 20 perguntas continuarem todas diferentes.
  unique.slice(3, 8).forEach((p) => {
    questions.push({ type: 'typing', question: `✍️ Escreva em ${data.name}: "${p.translation}"`, prompt: p.translation, answer: p.text });
  });
  return questions;
}
const EXAM_PASS_SCORE = 14; // 14 de 20 acertos (70%, mesma proporção de 7/10).
async function examProgress(req, courseCode, data) {
  const doneRows = await db.all(
    'SELECT lesson_id FROM progress WHERE user_id = ? AND course_code = ? AND completed = ?',
    [req.user.id, courseCode, true]);
  const doneIds = new Set(doneRows.map(r => r.lesson_id));
  const lessonsCompleted = data.lessons.filter(l => doneIds.has(l.id)).length;
  const lessonsTotal = data.lessons.length;
  return { lessonsCompleted, lessonsTotal, locked: lessonsCompleted < lessonsTotal, missing: lessonsTotal - lessonsCompleted };
}
// Perguntas da prova + se ela está liberada (só depois das 30 lições).
app.get('/api/exam/:courseCode', authMiddleware, async (req, res) => {
  const data = await courseData(req.params.courseCode);
  if (!data) return res.status(404).json({ error: 'Curso não encontrado.' });
  const progress = await examProgress(req, req.params.courseCode, data);
  if (progress.locked) {
    return res.json({ ...progress, total: 20, passScore: EXAM_PASS_SCORE, questions: [],
      message: `A prova do Avançado só fica disponível depois de concluir todo o curso. Faltam ${progress.missing} de ${progress.lessonsTotal} lições.` });
  }
  // Terminou as 30 lições, mas sem acesso ativo (assinatura cancelada ou
  // nunca ativada): a prova não abre — sem acesso, não há certificado novo.
  if (!(await hasAccess(req.user.id, req.params.courseCode))) {
    return res.json({ ...progress, total: 20, passScore: EXAM_PASS_SCORE, questions: [], locked: true,
      message: 'Seu acesso a este curso não está ativo. Fale com a escola para liberar o acesso e fazer a prova.' });
  }
  // As respostas NUNCA vão para o cliente: só pergunta, tipo e opções
  // (as digitadas chegam sem opções e sem resposta).
  const questions = buildExamQuestions(data).map(({ question, options, type }) => ({ question, type, ...(type === 'mc' ? { options } : {}) }));
  res.json({ ...progress, total: 20, passScore: EXAM_PASS_SCORE, questions });
});
app.post('/api/exam', authMiddleware, async (req, res) => {
  const { courseCode, level, answers } = req.body || {};
  const data = await courseData(courseCode);
  if (!data) return res.status(404).json({ error: 'Curso não encontrado.' });
  if (!Array.isArray(answers) || answers.length === 0) return res.status(400).json({ error: 'Responda a prova.' });
  // Prova do Avançado bloqueada até concluir as 30 lições — vale também
  // aqui no servidor, não só no botão da tela.
  if (level === 'avancado') {
    const progress = await examProgress(req, courseCode, data);
    if (progress.locked) {
      return res.status(403).json({ error: `A prova do Avançado só fica disponível depois de concluir todo o curso. Faltam ${progress.missing} de ${progress.lessonsTotal} lições.`, ...progress });
    }
    // Concluiu as lições, mas sem acesso ativo (assinatura cancelada):
    // não faz a prova nem recebe certificado novo.
    if (!(await hasAccess(req.user.id, courseCode))) {
      return res.status(403).json({ error: 'Seu acesso a este curso não está ativo. Fale com a escola para liberar o acesso e fazer a prova.' });
    }
  }
  if (answers.length !== 20) return res.status(400).json({ error: 'A prova tem 20 questões. Responda todas.' });
  // As mesmas 20 questões que o GET entrega (geração determinística).
  // Correção tolerante (normalizeAnswer): maiúsculas, acentos, espaços
  // e pontuação não tiram ponto — vale para as digitadas e para as de
  // múltipla escolha.
  const questions = buildExamQuestions(data);
  let score = 0;
  answers.forEach((a, i) => { if (questions[i] && normalizeAnswer(a) && normalizeAnswer(a) === normalizeAnswer(questions[i].answer)) score++; });
  const passed = score >= EXAM_PASS_SCORE;
  await db.run('INSERT INTO quiz_attempts (user_id, course_code, level, score, total, passed) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user.id, courseCode, level, score, questions.length, passed]);
  // Certificado: só após concluir TODO o curso — as 30 lições dos 15
  // módulos (Iniciante, Intermediário e Avançado) — E passar na prova do
  // Avançado. Passar só na prova, sem terminar as lições, NÃO emite.
  let certificate = null;
  let certificateBlocked = null;
  if (passed && level === 'avancado') {
    const doneRows = await db.all(
      'SELECT lesson_id FROM progress WHERE user_id = ? AND course_code = ? AND completed = ?',
      [req.user.id, courseCode, true]);
    const doneIds = new Set(doneRows.map(r => r.lesson_id));
    const lessonsCompleted = data.lessons.filter(l => doneIds.has(l.id)).length;
    const lessonsTotal = data.lessons.length;
    if (lessonsCompleted >= lessonsTotal) {
      await db.run('INSERT INTO certificates (user_id, course_code) VALUES (?, ?) ON CONFLICT (user_id, course_code) DO NOTHING', [req.user.id, courseCode]);
      certificate = await db.get('SELECT * FROM certificates WHERE user_id = ? AND course_code = ?', [req.user.id, courseCode]);
    } else {
      certificateBlocked = {
        lessonsCompleted, lessonsTotal,
        message: `Você passou na prova do Avançado, mas ainda faltam ${lessonsTotal - lessonsCompleted} de ${lessonsTotal} lições para o certificado. Conclua todas as lições do curso e faça a prova do Avançado de novo.`,
      };
    }
  }
  res.json({ score, total: questions.length, passed, certificate, certificateBlocked });
});

/* Liberação total só para o dono: marca as 30 lições como concluídas, registra a prova do Avançado como aprovada e emite o certificado com a mesma lógica da prova. Nunca afeta alunos: só a conta logada do dono (ownerOnly) e só o próprio user_id. */ app.post('/api/admin/grant-full-access', authMiddleware, ownerOnly, async (req, res) => { const { courseCode } = req.body || {}; const data = await courseData(courseCode); if (!data) return res.status(404).json({ error: 'Curso não encontrado.' }); const lessons = data.lessons || []; for (const lesson of lessons) { await db.run(`INSERT INTO progress (user_id, course_code, lesson_id, completed, score, updated_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT (user_id, course_code, lesson_id) DO UPDATE SET completed = excluded.completed, score = excluded.score, updated_at = CURRENT_TIMESTAMP`, [req.user.id, courseCode, lesson.id, true, 100]); } await db.run('INSERT INTO quiz_attempts (user_id, course_code, level, score, total, passed) VALUES (?, ?, ?, ?, ?, ?)', [req.user.id, courseCode, 'avancado', 20, 20, true]); await db.run('INSERT INTO certificates (user_id, course_code) VALUES (?, ?) ON CONFLICT (user_id, course_code) DO NOTHING', [req.user.id, courseCode]); const certificate = await db.get('SELECT * FROM certificates WHERE user_id = ? AND course_code = ?', [req.user.id, courseCode]); /* A liberação do dono também cria a assinatura do curso na conta dele: sem ela, /api/access devolvia hasAccess=false e as lições 2-30 seguiam bloqueadas, mesmo com 30/30 e certificado. */ const existingSub = await db.get("SELECT id, status FROM subscriptions WHERE user_id = ? AND plan = 'single' AND course_code = ?", [req.user.id, courseCode]); if (existingSub) { if (existingSub.status !== 'active') await db.run("UPDATE subscriptions SET status = 'active', access_source = 'manual', access_grant_attempt_id = NULL WHERE id = ?", [existingSub.id]); } else await db.run("INSERT INTO subscriptions (user_id, plan, course_code, price_cents, status, access_source, created_at) VALUES (?, 'single', ?, 0, 'active', 'manual', CURRENT_TIMESTAMP)", [req.user.id, courseCode]); res.json({ ok: true, courseCode, course: data.name, lessonsCompleted: lessons.length, examPassed: true, certificate }); }); app.get('/api/certificates', authMiddleware, async (req, res) => {
  const rows = await db.all('SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at', [req.user.id]);
  const user = await db.get('SELECT name FROM users WHERE id = ?', [req.user.id]);
  // Enriquecido para o certificado único: nome do idioma, bandeira, data
  // e código de verificação de cada curso concluído.
  const enriched = [];
  for (const row of rows) {
    const course = await courseData(row.course_code);
    enriched.push({
      id: row.id, course_code: row.course_code,
      verificationCode: verificationCode(row),
      course: course ? course.name : row.course_code, flag: course ? course.flag : '',
      level: 'Avançado', issued_at: row.issued_at,
    });
  }
  res.json({ student: user ? user.name : '', school: 'LINGOUP IDIOMAS', count: enriched.length, certificates: enriched });
});

// Código de verificação do certificado: estável, derivado do registro no
// banco (id + curso), para conferir a autenticidade do certificado.
function verificationCode(cert) {
  return `LGP-${String(cert.id).padStart(6, '0')}-${String(cert.course_code).toUpperCase()}`;
}

app.get('/api/certificates/:courseCode', authMiddleware, async (req, res) => {
  const user = await db.get('SELECT name FROM users WHERE id = ?', [req.user.id]);
  const cert = await db.get('SELECT * FROM certificates WHERE user_id = ? AND course_code = ?', [req.user.id, req.params.courseCode]);
  if (!cert) return res.status(404).json({ error: 'Certificado ainda não emitido. Conclua o nível Avançado.' });
  const course = await courseData(req.params.courseCode);
  res.json({ student: user.name, course: course.name, flag: course.flag, issuedAt: cert.issued_at, school: 'LINGOUP IDIOMAS', verificationCode: verificationCode(cert) });
});

// Download do certificado em PDF
require('./certificatePdf')(app, authMiddleware);
// ---------- Depoimentos dos alunos ----------
// Depoimentos reais, enviados por alunos logados (POST) e exibidos na
// seção "O que os alunos dizem" (GET). Os 6 depoimentos ilustrativos da
// página continuam no HTML, marcados como ilustrativos — não estão no
// banco. Um aluno só envia depoimento logado; o nome é o que ele digita
// no formulário (por padrão, o nome da conta dele).
const TESTIMONIAL_COURSES = ['en', 'es', 'pt', 'fr', 'uk', 'de', 'ar', 'ja', 'enk', 'esk'];
app.get('/api/testimonials', async (req, res) => {
  const rows = await db.all('SELECT * FROM testimonials ORDER BY created_at DESC, id DESC');
  const out = [];
  for (const row of rows) {
    const course = await courseData(row.course_code);
    out.push({
      id: row.id, name: row.name, courseCode: row.course_code,
      course: course ? course.name : row.course_code,
      stars: row.stars, text: row.text, created_at: row.created_at,
    });
  }
  res.json(out);
});
app.post('/api/testimonials', authMiddleware, async (req, res) => {
  const { name, courseCode, stars, text } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanText = String(text || '').trim();
  const cleanStars = Number(stars);
  if (!cleanName || cleanName.length > 100) return res.status(400).json({ error: 'Informe seu nome (até 100 caracteres).' });
  if (!TESTIMONIAL_COURSES.includes(courseCode)) return res.status(400).json({ error: 'Escolha um curso válido.' });
  if (!Number.isInteger(cleanStars) || cleanStars < 1 || cleanStars > 5) return res.status(400).json({ error: 'Escolha de 1 a 5 estrelas.' });
  if (cleanText.length < 10 || cleanText.length > 1000) return res.status(400).json({ error: 'Escreva seu depoimento com pelo menos 10 caracteres (até 1000).' });
  const info = await db.run(
    'INSERT INTO testimonials (user_id, name, course_code, stars, text) VALUES (?, ?, ?, ?, ?)',
    [req.user.id, cleanName, courseCode, cleanStars, cleanText]);
  const course = await courseData(courseCode);
  res.status(201).json({
    id: info.lastInsertRowid, name: cleanName, courseCode,
    course: course ? course.name : courseCode,
    stars: cleanStars, text: cleanText,
    message: 'Depoimento enviado! Obrigado por compartilhar sua experiência. 🙏',
  });
});

// ---------- Erros ----------
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Erro interno do servidor.' }); });

// O banco precisa estar pronto antes de aceitar requisições: cria as tabelas
// (Postgres ou SQLite) e faz o seed dos cursos, e só então escuta a porta.
db.initDb()
  .then(async () => {
    // Recupera os dias de estudo do progresso antigo (idempotente; se
    // falhar, pontos e sequência seguem funcionando com os dias novos).
    try { await backfillStudyDays(); } catch (e) { console.error('Backfill de dias de estudo falhou:', e.message); }
    app.listen(PORT, () => console.log(`LINGOUP IDIOMAS rodando em http://localhost:${PORT} (banco: ${db.isPostgres ? 'Postgres' : 'SQLite'})`));
  })
  .catch((err) => {
    console.error('Não foi possível iniciar o banco de dados:', err);
    process.exit(1);
  });

module.exports = app;
