# LINGOUP IDIOMAS — site com servidor e banco de dados

Escola de idiomas com **servidor e banco de dados de verdade**. Não é uma página
estática: cadastro, login, progresso, provas e certificados ficam salvos no banco.

- 8 cursos: inglês, espanhol, português, francês, ucraniano, alemão, árabe e japonês
- 3 níveis por curso: Iniciante (A1–A2), Intermediário (B1–B2), Avançado (C1)
- 15 módulos e 30 lições por idioma, lições de 50 minutos, com frases, tradução e áudio
- **Lições completas nos 3 níveis:** todas as 30 lições de cada idioma têm **12 frases** com tradução, **quiz com 4 perguntas** e um **mini-diálogo por módulo** (com áudio por fala). No **Avançado (lições 21–30)**, o quiz inclui uma pergunta para **digitar a resposta** no idioma estudado. O conteúdo novo das lições 11–30 é servido automaticamente pelo backfill `ensureFreshLessons` (compara as lições 1, 11 e 25), sem perder o progresso dos alunos nem os certificados; as lições pagas (2–30) continuam escondidas sem assinatura, inclusive os diálogos.
- **Leitura e música em cada idioma:** cada curso tem um texto de leitura na língua estudada (com tradução em português e botão de ouvir com a voz do personagem) sobre a cultura do país, e uma música famosa do país (título, artista, contexto cultural e links para ouvir no YouTube e no Spotify — nenhum áudio é embutido, baixado ou guardado; o aluno ouve na plataforma). Vem em `GET /api/courses/:code` nos campos `reading` e `music`
- Prova do Avançado com **20 questões, todas diferentes** — **15 de múltipla escolha e 5 digitadas** (o aluno escreve a resposta no idioma estudado) — precisa de **14 acertos**. No nível **Avançado, o treino de cada lição (21–30) também tem uma pergunta para digitar a resposta**; a correção das digitadas é tolerante (ignora maiúsculas, acentos, espaços e pontuação). O **certificado** só é emitido ao concluir o curso inteiro: a prova só fica disponível no final de tudo, depois de concluir **todas as 30 lições** dos 15 módulos — antes disso ela aparece bloqueada, dizendo quantas lições faltam, e o servidor também bloqueia o envio (403). O certificado só é emitido quando o aluno conclui **todas as 30 lições** **e** passa na prova do Avançado. Passar só na prova, sem terminar as lições, não emite. O **certificado completo é único e lista todos os cursos que o aluno já concluiu** — cada curso entra com idioma, nível Avançado, data de conclusão e código de verificação; um novo curso concluído aparece nele automaticamente. O certificado tem moldura dourada/azul, selo, assinatura à direita da Direção Pedagógica e pode ser visto, impresso e baixado em PDF na seção **🎓 Meus certificados** (rotas `GET /api/certificates` — lista enriquecida com todos os cursos — e `GET /api/certificates/:courseCode` — só um curso)
- **Contador de visitas no canto da tela:** no canto inferior esquerdo aparece "👥 X pessoas já entraram no site" — o total é contado de verdade pelo servidor (`POST /api/visit`, uma vez por sessão de navegador) e guardado no banco, então não zera quando o servidor reinicia.
- **Pronúncia nas línguas mais difíceis:** nas lições de alemão, ucraniano, japonês, árabe e francês, cada frase mostra "🗣️ Pronúncia:" com a transliteração e a aproximação do som escrita para quem fala português (ex.: alemão "Guten Morgen" → "gúten mórguen"; japonês em romaji; ucraniano e árabe transliterados). Inglês, espanhol e português continuam sem guia, porque a leitura já é próxima da escrita.
- **Visão focada do curso e 1ª lição grátis:** ao escolher um curso na conta, ele abre em **outra aba** do navegador (link `?course=<código>`, que carrega o curso direto ao abrir) e a aba do curso mostra **só o idioma escolhido** — os outros idiomas e as informações gerais (cursos, preços, depoimentos, certificados) somem enquanto o aluno estuda, com um botão "← Voltar para todos os cursos". A **Lição 1 é grátis** para experimentar, sem assinatura; depois de concluí-la, as **lições 2–30 aparecem bloqueadas (🔒)**, com os preços (**R$ 19,90/mês** só o curso, **R$ 29,90/mês** todos os cursos), a chave Pix e botões para assinar. Quem já tem **assinatura ativa** (Pix liberado ou plano de todos os cursos) continua com acesso total. O bloqueio também vale no servidor: `POST /api/progress` recusa concluir lições 2–30 sem acesso (403), e `GET /api/courses/:code` não entrega o conteúdo (frases e treino) das lições pagas para quem não assinou — só os títulos, com `locked: true`.
- Personagens de conversação: Emma (inglês, voz feminina), Diego (espanhol, voz masculina), Ana (português, voz feminina), Hugo (francês, voz masculina), Olena (ucraniano, voz feminina), Felix (alemão, voz masculina), Layla (árabe, voz feminina) e Kenji (japonês, voz masculina) — cada um fala e interage com o aluno na sua língua, com voz do seu gênero, usando a fala gratuita do navegador (sem API paga). A conversa é como uma **videochamada com o professor**: o professor aparece em destaque na tela, como na foto (rosto em arte SVG feita no próprio site, sem câmera real e sem vídeo de pessoa), com status "Online", indicador de "está falando..." e ondas de som animadas, e abaixo fica o fio de mensagens estilo **WhatsApp** (professor à esquerda, aluno à direita, com horário em cada balão). O aluno responde **falando no microfone** (reconhecimento de voz gratuito do navegador, no idioma estudado) **ou digitando**
- **Conversa aberta com o professor (IA):** o aluno dialoga livremente com o professor no idioma — ele responde, corrige os erros e faz perguntas para a conversa continuar. **Isso só funciona de verdade quando a IA está ligada** (ver seção "Conversa aberta com o professor (IA)" abaixo). Sem a chave da IA, o chat funciona no **modo guiado**: responde com frases das lições e perguntas do curso, e avisa ao aluno que o diálogo aberto ainda não está ativado — ele não finge entender texto livre.
- Preços: R$ 19,90/mês para um curso, R$ 29,90/mês para todos os cursos
- Pagamento por Pix com a chave **Borgex.sualoja@gmail.com** (manual, sem confirmação automática)
- Pagamento por Pix/cartão pelo **Asaas Checkout** quando `ASAAS_API_KEY` + `ASAAS_WEBHOOK_TOKEN` estão configurados no servidor; o aluno preenche os dados na página do Asaas e este site não pede nem guarda CPF/cartão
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
│   ├── index.html        # página inicial, cadastro, login, preços, Pix manual, Asaas Checkout, cursos
│   ├── styles.css        # visual da escola
│   └── app.js            # chama a API, salva progresso, conversa com o personagem por voz (microfone) ou digitando, botão voltar ao topo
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

# login (a conta criada NÃO entra direto — é preciso logar; no site, o
# cadastro some e aparece só o login, com "Conta criada com sucesso!" e o
# e-mail já preenchido; depois do login, a tela de login some e o aluno
# entra na conta — Sair volta para o login)
curl -X POST http://localhost:3000/api/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"teste@exemplo.com","password":"123456"}'

# listar cursos
curl http://localhost:3000/api/courses
```

## Conversa aberta com o professor (IA)

O chat do curso chama `POST /api/chat` com o código do curso, a mensagem
do aluno e o histórico da conversa. O servidor monta um prompt de
professor para o personagem (nome, idioma, cidade, gênero da voz) e
responde com `{ mode, reply, translation, correction, note }` — a resposta
no idioma, a tradução em português, a correção (quando há erro) e o modo.

**Dois modos — seja honesto com o aluno:**

| Modo | Quando | O que o aluno vê |
|---|---|---|
| **Aberto** (`mode: 'open'`) | `LLM_API_KEY` definida | O professor responde livremente a qualquer assunto no idioma, corrige os erros e faz perguntas para a conversa continuar. |
| **Guiado** (`mode: 'guided'`) | Sem chave | O professor responde com frases das lições e uma pergunta do curso, e mostra a nota: *"Modo guiado: o diálogo aberto com IA ainda não está ativado."* Correções só aparecem para erros certos e comuns (ex.: "Me name is" → "My name is", "I" minúsculo em inglês, "voce" → "você"). O chat **não finge** entender texto livre. |

**Por que não há diálogo aberto grátis sem chave:** nenhum serviço de IA
de verdade funciona sem uma chave de API — nem o plano gratuito do
Gemini (que exige criar uma chave, com limites de uso) nem a OpenAI
(paga por uso). Não existe IA de diálogo aberto embutida no navegador
nem no servidor. Qualquer promessa de "IA grátis sem chave" seria uma
IA falsa, que só repete frases prontas.

**Para ativar o diálogo aberto (passo do Miguel, na conta dele):**

1. Criar uma conta no provedor escolhido — [OpenAI](https://platform.openai.com)
   (paga por uso, modelo padrão `gpt-4o-mini`) ou
   [Google AI Studio / Gemini](https://aistudio.google.com)
   (plano gratuito com limites, modelo padrão `gemini-2.0-flash`) — e gerar
   uma chave de API nessa conta.
2. No Render (ou no `.env` local), definir:
   `LLM_PROVIDER=openai` (ou `gemini`), `LLM_API_KEY=<a chave>`,
   `LLM_MODEL=<modelo>` (opcional — os padrões acima já vêm prontos).
3. **Nunca commitar a chave no Git.** Ela vai só nas variáveis de ambiente.
4. Conferir em `GET /api/chat/status`: `openDialogue: true` significa que
   o diálogo aberto está ativo. Sem a chave, o status é `guided` e o chat
   continua funcionando no modo guiado.

Se a IA falhar (chave inválida, sem crédito, serviço fora do ar), o chat
não quebra: volta ao modo guiado e avisa o aluno, sem expor o erro técnico.
Limite de segurança: 20 mensagens de chat por IP por minuto.

## Rotas da API

| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/health` | Diz se o servidor está no ar |
| POST | `/api/register` | Cria conta (nome, e-mail, senha de até 6 dígitos) |
| POST | `/api/login` | Login com e-mail e senha, devolve token JWT |
| GET | `/api/me` | Dados do aluno logado e assinaturas |
| GET | `/api/courses` | Lista os 8 cursos (com título da leitura e da música de cada um) |
| GET | `/api/courses/:code` | Curso completo com lições e frases, leitura (`reading`: título, texto e tradução) e música do país (`music`: título, artista, descrição e links para ouvir no YouTube/Spotify). Sem assinatura ativa, as lições 2–30 vêm só com título e `locked: true` (a Lição 1 é grátis e vem completa) |
| GET | `/api/access/:courseCode` | (login) Diz se o aluno tem acesso pago ao curso (`hasAccess`, `plan`: `all`, `single` ou `null`) |
| POST | `/api/visit` | Soma 1 visita ao contador do site (total guardado no banco, tabela `site_counters`) |
| GET | `/api/visits` | Total de pessoas que já entraram no site (`{ visits }`), mostrado no canto inferior esquerdo da página |
| GET | `/api/chat/status` | Diz se o diálogo aberto com IA está ativo (`open`) ou no modo guiado (`guided`) |
| POST | `/api/chat` | Conversa aberta com o professor: `{ courseCode, message, history }` → `{ mode, reply, translation, correction, note }`. Sem `LLM_API_KEY`, responde no modo guiado (frases das lições) |
| POST | `/api/subscribe` | Cria assinatura pendente para Pix manual |
| POST | `/api/asaas/checkout` | (login) Cria checkout avulso Pix/cartão no Asaas e devolve a URL hospedada |
| POST | `/api/webhooks/asaas` | Webhook autenticado do Asaas; confirma pagamento, expiração, cancelamento e reembolso |
| GET | `/api/payment-methods` | Lista Pix manual e, quando configurado no servidor, Pix/cartão pelo Asaas |
| POST | `/api/subscribe/:id/activate` | Liberação manual da assinatura |
| GET/POST | `/api/progress` | Ver e salvar progresso das lições. Concluir lições 2–30 sem assinatura ativa é recusado (403) — só a Lição 1 é grátis |
| GET | `/api/exam/:courseCode` | Perguntas da prova do Avançado (20, todas diferentes) e se ela está liberada — bloqueada (`locked: true`, com quantas lições faltam) até concluir as 30 lições |
| POST | `/api/exam` | Envia a prova do Avançado (20 respostas, precisa de 14 acertos), devolve nota e certificado; bloqueado com 403 se faltarem lições. O certificado do Avançado só é emitido com as 30 lições concluídas — senão devolve `certificateBlocked` com quantas lições faltam |
| GET | `/api/certificates` | Certificados do aluno |
| GET | `/api/certificates/:courseCode` | Certificado de um curso (nome do aluno, idioma e data de emissão) |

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
- **Diálogo aberto com IA:** o endpoint `POST /api/chat` e o chat já estão
  prontos (prompt de professor por personagem, correção, tradução, modo
  guiado honesto quando não há chave). **Falta ligar a IA:** criar a chave
  de API no nome do Miguel (OpenAI ou Gemini — ver seção "Conversa aberta
  com o professor (IA)") e definir `LLM_API_KEY` nas variáveis de ambiente.
  Sem a chave, o chat funciona no modo guiado e avisa o aluno.
- **Pagamento real:** o Pix manual continua disponível e a escola libera à
  mão pelo Painel do dono. O Asaas Checkout já está implementado, mas só
  aparece depois de definir `ASAAS_API_KEY` + `ASAAS_WEBHOOK_TOKEN` no
  Render, cadastrar o webhook `POST /api/webhooks/asaas` no Asaas e fazer
  um pagamento real de teste. Redirect de sucesso não confirma pagamento;
  quem libera é o webhook autenticado após conferir o pagamento na API.
- **Pagamento dentro do app:** nas lojas (Play Store / App Store), assinaturas
  digitais em regra precisam usar o pagamento da loja (Google Play Billing /
  In-App Purchase). Pix manual por fora pode ser recusado na revisão.
- **App nas lojas:** o pacote do app está em `~/workspace/lingoup-app/` — ele
  precisa apontar para este servidor no ar, não para a versão pública estática.

## Segurança

- **Senhas nunca são guardadas em texto puro:** são guardadas como hash com bcrypt.
- **Nunca publique o `.env` nem o `JWT_SECRET`:** troque o segredo antes de colocar no ar.
- A autoativação pelo aluno (`/api/subscribe/:id/activate`) devolve 403.
  Só o dono libera Pix manual no Painel do dono, ou o webhook autenticado
  do Asaas libera após confirmação válida.
- Use sempre HTTPS em produção (a hospedagem já oferece certificado grátis).
- Faça backup regular do banco Postgres.
