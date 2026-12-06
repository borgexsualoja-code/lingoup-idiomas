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

const app = express();
const PORT = process.env.PORT || 3000;
const PIX_KEY = process.env.PIX_KEY || 'Borgex.sualoja@gmail.com';
const PLANS = { single: { priceCents: 1990, label: 'Um curso' }, all: { priceCents: 2990, label: 'Todos os cursos' } };
// Voz do personagem: feminina para Emma, Ana, Olena e Layla; masculina para
// Diego, Hugo, Felix e Kenji. Usado quando o curso no banco ainda não tem
// characterGender gravado (seed antigo).
const CHARACTER_GENDER = { Emma: 'female', Diego: 'male', Ana: 'female', Hugo: 'male', Olena: 'female', Felix: 'male', Layla: 'female', Kenji: 'male' };

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

function publicCourse(row) {
  const data = typeof row.data_json === 'string' ? JSON.parse(row.data_json) : row.data_json;
  // Bancos com seed antigo ainda não têm leitura/música gravadas: completa
  // com o conteúdo atual do seed, sem precisar recriar o banco.
  if (!data.reading) data.reading = READINGS[data.code];
  if (!data.music) data.music = MUSIC[data.code];
  return {
    code: data.code, name: data.name, flag: data.flag, city: data.city,
    character: data.character, characterGender: data.characterGender || CHARACTER_GENDER[data.character] || 'female', lang: data.lang,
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
  return ensureFreshLessons(ensurePronunciation(data));
}
async function hasAccess(userId, courseCode) {
  const subs = await db.all("SELECT * FROM subscriptions WHERE user_id = ? AND status = 'active'", [userId]);
  return subs.some(s => s.plan === 'all' || (s.plan === 'single' && s.course_code === courseCode));
}

// ---------- Saúde ----------
app.get('/api/health', (req, res) => res.json({ ok: true, school: 'LINGOUP IDIOMAS' }));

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

app.get('/api/courses/:code', optionalAuthMiddleware, async (req, res) => {
  const data = await courseData(req.params.code);
  if (!data) return res.status(404).json({ error: 'Curso não encontrado.' });
  // 1ª lição grátis: o conteúdo das lições 2–30 só vai para quem tem
  // acesso pago ao curso (assinatura ativa). Sem acesso, o aluno vê só
  // os títulos das lições pagas, com locked: true — o conteúdo (frases
  // e treino) não vaza pela API. A Lição 1 vai completa para todo mundo.
  const access = req.user ? await hasAccess(req.user.id, req.params.code) : false;
  if (access) return res.json(data);
  res.json({
    ...data,
    lessons: data.lessons.map(l => l.number === 1 ? l : {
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
  const match = subs.find(s => s.plan === 'all' || (s.plan === 'single' && s.course_code === req.params.courseCode));
  res.json({ courseCode: req.params.courseCode, hasAccess: !!match, plan: match ? match.plan : null });
});

// ---------- Formas de pagamento ----------
// Pix funciona hoje (manual, com a chave abaixo). Cartão de débito e de
// crédito aparecem como opção, mas ainda NÃO cobram: o provedor de pagamento
// por cartão será o Mercado Pago, e a cobrança real por cartão só começa
// depois de ligar a conta Mercado Pago do Miguel. Nenhuma conta Mercado Pago
// foi criada aqui e nenhuma credencial foi pedida. O site NUNCA pede nem
// guarda número de cartão — não digite dados de cartão aqui.
//
// Preparação para o Mercado Pago (quando a conta do Miguel for ligada):
// definir MERCADO_PAGO_ACCESS_TOKEN nas variáveis de ambiente do Render e
// ligar o checkout do Mercado Pago (Checkout Pro / API). Até lá, o cartão
// continua como "em breve" e nada é cobrado por cartão.
const CARD_PROVIDER = 'Mercado Pago';
const MERCADO_PAGO_ACCESS_TOKEN = process.env.MERCADO_PAGO_ACCESS_TOKEN || '';
const PAYMENT_METHODS = [
  { id: 'pix', label: 'Pix', status: 'active', note: 'Pagamento manual com a chave Pix. A escola confere e libera o acesso.' },
  { id: 'debit', label: 'Cartão de débito', status: 'coming_soon', provider: CARD_PROVIDER, note: 'Em breve: o pagamento por cartão de débito será feito pelo Mercado Pago e só será ativado depois de ligar a conta Mercado Pago do Miguel. Não digite dados de cartão neste site.' },
  { id: 'credit', label: 'Cartão de crédito', status: 'coming_soon', provider: CARD_PROVIDER, note: 'Em breve: o pagamento por cartão de crédito será feito pelo Mercado Pago e só será ativado depois de ligar a conta Mercado Pago do Miguel. Não digite dados de cartão neste site.' },
];

app.get('/api/payment-methods', (req, res) => res.json(PAYMENT_METHODS));

// ---------- Assinatura / Pix (manual: sem confirmação automática) ----------
app.post('/api/subscribe', authMiddleware, async (req, res) => {
  const { plan, courseCode, paymentMethod } = req.body || {};
  const method = paymentMethod || 'pix';
  if (!PAYMENT_METHODS.some(m => m.id === method)) return res.status(400).json({ error: 'Forma de pagamento inválida. Escolha Pix, cartão de débito ou cartão de crédito.' });
  if (!PLANS[plan]) return res.status(400).json({ error: 'Plano inválido.' });
  if (plan === 'single' && !(await courseData(courseCode))) return res.status(400).json({ error: 'Escolha um curso.' });
  await db.run(`INSERT INTO subscriptions (user_id, plan, course_code, price_cents, status, payment_method, pix_key)
    VALUES (?, ?, ?, ?, 'pending', ?, ?)
    ON CONFLICT(user_id, plan, course_code) DO NOTHING`,
    [req.user.id, plan, plan === 'single' ? courseCode : null, PLANS[plan].priceCents, method, method === 'pix' ? PIX_KEY : null]);
  if (method === 'pix') {
    return res.json({
      message: 'Assinatura criada como pendente. Pague com a chave Pix e aguarde a liberação.',
      plan, priceCents: PLANS[plan].priceCents, paymentMethod: method, pixKey: PIX_KEY,
      note: 'Pagamento por Pix é manual e não tem confirmação automática. A escola confere o pagamento e libera o acesso.',
    });
  }
  const label = method === 'debit' ? 'cartão de débito' : 'cartão de crédito';
  return res.json({
    message: `Assinatura criada como pendente, com pagamento por ${label}.`,
    plan, priceCents: PLANS[plan].priceCents, paymentMethod: method, pixKey: null,
    note: `O pagamento por ${label} ainda não está ativo: ele será feito pelo Mercado Pago e só começará depois de ligar a conta Mercado Pago do Miguel. Nenhum dado de cartão é pedido nem guardado neste site — não digite dados de cartão aqui. Por enquanto, pague por Pix para liberar o acesso.`,
  });
});

// Liberação manual (uso interno da escola — em produção, proteger com senha de administrador).
app.post('/api/subscribe/:id/activate', authMiddleware, async (req, res) => {
  await db.run("UPDATE subscriptions SET status = 'active' WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
  res.json({ message: 'Assinatura ativada.' });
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
  res.json({ message: 'Progresso salvo.' });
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

app.get('/api/certificates', authMiddleware, async (req, res) => {
  const rows = await db.all('SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at', [req.user.id]);
  const user = await db.get('SELECT name FROM users WHERE id = ?', [req.user.id]);
  // Enriquecido para o certificado único: nome do idioma, bandeira, data
  // e código de verificação de cada curso concluído.
  const enriched = [];
  for (const row of rows) {
    const course = await courseData(row.course_code);
    enriched.push({
      id: row.id, course_code: row.course_code,
      course: course ? course.name : row.course_code, flag: course ? course.flag : '',
      level: 'Avançado', issued_at: row.issued_at,
      verificationCode: verificationCode(row),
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

// ---------- Depoimentos dos alunos ----------
// Depoimentos reais, enviados por alunos logados (POST) e exibidos na
// seção "O que os alunos dizem" (GET). Os 6 depoimentos ilustrativos da
// página continuam no HTML, marcados como ilustrativos — não estão no
// banco. Um aluno só envia depoimento logado; o nome é o que ele digita
// no formulário (por padrão, o nome da conta dele).
const TESTIMONIAL_COURSES = ['en', 'es', 'pt', 'fr', 'uk', 'de', 'ar', 'ja'];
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
  .then(() => {
    app.listen(PORT, () => console.log(`LINGOUP IDIOMAS rodando em http://localhost:${PORT} (banco: ${db.isPostgres ? 'Postgres' : 'SQLite'})`));
  })
  .catch((err) => {
    console.error('Não foi possível iniciar o banco de dados:', err);
    process.exit(1);
  });

module.exports = app;
