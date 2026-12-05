# LINGOUP IDIOMAS — Como colocar no ar (GitHub + Render)

Guia passo a passo para subir o site com servidor e banco de dados e ligar
o domínio **lingoupidiomas.com.br** (já registrado, expira em 05/12/2027).

> ⚠️ **Nada foi criado, enviado ou pago.** Este pacote só está preparado.
> GitHub, Render, domínio e hospedagem são contas no nome do Miguel.

## O que já está pronto

- Código do site em `~/workspace/lingoup-site/` (Node.js + Express)
- 8 cursos, cadastro/login, progresso, provas, certificado e Pix; checkout com Pix, cartão de débito e cartão de crédito (cartão em breve, via Mercado Pago)
- `package.json` com `start` (`node server/index.js`) e Node `>= 22.5`
- `.gitignore` (não envia `node_modules/`, `data/` nem `.env`)
- `render.yaml` (cria o Web Service + o Postgres no Render)
- `migrations/postgres.sql` (cria as tabelas no Postgres)

## Passo 1 — Criar o repositório no GitHub

1. Entre em [github.com](https://github.com) e crie uma conta (se ainda não tiver).
2. Clique em **New repository**, nome: `lingoup-idiomas`, e crie (pode ser privado).
3. No computador, dentro da pasta do projeto, envie o código:

```bash
cd ~/workspace/lingoup-site
git init
git add .
git commit -m "LINGOUP IDIOMAS — site com servidor e banco de dados"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/lingoup-idiomas.git
git push -u origin main
```

Conferir: o repositório **não** pode conter `node_modules/`, a pasta `data/` nem
o arquivo `.env` (o `.gitignore` já impede isso). O `.env.example` pode ir —
ele não tem segredo nenhum.

## Passo 2 — Criar o Web Service no Render (NÃO é Static Site)

1. Entre em [render.com](https://render.com) e crie uma conta (pode entrar com o GitHub).
2. Clique em **New + → Web Service**.
3. Conecte o repositório `lingoup-idiomas` do GitHub.
4. Configure assim:
   - **Name:** `lingoup-idiomas`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free (para testar; ver o aviso sobre dados no Passo 3)
5. Clique em **Create Web Service** e espere o deploy terminar.
6. Teste o endereço que o Render der (algo como
   `https://lingoup-idiomas.onrender.com`): abra `/api/health` — tem que
   responder `{"ok":true,"school":"LINGOUP IDIOMAS"}`.

> O plano grátis do Render "dorme" depois de um tempo sem acesso e demora
> alguns segundos para acordar no primeiro acesso. Isso é normal no grátis.

## Passo 3 — Criar o banco Postgres

1. No Render, clique em **New + → PostgreSQL**.
2. **Name:** `lingoup-db`, **Plan:** Free, e crie.
3. Copie a **Internal Database URL** do banco.
4. No Web Service, vá em **Environment** e adicione:
   - `DATABASE_URL` = a Internal Database URL copiada
   - `JWT_SECRET` = clique em **Generate** (uma frase secreta longa; nunca use a do `.env.example`)
   - `PIX_KEY` = `Borgex.sualoja@gmail.com`
   - `MERCADO_PAGO_ACCESS_TOKEN` = deixar sem preencher por enquanto; só definir quando a conta Mercado Pago do Miguel for ligada (a cobrança por cartão só começa depois disso)
   - `LLM_PROVIDER` + `LLM_API_KEY` = deixar sem preencher por enquanto; só definir quando o Miguel criar a chave de IA dele (OpenAI ou Gemini) para ativar o diálogo aberto do chat — sem a chave, o chat funciona no modo guiado (ver README.md)
   - `PORT` = o Render já define sozinho, não precisa criar.
5. Rode a migração para criar as tabelas (no **Shell** do Web Service, ou no
   seu computador com `psql`) — ou pule este passo: o servidor cria as tabelas
   sozinho na primeira subida, executando `migrations/postgres.sql`:

```bash
psql "$DATABASE_URL" -f migrations/postgres.sql
```

### ✅ Postgres — migração feita no código

O código agora usa o Postgres quando `DATABASE_URL` está definida
(`server/db.js`, biblioteca `pg`): cria as tabelas na primeira subida e faz
o seed dos 8 cursos. Sem `DATABASE_URL`, ele usa SQLite local — só para
testar no computador. Ou seja: com o `DATABASE_URL` ligado no Render, os
cadastros, o progresso, as provas e os certificados ficam salvos no Postgres
e não se perdem nos deploys.

## Passo 4 — Ligar o domínio lingoupidiomas.com.br

1. No Render, no Web Service, vá em **Settings → Custom Domains** e clique
   em **Add Custom Domain**.
2. Digite `lingoupidiomas.com.br` e confirme.
3. O Render vai mostrar os registros DNS (um `A` e/ou `CNAME`) para copiar.
4. Entre em [registro.br](https://registro.br), abra o painel, clique em
   **administrar lingoupidiomas.com.br** e cole esses registros DNS.
5. Aguarde a propagação (de minutos a algumas horas). O certificado HTTPS
   o Render emite sozinho, de graça.
6. Teste abrindo `https://lingoupidiomas.com.br` e depois
   `https://lingoupidiomas.com.br/api/health`.

## Passo 5 — Colocar no Google

1. Depois do site no ar no domínio, cadastre-o no
   [Google Search Console](https://search.google.com/search-console).
2. Envie o sitemap. O Google leva dias a semanas para começar a mostrar o
   site nas buscas.

## O que o Miguel ainda precisa fazer

- [ ] Conta no GitHub e repositório `lingoup-idiomas` com este código (incluindo `server/db.js`, `server/index.js`, `package.json`, `render.yaml`, `.env.example` e `migrations/postgres.sql` atualizados para Postgres)
- [ ] Conta no Render, Web Service + Postgres criados
- [ ] Variáveis de ambiente configuradas (`JWT_SECRET`, `DATABASE_URL`, `PIX_KEY`)
- [ ] Domínio apontado no Registro.br (domínio já registrado até 05/12/2027)
- [ ] Teste final: criar conta, fazer login, estudar uma lição e ver o progresso salvo

## Lembretes

- **Nunca envie o `.env` para o GitHub** — ele tem o segredo do JWT.
- O Pix continua **manual**: o aluno paga com a chave
  `Borgex.sualoja@gmail.com` e a escola libera o acesso. O pagamento com
  cartão de débito e crédito será pelo **Mercado Pago**: a cobrança real por
  cartão só começa depois de ligar a conta Mercado Pago do Miguel
  (`MERCADO_PAGO_ACCESS_TOKEN` nas variáveis de ambiente + checkout do
  Mercado Pago). Nenhuma conta Mercado Pago foi criada e nenhuma credencial
  foi pedida. O site não pede nem guarda dados de cartão.
- O plano grátis do Postgres do Render expira em 90 dias — para produção,
  use um plano pago (a partir de ~US$ 6/mês) ou outro provedor (Supabase,
  Neon).
