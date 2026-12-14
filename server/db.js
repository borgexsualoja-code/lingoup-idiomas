// LINGOUP IDIOMAS — banco de dados.
//
// Produção: Postgres, via DATABASE_URL (Render / Railway / Supabase / Neon).
// Local: SQLite (node:sqlite, nativo do Node) quando DATABASE_URL não está definida.
// As tabelas e colunas são as mesmas nos dois bancos — ver migrations/postgres.sql
// (users, subscriptions, progress, quiz_attempts, certificates, courses).
//
// Interface (assíncrona nos dois bancos, para o código de cima não mudar):
//   initDb()            cria tabelas e garante que todos os cursos do
//                         seed existam (insere os que faltam, sem tocar
//                         nos que já existem nem em nenhum outro dado)
//   get(sql, params)    uma linha ou undefined
//   all(sql, params)    lista de linhas
//   run(sql, params)    { id, lastInsertRowid, changes } — id é o id da linha inserida
//   closeDb()           fecha o pool / o arquivo SQLite (usado ao encerrar)
//   isPostgres          true quando DATABASE_URL está definida
//
// Regras de escrita (iguais nos dois bancos):
//   * placeholders sempre "?" — a camada Postgres converte para $1, $2...
//   * datas: CURRENT_TIMESTAMP (vale em SQLite e em Postgres)
//   * conflito: ON CONFLICT (...) DO NOTHING / DO UPDATE (vale nos dois)
//   * booleanos: passar true/false — no SQLite viram 1/0, no Postgres BOOLEAN
//   * data_json: passar a string JSON — no Postgres é enviada com cast ::jsonb

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { buildCourses } = require('./seed');

const isPostgres = !!process.env.DATABASE_URL;
const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'lingoup.db');

let pool = null;
let sqliteDb = null;

const SQLITE_SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL CHECK (plan IN ('single','all')),
    course_code TEXT,
    price_cents INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','cancelled')),
    payment_method TEXT NOT NULL DEFAULT 'pix' CHECK (payment_method IN ('pix','debit','credit')),
    pix_key TEXT,
    mercadopago_payment_id TEXT,
    access_expires_at TEXT,
    access_source TEXT,
    access_grant_attempt_id INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, plan, course_code)
  );
  -- Notificações dentro do site (sem e-mail): ex. "suas lições estão liberadas"
-- quando o dono libera o acesso. seen_at marca quando o aluno viu.
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subscription_id INTEGER,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  plan TEXT,
  course_code TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  seen_at TEXT
);
-- Recuperação de senha: só o HASH do token do link, validade curta, uso único.
CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_code TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    score INTEGER,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, course_code, lesson_id)
  );
  CREATE TABLE IF NOT EXISTS quiz_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_code TEXT NOT NULL,
    level TEXT NOT NULL,
    score INTEGER NOT NULL,
    total INTEGER NOT NULL,
    passed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_code TEXT NOT NULL,
    issued_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, course_code)
  );
  CREATE TABLE IF NOT EXISTS courses (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    flag TEXT,
    city TEXT,
    character_name TEXT,
    lang TEXT,
    data_json TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS site_counters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT NOT NULL UNIQUE,
    total INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS testimonials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    course_code TEXT NOT NULL,
    stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
    text TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  -- Dias em que o aluno estudou (um por dia, no calendário de São Paulo):
  -- alimenta os pontos e a sequência de dias estudando. A data é gravada
  -- quando o aluno conclui uma lição (POST /api/progress com completed=1)
  -- e preenchida para o progresso antigo pelo backfill em server/index.js.
  CREATE TABLE IF NOT EXISTS study_days (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    study_date TEXT NOT NULL,
    UNIQUE(user_id, study_date)
  );
  -- "Acertou tudo" na Lição 1 (nota máxima no treino da 1ª lição):
  -- só um selo de exibição na conta do aluno. NÃO abre lição paga —
  -- o acesso continua dependendo só da assinatura ativa (hasAccess).
  -- O servidor corrige as respostas com o gabarito dele antes de gravar.
  CREATE TABLE IF NOT EXISTS quiz_perfect (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_code TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, course_code)
  );
  -- Contas excluídas (pelo dono ou pelo próprio aluno): nome, e-mail,
  -- motivo e data da exclusão, para o dono conferir depois no painel.
  CREATE TABLE IF NOT EXISTS account_deletions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    reason TEXT NOT NULL,
    deleted_by TEXT NOT NULL DEFAULT 'owner' CHECK (deleted_by IN ('owner','self')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  -- Tentativas de pagamento pelo Asaas Checkout. Cada checkout é uma
  -- linha própria, ligada à assinatura pendente e identificada por uma
  -- externalReference única do produto. O histórico fica mesmo se o
  -- checkout expirar, for cancelado ou o pagamento for reembolsado.
  -- user_id/subscription_id viram NULL se a conta/assinatura for apagada,
  -- para o registro financeiro não sumir junto.
  CREATE TABLE IF NOT EXISTS payment_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE SET NULL,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    provider TEXT NOT NULL DEFAULT 'asaas',
    product TEXT NOT NULL DEFAULT 'lingoup',
    plan TEXT NOT NULL CHECK (plan IN ('single','all')),
    course_code TEXT,
    amount_cents INTEGER NOT NULL,
    external_reference TEXT NOT NULL UNIQUE,
    checkout_id TEXT UNIQUE,
    checkout_url TEXT,
    checkout_expires_at TEXT,
    payment_id TEXT UNIQUE,
    billing_type TEXT,
    status TEXT NOT NULL DEFAULT 'created' CHECK (status IN (
      'created','checkout_created','pending','awaiting_risk_analysis',
      'confirmed','received','expired','cancelled','overdue','failed',
      'refund_in_progress','partially_refunded','refunded',
      'chargeback_requested','chargeback_dispute','chargeback_reversal_pending'
    )),
    confirmed_at TEXT,
    access_starts_at TEXT,
    access_expires_at TEXT,
    refunded_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_payment_attempts_subscription
    ON payment_attempts(subscription_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_payment_attempts_user
    ON payment_attempts(user_id, created_at DESC);
  -- Eventos de webhook do Asaas já recebidos. Guardamos só o id do
  -- evento, o tipo, os ids do pagamento/checkout, a externalReference e
  -- um hash do payload (nunca o payload inteiro, que pode trazer dados
  -- do pagador). O id único é a trava de idempotência: o Asaas entrega
  -- "at least once" e pode repetir o mesmo evento.
  CREATE TABLE IF NOT EXISTS asaas_webhook_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id TEXT NOT NULL UNIQUE,
    event_type TEXT NOT NULL,
    payment_id TEXT,
    checkout_id TEXT,
    external_reference TEXT,
    payload_hash TEXT NOT NULL,
    processing_status TEXT NOT NULL DEFAULT 'processing'
      CHECK (processing_status IN ('processing','processed','ignored','failed')),
    result TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`;

// O schema do Postgres é o próprio arquivo de migração — uma única fonte
// de verdade, para as tabelas nunca divergirem entre código e migração.
function pgSchema() {
  return fs.readFileSync(path.join(__dirname, '..', 'migrations', 'postgres.sql'), 'utf8');
}

function seedCourses() {
  return buildCourses();
}

async function initDb() {
  if (isPostgres) {
    const { Pool } = require('pg');
    const url = process.env.DATABASE_URL;
    // Render e a maioria das hospedagens exigem SSL; localhost, não.
    const isLocal = /localhost|127\.0\.0\.1/.test(url);
    pool = new Pool({
      connectionString: url,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
    await pool.query(pgSchema());
    // Bancos criados antes da coluna payment_method (cartão): adiciona a coluna.
    await pool.query(`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS payment_method
      TEXT NOT NULL DEFAULT 'pix' CHECK (payment_method IN ('pix','debit','credit'))`);
    // Bancos criados antes da cobrança por cartão (Mercado Pago): guarda o
    // id do pagamento aprovado, para ativar a assinatura e auditar depois.
    await pool.query(`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS mercadopago_payment_id TEXT`);
    // Vencimento do acesso: cada pagamento libera 30 dias contados da
    // liberação (access_expires_at, gravado na ativação). Bancos antigos
    // ganham a coluna aqui; quem já está ativo sem data ganha 30 dias a
    // partir desta implantação — ninguém é bloqueado de surpresa.
    await pool.query(`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS access_expires_at TEXT`);
    // Origem do acesso vigente ('manual' pelo Painel do dono ou 'asaas'
    // por webhook confirmado) e tentativa que concedeu o prazo atual.
    // Serve para reembolso/chargeback não apagar um acesso manual válido.
    await pool.query(`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS access_source TEXT`);
    await pool.query(`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS access_grant_attempt_id INTEGER`);
    await pool.query(
      `UPDATE subscriptions SET access_expires_at = $1
       WHERE status = 'active' AND access_expires_at IS NULL`,
      [new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()],
    );
    // Bancos criados antes dos pontos/sequência: a tabela study_days nasceu
    // sem coluna id, mas db.run() no Postgres devolve "RETURNING id" em todo
    // INSERT — sem a coluna, gravar o dia de estudo falhava e quebrava até
    // o salvamento da lição (POST /api/progress). SERIAL (e não IDENTITY)
    // porque o ALTER de coluna identity exige NOT NULL prévio.
    await pool.query(`ALTER TABLE study_days ADD COLUMN IF NOT EXISTS id SERIAL`);
    // Cursos novos (ex.: os Kids, enk/esk) entram no banco que já existe:
    // insere só os códigos que ainda não estão na tabela — ON CONFLICT
    // DO NOTHING nunca apaga nem reescreve curso, aluno, progresso ou
    // assinatura que já existe. Sem isso, um banco criado antes dos Kids
    // nunca ganharia os cursos novos, porque o seed antigo só rodava com
    // a tabela vazia (COUNT==0).
    for (const c of seedCourses()) {
      await pool.query(
        `INSERT INTO courses (code, name, flag, city, character_name, lang, data_json)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
         ON CONFLICT (code) DO NOTHING`,
        [c.code, c.name, c.flag, c.city, c.character, c.lang, JSON.stringify(c)],
      );
    }
    return pool;
  }

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  sqliteDb = new DatabaseSync(DB_PATH);
  sqliteDb.exec('PRAGMA foreign_keys = ON');
  sqliteDb.exec(SQLITE_SCHEMA);
  // Bancos criados antes da coluna payment_method (cartão): adiciona a coluna.
  try {
    sqliteDb.exec(`ALTER TABLE subscriptions ADD COLUMN payment_method
      TEXT NOT NULL DEFAULT 'pix' CHECK (payment_method IN ('pix','debit','credit'))`);
  } catch (e) {
    if (!String(e.message).includes('duplicate column')) throw e;
  }
  // Bancos criados antes da cobrança por cartão (Mercado Pago): guarda o
  // id do pagamento aprovado, para ativar a assinatura e auditar depois.
  try {
    sqliteDb.exec('ALTER TABLE subscriptions ADD COLUMN mercadopago_payment_id TEXT');
  } catch (e) {
    if (!String(e.message).includes('duplicate column')) throw e;
  }
  // Vencimento do acesso (30 dias da liberação): coluna nova + garantia
  // para quem já está ativo sem data — 30 dias a partir da implantação.
  try {
    sqliteDb.exec('ALTER TABLE subscriptions ADD COLUMN access_expires_at TEXT');
  } catch (e) {
    if (!String(e.message).includes('duplicate column')) throw e;
  }
  // Origem do acesso vigente ('manual' ou 'asaas') + tentativa Asaas
  // que concedeu o prazo atual (ver o ALTER do Postgres acima).
  for (const column of ['access_source TEXT', 'access_grant_attempt_id INTEGER']) {
    try {
      sqliteDb.exec(`ALTER TABLE subscriptions ADD COLUMN ${column}`);
    } catch (e) {
      if (!String(e.message).includes('duplicate column')) throw e;
    }
  }
  sqliteDb.prepare(
    `UPDATE subscriptions SET access_expires_at = ?
     WHERE status = 'active' AND access_expires_at IS NULL`,
  ).run(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString());
  // Bancos criados antes dos pontos/sequência: a tabela study_days nasceu
  // sem coluna id (ver o ALTER do Postgres acima).
  try {
    sqliteDb.exec('ALTER TABLE study_days ADD COLUMN id INTEGER');
  } catch (e) {
    if (!String(e.message).includes('duplicate column')) throw e;
  }
  // Cursos novos (ex.: os Kids, enk/esk) entram no banco que já existe:
  // insere só os códigos que ainda não estão na tabela — INSERT OR
  // IGNORE nunca apaga nem reescreve curso, aluno, progresso ou
  // assinatura que já existe. Sem isso, um banco criado antes dos Kids
  // nunca ganharia os cursos novos, porque o seed antigo só rodava com
  // a tabela vazia (COUNT==0).
  const insertCourse = sqliteDb.prepare(
    'INSERT OR IGNORE INTO courses (code, name, flag, city, character_name, lang, data_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  for (const c of seedCourses()) {
    insertCourse.run(c.code, c.name, c.flag, c.city, c.character, c.lang, JSON.stringify(c));
  }
  return sqliteDb;
}

// Converte "?" em $1, $2... para o Postgres.
function toPgParams(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

// Normaliza uma linha vinda do Postgres para o formato que a API já devolve:
// created_at/updated_at/issued_at como string ISO (no SQLite já são texto),
// completed/passed como 1/0 (no SQLite já são inteiros).
function normalizeRow(row) {
  if (!row || typeof row !== 'object') return row;
  const out = { ...row };
  for (const key of ['created_at', 'updated_at', 'issued_at']) {
    if (out[key] instanceof Date) out[key] = out[key].toISOString();
  }
  for (const key of ['completed', 'passed']) {
    if (typeof out[key] === 'boolean') out[key] = out[key] ? 1 : 0;
  }
  if (typeof out.count === 'string' && /^\d+$/.test(out.count)) out.count = Number(out.count);
  return out;
}

async function get(sql, params = []) {
  if (isPostgres) {
    if (!pool) await initDb();
    const res = await pool.query(toPgParams(sql), params);
    return res.rows[0] ? normalizeRow(res.rows[0]) : undefined;
  }
  if (!sqliteDb) await initDb();
  const row = sqliteDb.prepare(sql).get(...params);
  return row ? normalizeRow(row) : undefined;
}

async function all(sql, params = []) {
  if (isPostgres) {
    if (!pool) await initDb();
    const res = await pool.query(toPgParams(sql), params);
    return res.rows.map(normalizeRow);
  }
  if (!sqliteDb) await initDb();
  return sqliteDb.prepare(sql).all(...params).map(normalizeRow);
}

async function pgRun(query, sql, params = []) {
  let pgSql = toPgParams(sql);
  let returningId = false;
  // INSERT precisa devolver o id (no SQLite é lastInsertRowid).
  if (/^\s*INSERT\b/i.test(sql) && !/RETURNING\b/i.test(sql)) {
    pgSql += ' RETURNING id';
    returningId = true;
  }
  const res = await query(pgSql, params);
  const id = returningId && res.rows[0] ? res.rows[0].id : undefined;
  return { id, lastInsertRowid: id, changes: res.rowCount };
}

async function run(sql, params = []) {
  if (isPostgres) {
    if (!pool) await initDb();
    return pgRun((q, p) => pool.query(q, p), sql, params);
  }
  if (!sqliteDb) await initDb();
  const info = sqliteDb.prepare(sql).run(...params);
  return { id: info.lastInsertRowid, lastInsertRowid: info.lastInsertRowid, changes: info.changes };
}

// Transação de verdade nos dois bancos, para o webhook do Asaas ativar
// o acesso uma única vez mesmo com entregas repetidas/simultâneas.
// O callback recebe um objeto com get/all/run presos à transação.
// No Postgres, quem chama deve travar a linha com SELECT ... FOR UPDATE;
// no SQLite, BEGIN IMMEDIATE já trava a escrita do banco inteiro.
async function withTransaction(callback) {
  if (isPostgres) {
    if (!pool) await initDb();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const tx = {
        get: async (sql, params = []) => {
          const res = await client.query(toPgParams(sql), params);
          return res.rows[0] ? normalizeRow(res.rows[0]) : undefined;
        },
        all: async (sql, params = []) => {
          const res = await client.query(toPgParams(sql), params);
          return res.rows.map(normalizeRow);
        },
        run: (sql, params = []) => pgRun((q, p) => client.query(q, p), sql, params),
        isPostgres: true,
      };
      const result = await callback(tx);
      await client.query('COMMIT');
      return result;
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      throw e;
    } finally {
      client.release();
    }
  }
  if (!sqliteDb) await initDb();
  sqliteDb.exec('BEGIN IMMEDIATE');
  try {
    const tx = { get, all, run, isPostgres: false };
    const result = await callback(tx);
    sqliteDb.exec('COMMIT');
    return result;
  } catch (e) {
    try { sqliteDb.exec('ROLLBACK'); } catch { /* sem transação aberta */ }
    throw e;
  }
}

async function closeDb() {
  if (pool) {
    const p = pool;
    pool = null;
    await p.end();
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
}

module.exports = { initDb, getDb: initDb, get, all, run, withTransaction, closeDb, isPostgres };
