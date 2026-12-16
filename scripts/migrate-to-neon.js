// LINGOUP IDIOMAS — migração única Postgres → Postgres (Render → Neon).
//
// Uso manual, uma única vez (NÃO roda na inicialização do servidor):
//   OLD_DATABASE_URL=<url externa do banco antigo> \
//   DATABASE_URL=<url do banco novo (Neon)> \
//   node scripts/migrate-to-neon.js
//
// Na Render, o plano é: DATABASE_URL passa a ser a do Neon e uma variável
// temporária OLD_DATABASE_URL guarda a URL externa do banco antigo; o
// script é executado uma vez (shell/one-off) e a variável temporária é
// removida depois da conferência.
//
// Garantias:
//   * cria o schema no destino reusando migrations/postgres.sql;
//   * copia TODAS as tabelas na ordem segura de FKs, preservando os ids;
//   * idempotente: ON CONFLICT DO NOTHING — rodar de novo não duplica
//     nem apaga nada do destino;
//   * ajusta as sequences/identity para max(id) de cada tabela;
//   * imprime SOMENTE contagens por tabela (origem/destino);
//   * NUNCA imprime connection strings, senhas ou dados pessoais;
//   * tudo numa transação no destino: se algo falhar, nada é gravado.

const fs = require('fs');
const path = require('path');

// Ordem segura de FKs: pais antes dos filhos.
// users é pai de quase tudo; subscriptions é pai de payment_attempts.
const TABLES = [
  'users',
  'courses',
  'site_counters',
  'account_deletions',
  'asaas_webhook_events',
  'subscriptions',
  'notifications',
  'password_resets',
  'progress',
  'quiz_attempts',
  'certificates',
  'testimonials',
  'study_days',
  'quiz_perfect',
  'payment_attempts',
];

// Colunas esperadas por tabela (migrations/postgres.sql). Na execução,
// intersectamos com as colunas reais dos dois bancos, para tolerar um
// banco antigo criado antes de alguma coluna nova (e vice-versa).
const TABLE_COLUMNS = {
  users: ['id', 'name', 'email', 'password_hash', 'created_at'],
  courses: ['code', 'name', 'flag', 'city', 'character_name', 'lang', 'data_json'],
  site_counters: ['id', 'key', 'total', 'updated_at'],
  account_deletions: ['id', 'name', 'email', 'reason', 'deleted_by', 'created_at'],
  asaas_webhook_events: [
    'id', 'event_id', 'event_type', 'payment_id', 'checkout_id',
    'external_reference', 'payload_hash', 'processing_status', 'result',
    'created_at', 'updated_at',
  ],
  subscriptions: [
    'id', 'user_id', 'plan', 'course_code', 'price_cents', 'status',
    'payment_method', 'pix_key', 'mercadopago_payment_id',
    'access_expires_at', 'access_source', 'access_grant_attempt_id',
    'created_at',
  ],
  notifications: [
    'id', 'user_id', 'subscription_id', 'type', 'title', 'message',
    'plan', 'course_code', 'created_at', 'seen_at',
  ],
  password_resets: [
    'id', 'user_id', 'token_hash', 'expires_at', 'used_at', 'created_at',
  ],
  progress: [
    'id', 'user_id', 'course_code', 'lesson_id', 'completed', 'score',
    'updated_at',
  ],
  quiz_attempts: [
    'id', 'user_id', 'course_code', 'level', 'score', 'total', 'passed',
    'created_at',
  ],
  certificates: ['id', 'user_id', 'course_code', 'issued_at'],
  testimonials: [
    'id', 'user_id', 'name', 'course_code', 'stars', 'text', 'created_at',
  ],
  study_days: ['id', 'user_id', 'study_date'],
  quiz_perfect: ['id', 'user_id', 'course_code', 'created_at'],
  payment_attempts: [
    'id', 'subscription_id', 'user_id', 'provider', 'product', 'plan',
    'course_code', 'amount_cents', 'external_reference', 'checkout_id',
    'checkout_url', 'checkout_expires_at', 'payment_id', 'billing_type',
    'status', 'confirmed_at', 'access_starts_at', 'access_expires_at',
    'refunded_at', 'created_at', 'updated_at',
  ],
};

const BATCH_SIZE = 500;

function quoteIdent(name) {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) {
    throw new Error(`Identificador inválido: ${name}`);
  }
  return `"${name}"`;
}

// INSERT multi-linha preservando ids (OVERRIDING SYSTEM VALUE é exigido
// pelas colunas GENERATED ALWAYS AS IDENTITY) e sem duplicar em reexecução.
function buildInsertSql(table, columns, rowCount) {
  const cols = columns.map(quoteIdent).join(', ');
  const tuples = [];
  for (let r = 0; r < rowCount; r += 1) {
    const placeholders = columns.map((_, c) => `$${r * columns.length + c + 1}`);
    tuples.push(`(${placeholders.join(', ')})`);
  }
  return (
    `INSERT INTO ${quoteIdent(table)} (${cols}) ` +
    `OVERRIDING SYSTEM VALUE VALUES ${tuples.join(', ')} ` +
    'ON CONFLICT DO NOTHING'
  );
}

function chunk(rows, size = BATCH_SIZE) {
  const out = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

// Valores vindos do pg: JSONB chega como objeto (precisa voltar a texto
// para o INSERT), Date e booleanos o próprio driver serializa.
function normalizeValue(value) {
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    return JSON.stringify(value);
  }
  return value;
}

function validateEnv(env) {
  const missing = [];
  if (!env.OLD_DATABASE_URL) missing.push('OLD_DATABASE_URL (banco antigo, origem)');
  if (!env.DATABASE_URL) missing.push('DATABASE_URL (banco novo/Neon, destino)');
  if (missing.length > 0) {
    throw new Error(
      `Faltando variável de ambiente: ${missing.join(' e ')}. ` +
        'Defina as duas e rode de novo. Nenhum banco foi acessado.',
    );
  }
  if (env.OLD_DATABASE_URL === env.DATABASE_URL) {
    throw new Error(
      'OLD_DATABASE_URL e DATABASE_URL são iguais — origem e destino ' +
        'precisam ser bancos diferentes. Nada foi feito.',
    );
  }
  return { sourceUrl: env.OLD_DATABASE_URL, destUrl: env.DATABASE_URL };
}

function poolConfig(url) {
  // Mesmo critério de server/db.js: SSL fora de localhost.
  const isLocal = /localhost|127\.0\.0\.1/.test(url);
  return {
    connectionString: url,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 1,
  };
}

async function tableColumns(client, table) {
  const res = await client.query(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1`,
    [table],
  );
  return new Set(res.rows.map((r) => r.column_name));
}

async function countRows(client, table) {
  const res = await client.query(
    `SELECT COUNT(*)::int AS total FROM ${quoteIdent(table)}`,
  );
  return res.rows[0].total;
}

async function migrate({ sourceUrl, destUrl, log = console.log }) {
  const { Pool } = require('pg');
  const source = new Pool(poolConfig(sourceUrl));
  const dest = new Pool(poolConfig(destUrl));
  const sourceClient = await source.connect();
  const destClient = await dest.connect();
  try {
    // Schema no destino: mesma fonte de verdade do app.
    const schema = fs.readFileSync(
      path.join(__dirname, '..', 'migrations', 'postgres.sql'),
      'utf8',
    );
    await destClient.query(schema);
    // Bancos antigos podem não ter colunas que o app adiciona na subida
    // (ver initDb em server/db.js); garante as mesmas no destino.
    await destClient.query(
      `ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS payment_method
       TEXT NOT NULL DEFAULT 'pix' CHECK (payment_method IN ('pix','debit','credit'))`,
    );
    await destClient.query(
      'ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS mercadopago_payment_id TEXT',
    );
    await destClient.query(
      'ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS access_expires_at TEXT',
    );
    await destClient.query(
      'ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS access_source TEXT',
    );
    await destClient.query(
      'ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS access_grant_attempt_id INTEGER',
    );
    await destClient.query(
      'ALTER TABLE study_days ADD COLUMN IF NOT EXISTS id SERIAL',
    );

    // Origem em snapshot somente-leitura; destino numa transação só —
    // ou migra tudo, ou não grava nada.
    await sourceClient.query('BEGIN TRANSACTION READ ONLY');
    await destClient.query('BEGIN');

    const report = [];
    for (const table of TABLES) {
      const [sourceCols, destCols] = await Promise.all([
        tableColumns(sourceClient, table),
        tableColumns(destClient, table),
      ]);
      if (sourceCols.size === 0) {
        // Tabela ainda não existe na origem: nada a copiar.
        report.push({ table, source: 0, destBefore: await countRows(destClient, table), inserted: 0, destAfter: null, skipped: true });
        continue;
      }
      const columns = TABLE_COLUMNS[table].filter(
        (c) => sourceCols.has(c) && destCols.has(c),
      );
      if (columns.length === 0) {
        throw new Error(`Tabela ${table}: nenhuma coluna em comum entre origem e destino.`);
      }

      const destBefore = await countRows(destClient, table);
      const orderBy = columns.includes('id') ? ' ORDER BY id' : '';
      const { rows } = await sourceClient.query(
        `SELECT ${columns.map(quoteIdent).join(', ')} FROM ${quoteIdent(table)}${orderBy}`,
      );

      let inserted = 0;
      for (const batch of chunk(rows)) {
        const values = [];
        for (const row of batch) {
          for (const col of columns) values.push(normalizeValue(row[col]));
        }
        const res = await destClient.query(
          buildInsertSql(table, columns, batch.length),
          values,
        );
        inserted += res.rowCount;
      }

      // Sequence/identity passa a continuar depois do maior id copiado.
      if (columns.includes('id')) {
        await destClient.query(
          `SELECT setval(pg_get_serial_sequence($1, 'id'),
                         COALESCE((SELECT MAX(id) FROM ${quoteIdent(table)}), 1),
                         (SELECT MAX(id) IS NOT NULL FROM ${quoteIdent(table)}))`,
          [table],
        );
      }

      const destAfter = await countRows(destClient, table);
      report.push({ table, source: rows.length, destBefore, inserted, destAfter });
    }

    await destClient.query('COMMIT');
    await sourceClient.query('COMMIT');

    log('Migração concluída. Contagens por tabela (origem → destino):');
    for (const r of report) {
      if (r.skipped) {
        log(`  ${r.table}: origem sem a tabela; destino tinha ${r.destBefore} (mantido)`);
      } else {
        log(
          `  ${r.table}: origem ${r.source}, destino ${r.destBefore} → ${r.destAfter} ` +
            `(+${r.inserted} inseridas)`,
        );
      }
    }
    const mismatches = report.filter(
      (r) => !r.skipped && r.destAfter < r.source,
    );
    if (mismatches.length > 0) {
      log(
        'ATENÇÃO: destino com menos linhas que a origem em: ' +
          mismatches.map((r) => r.table).join(', ') +
          '. Confira antes de desligar o banco antigo.',
      );
    }
    return report;
  } catch (err) {
    await destClient.query('ROLLBACK').catch(() => {});
    await sourceClient.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    sourceClient.release();
    destClient.release();
    await source.end().catch(() => {});
    await dest.end().catch(() => {});
  }
}

async function main() {
  const { sourceUrl, destUrl } = validateEnv(process.env);
  await migrate({ sourceUrl, destUrl });
}

if (require.main === module) {
  main().catch((err) => {
    // Só a mensagem do erro — nunca connection string nem dados.
    console.error(`Migração NÃO concluída: ${err.message}`);
    process.exitCode = 1;
  });
}

module.exports = {
  TABLES,
  TABLE_COLUMNS,
  buildInsertSql,
  chunk,
  normalizeValue,
  quoteIdent,
  validateEnv,
  migrate,
};
