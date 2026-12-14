-- LINGOUP IDIOMAS — migração para Postgres (produção).
-- O código já usa este banco: quando DATABASE_URL está definida, server/db.js
-- executa este arquivo na primeira subida (e faz o seed dos 8 cursos).
-- No desenvolvimento local, sem DATABASE_URL, o projeto usa SQLite com as
-- mesmas tabelas e colunas. Para produção: criar um banco Postgres (Render,
-- Railway, Supabase, Neon) e rodar este arquivo, ou deixar o próprio servidor
-- criar as tabelas na primeira subida.
-- Diferenças principais em relação ao SQLite:
--   * AUTOINCREMENT -> GENERATED ALWAYS AS IDENTITY
--   * datetime('now') -> now()
--   * ON CONFLICT ... DO NOTHING / DO UPDATE já é sintaxe Postgres
--   * data_json vira JSONB

CREATE TABLE IF NOT EXISTS users (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, plan, course_code)
);

-- Notificações dentro do site (sem depender de e-mail): ex. "suas lições
-- estão liberadas" quando o dono libera o acesso. seen_at = quando viu.
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subscription_id INTEGER,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  plan TEXT,
  course_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  seen_at TIMESTAMPTZ
);

-- Recuperação de senha: guarda só o HASH do token do link enviado por
-- e-mail, com validade curta e uso único.
CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS progress (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_code TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  score INTEGER,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, course_code, lesson_id)
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_code TEXT NOT NULL,
  level TEXT NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS certificates (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_code TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, course_code)
);

CREATE TABLE IF NOT EXISTS courses (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  flag TEXT,
  city TEXT,
  character_name TEXT,
  lang TEXT,
  data_json JSONB NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_progress_user ON progress(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_user ON quiz_attempts(user_id);

-- Contador de visitas do site (POST /api/visit soma 1; GET /api/visits lê).
CREATE TABLE IF NOT EXISTS site_counters (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  total INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Depoimentos enviados pelos alunos logados (POST /api/testimonials).
-- Os 6 depoimentos ilustrativos da página continuam no HTML, não no banco.
CREATE TABLE IF NOT EXISTS testimonials (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  course_code TEXT NOT NULL,
  stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_testimonials_created ON testimonials(created_at DESC);

-- Dias em que o aluno estudou (um por dia, no calendário de São Paulo):
-- alimenta os pontos e a sequência de dias estudando. A data é gravada
-- quando o aluno conclui uma lição (POST /api/progress com completed=1)
-- e preenchida para o progresso antigo pelo backfill em server/index.js.
CREATE TABLE IF NOT EXISTS study_days (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  study_date DATE NOT NULL,
  UNIQUE (user_id, study_date)
);

CREATE INDEX IF NOT EXISTS idx_study_days_user ON study_days(user_id);

-- "Acertou tudo" na Lição 1 (nota máxima no treino da 1ª lição):
-- só um selo de exibição na conta do aluno. NÃO abre lição paga —
-- o acesso continua dependendo só da assinatura ativa (hasAccess).
-- O servidor corrige as respostas com o gabarito dele antes de gravar.
CREATE TABLE IF NOT EXISTS quiz_perfect (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_code TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_code)
);

CREATE INDEX IF NOT EXISTS idx_quiz_perfect_user ON quiz_perfect(user_id);

-- Contas excluídas (pelo dono ou pelo próprio aluno): nome, e-mail,
-- motivo e data/hora da exclusão, para o dono conferir depois no painel.
CREATE TABLE IF NOT EXISTS account_deletions (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  reason TEXT NOT NULL,
  deleted_by TEXT NOT NULL DEFAULT 'owner' CHECK (deleted_by IN ('owner','self')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tentativas de pagamento pelo Asaas Checkout. Cada checkout é uma
-- linha própria, ligada à assinatura pendente e identificada por uma
-- externalReference única do produto. O histórico fica mesmo se o
-- checkout expirar, for cancelado ou o pagamento for reembolsado.
-- user_id/subscription_id viram NULL se a conta/assinatura for apagada,
-- para o registro financeiro não sumir junto.
CREATE TABLE IF NOT EXISTS payment_attempts (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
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
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payment_id TEXT,
  checkout_id TEXT,
  external_reference TEXT,
  payload_hash TEXT NOT NULL,
  processing_status TEXT NOT NULL DEFAULT 'processing'
    CHECK (processing_status IN ('processing','processed','ignored','failed')),
  result TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
