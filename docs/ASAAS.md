# LINGOUP IDIOMAS — Asaas Checkout

Integração preparada para Pix/cartão hospedado no Asaas, sem coletar CPF ou
cartão neste site. O Pix manual continua disponível como reserva.

## Como funciona

1. Aluno logado escolhe um curso (`R$ 19,90`) ou todos (`R$ 29,90`).
2. `POST /api/asaas/checkout` cria uma tentativa em `payment_attempts` e um
   checkout avulso (`DETACHED`, sem renovação automática) no Asaas.
3. A `externalReference` identifica produto, assinatura e tentativa:
   `lingoup:sub:<id>:attempt:<uuid>:plan:<single|all>`.
4. O aluno paga na página do Asaas e preenche os próprios dados lá.
5. O retorno ao site não confirma pagamento. Só o webhook autenticado
   `POST /api/webhooks/asaas`, após conferir valor/referência/status e o
   pagamento na API quando há chave, libera 30 dias.
6. Evento repetido não duplica prazo. Pagamento distinto e válido soma
   mais 30 dias a partir do fim do acesso vigente.
7. Expiração, cancelamento, reembolso e chargeback atualizam a tentativa
   sem apagar o histórico.

## Variáveis no Render

Definir somente no painel do Render, nunca no Git/chat/navegador:

- `ASAAS_API_KEY` — chave de produção da conta Asaas.
- `ASAAS_WEBHOOK_TOKEN` — opcional. Token secreto próprio, 32 a 255
  caracteres, sem espaços e diferente da chave de API. Sem ele (ou igual
  à chave, por colar errado), nenhum evento libera/cancela acesso sem
  conferir o pagamento na API do Asaas; `CHECKOUT_PAID` sozinho nunca
  libera, quem libera é `PAYMENT_CONFIRMED`/`PAYMENT_RECEIVED` conferido.
- `ASAAS_API_BASE_URL=https://api.asaas.com/v3`
- `ASAAS_CHECKOUT_MINUTES=60`
- `SITE_URL=https://lingoupidiomas.com.br`

Sem `ASAAS_API_KEY`, o botão do Asaas não aparece e o site mantém
apenas o Pix manual.

## Webhook no Asaas

- URL: `https://lingoupidiomas.com.br/api/webhooks/asaas`
- Nome sugerido: `LINGOUP IDIOMAS - pagamentos`; envio sequencial (`SEQUENTIALLY`), `apiVersion: 3` e e-mail de alertas do dono (obrigatório na criação pela API).
- Se o Asaas recusar misturar eventos de checkout e cobrança num webhook só, criar dois webhooks para a mesma URL/token: um `CHECKOUT_*`, outro `PAYMENT_*`.
- `authToken`: exatamente o mesmo valor de `ASAAS_WEBHOOK_TOKEN`.
- Eventos:
  - `CHECKOUT_CREATED`
  - `CHECKOUT_PAID`
  - `CHECKOUT_CANCELED`
  - `CHECKOUT_EXPIRED`
  - `PAYMENT_CONFIRMED`
  - `PAYMENT_RECEIVED`
  - `PAYMENT_OVERDUE`
  - `PAYMENT_DELETED`
  - `PAYMENT_REFUNDED`
  - `PAYMENT_PARTIALLY_REFUNDED`
  - `PAYMENT_REFUND_IN_PROGRESS`
  - `PAYMENT_REFUND_DENIED`
  - `PAYMENT_CHARGEBACK_REQUESTED`
  - `PAYMENT_CHARGEBACK_DISPUTE`
  - `PAYMENT_CREDIT_CARD_CAPTURE_REFUSED`
  - `PAYMENT_AWAITING_RISK_ANALYSIS`
  - `PAYMENT_APPROVED_BY_RISK_ANALYSIS`
  - `PAYMENT_AWAITING_CHARGEBACK_REVERSAL`
  - `PAYMENT_REPROVED_BY_RISK_ANALYSIS`

## Publicação e teste real

1. Conferir se os dados bancários da conta Asaas estão concluídos.
2. Fazer backup do Postgres, auditar possíveis assinaturas `all` duplicadas antigas e publicar o código.
3. Definir as variáveis no Render e reiniciar o serviço.
4. Cadastrar o webhook acima no Asaas.
5. Confirmar que o botão “Pagar com Pix ou cartão no Asaas” aparece.
6. Fazer um pagamento real pequeno/controlado de um plano, conferir o
   webhook, a tentativa em `payment_attempts`, o acesso por 30 dias e a
   notificação ao aluno.
7. Repetir a conferência de duplicidade: o mesmo evento não pode somar
   prazo de novo.
8. Só depois anunciar Pix/cartão com liberação automática.

## Desligar rápido

Remover `ASAAS_API_KEY` ou `ASAAS_WEBHOOK_TOKEN` do Render e reiniciar.
O botão some e o Pix manual continua. Não apague `payment_attempts` nem
`asaas_webhook_events`: eles são o histórico financeiro/idempotência.

## Testes locais

```bash
npm test
```

Os testes usam Asaas simulado e banco SQLite temporário: criação do
checkout, webhook válido, duplicidade, outro produto, valor errado,
expiração, reembolso e fallback sem chave/token.
