# LINGOUP IDIOMAS — site com servidor e banco de dados

Escola de idiomas com **servidor e banco de dados de verdade**. Não é uma página
estática: cadastro, login, progresso, provas e certificados ficam salvos no banco.

- 8 cursos: inglês, espanhol, português, francês, ucraniano, alemão, árabe e japonês
- 3 níveis por curso: Iniciante (A1–A2), Intermediário (B1–B2), Avançado (C1)
- 15 módulos e 30 lições por idioma, lições de 50 minutos, com frases, tradução e áudio
- Provas de nível com 10 questões (precisa de 7 acertos) e certificado ao concluir o Avançado
- Personagens de conversação: Emma, Diego, Ana, Hugo, Olena, Felix e Layla
- Preços: R$ 19,90/mês para um curso, R$ 29,90/mês para todos os cursos
- Pagamento por Pix com a chave **Borgex.sualoja@gmail.com** (manual, sem confirmação automática)
- Domínio: **lingoupidiomas.com.br** (registrado em 05/12/2026, expira em 05/12/2027 — ainda não apontado para uma hospedagem)

> ⚠️ **Este pacote não está no ar.** Nada foi registrado, pago ou publicado.
> Ele é o código pronto para colocar no ar — veja "Como colocar no ar" abaixo.

## O que tem aqui

```
lingoup-site/
├── package.json          # dependências: express, bcryptjs, jsonwebtoken, pg (SQLite é nativo do Node)
├── .env.example          # variáveis de ambiente (copiar para .env)
├── server/
│   ├── index.js          # servidor Express + todas as rotas da API
│   ├── db.js             # Postgres (DATABASE_URL) em produção, SQLite local sem DATABASE_URL; tabelas users, subscriptions, progress, quiz_attempts, certificates, courses
│   ├── auth.js           # senha de até 6 dígitos, hash com bcrypt, token JWT
│   └── seed.js           # 8 cursos, níveis, módulos, lições e frases
├── migrations/
│   └── postgres.sql      # tabelas do Postgres — o servidor executa este arquivo na primeira subida em produção
├── public/
│   ├── index.html        # página inicial, cadastro, login, preços, Pix, cursos
│   ├── styles.css        # visual da escola
│   └── app.js            # chama a API, salva progresso, botão voltar ao topo
└── data/                 # criado automaticamente — banco SQLite (não vai para o Git)
```

## Como rodar localmente

Pré-requisito: Node.js 22.5 ou mais novo (o SQLite usado é o `node:sqlite`, nativo do Node).

```bash
cd lingoup-site
npm install
cp .env.example .env
# Edite o .env e troque JWT_SECRET por uma frase secreta longa e aleatória.
npm start
```

Abra **http://localhost:3000** no navegador.

O banco é criado em `data/lingoup.db` na primeira execução, já com os 8 cursos.

## Banco de dados: SQLite local, Postgres em produção

- **Sem `DATABASE_URL`** (padrão local): o site usa **SQLite** (`data/lingoup.db`).
  É só para testar no computador.
- **Com `DATABASE_URL` definida**: o site usa **Postgres** (`pg`). É o modo
  de produção — cadastros, progresso, provas e certificados ficam salvos no
  Postgres e não se perdem nos deploys. O servidor cria as tabelas sozinho
  na primeira subida (executa `migrations/postgres.sql`) e faz o seed dos
  8 cursos, se a tabela `courses` estiver vazia.

```bash
# Testar o modo Postgres localmente (precisa de um Postgres rodando):
DATABASE_URL=postgres://usuario:senha@localhost:5432/lingoup npm start
# ou, com a URL no .env:
# DATABASE_URL=postgres://usuario:senha@localhost:5432/lingoup
```

Teste rápido da API:

```bash
# criar conta (senha de no máximo 6 dígitos)
curl -X POST http://localhost:3000/api/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Teste","email":"teste@exemplo.com","password":"123456"}'

# login (a conta criada NÃO entra direto — é preciso logar)
curl -X POST http://localhost:3000/api/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"teste@exemplo.com","password":"123456"}'

# listar cursos
curl http://localhost:3000/api/courses
```

## Rotas da API

| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/health` | Diz se o servidor está no ar |
| POST | `/api/register` | Cria conta (nome, e-mail, senha de até 6 dígitos) |
| POST | `/api/login` | Login com e-mail e senha, devolve token JWT |
| GET | `/api/me` | Dados do aluno logado e assinaturas |
| GET | `/api/courses` | Lista os 8 cursos |
| GET | `/api/courses/:code` | Curso completo com lições e frases |
| POST | `/api/subscribe` | Cria assinatura pendente (Pix manual) |
| POST | `/api/subscribe/:id/activate` | Liberação manual da assinatura |
| GET/POST | `/api/progress` | Ver e salvar progresso das lições |
| POST | `/api/exam` | Envia prova de nível, devolve nota e certificado |
| GET | `/api/certificates` | Certificados do aluno |
| GET | `/api/certificates/:courseCode` | Certificado de um curso |

## Como colocar no ar (deploy)

Opção recomendada, a mais simples e barata para começar:

1. **Banco em produção:** crie um banco **Postgres** grátis/baixo custo no
   [Render](https://render.com), [Railway](https://railway.app), [Supabase](https://supabase.com) ou [Neon](https://neon.tech).
   O código já usa o Postgres quando `DATABASE_URL` está definida: o servidor
   cria as tabelas sozinho na primeira subida (executa `migrations/postgres.sql`)
   e faz o seed dos 8 cursos. Se preferir criar as tabelas à mão antes, rode
   o arquivo `migrations/postgres.sql` no banco. As tabelas e os nomes das
   colunas são os mesmos do SQLite local.
2. **Servidor:** suba este repositório no **Render** (Web Service) ou **Railway**
   com o comando `npm install && npm start`, e configure as variáveis:
   `PORT` (dado pela plataforma), `JWT_SECRET` (secreto, longo e aleatório),
   `DATABASE_URL` (do Postgres) e `PIX_KEY=Borgex.sualoja@gmail.com`.
3. **Domínio:** o domínio **lingoupidiomas.com.br** já está registrado
   (expira em 05/12/2027). No painel da hospedagem (Render/Railway), adicione
   o domínio personalizado e copie os registros DNS que ela indicar para o
   painel do Registro.br. A propagação do DNS pode levar de minutos a algumas horas.
4. **Google:** depois do site no ar no domínio, cadastre-o no
   [Google Search Console](https://search.google.com/search-console) e envie o
   sitemap. O Google leva dias a semanas para começar a mostrar o site nas buscas.
   Não existe atalho para "aparecer no Google" sem o site estar no ar no domínio próprio.

## O que ainda falta (não está neste pacote)

- **Registrar o domínio** lingoupidiomas.com.br — ✅ já registrado (expira em 05/12/2027); falta apontá-lo para a hospedagem.
- **Hospedagem + Postgres** (conta no nome do Miguel) — o código já usa Postgres em produção; falta criar o Web Service e o banco no Render e ligar o `DATABASE_URL`.
- **Pagamento real:** hoje o Pix é manual — o aluno paga com a chave e a escola
  libera à mão (rota `/api/subscribe/:id/activate`). Para cobrar e liberar
  automaticamente, ligar uma conta de pagamento no nome do Miguel
  (Mercado Pago, Stripe, Asaas ou similar) com Pix e cartão. Sem isso, não há
  cobrança automática.
- **Pagamento dentro do app:** nas lojas (Play Store / App Store), assinaturas
  digitais em regra precisam usar o pagamento da loja (Google Play Billing /
  In-App Purchase). Pix manual por fora pode ser recusado na revisão.
- **App nas lojas:** o pacote do app está em `~/workspace/lingoup-app/` — ele
  precisa apontar para este servidor no ar, não para a versão pública estática.

## Segurança

- **Senhas nunca são guardadas em texto puro:** são guardadas como hash com bcrypt.
- **Nunca publique o `.env` nem o `JWT_SECRET`:** troque o segredo antes de colocar no ar.
- A rota de liberação manual da assinatura (`/api/subscribe/:id/activate`) é
  provisória: em produção, proteja-a com senha de administrador ou faça a
  liberação apenas depois de confirmar o Pix no extrato.
- Use sempre HTTPS em produção (a hospedagem já oferece certificado grátis).
- Faça backup regular do banco Postgres.
