// LINGOUP IDIOMAS — integração com o Asaas Checkout (Pix e cartão).
//
// Regras de segurança e de negócio:
// - A chave da API vem SOMENTE de ASAAS_API_KEY (variável do
//   servidor/Render). ASAAS_WEBHOOK_TOKEN é opcional: quando definido
//   (e diferente da chave), o header do webhook é conferido; sem ele,
//   nenhum evento libera ou cancela acesso sem antes conferir o
//   pagamento na API do Asaas com a chave do servidor.
//   Nenhum segredo fica no código, no banco ou nos logs.
// - Sem ASAAS_API_KEY, o checkout Asaas fica desligado e o site
//   continua exatamente como hoje: Pix manual + liberação pelo dono.
// - O aluno paga na página hospedada do Asaas e preenche os próprios
//   dados lá (inclusive CPF); este site nunca coleta CPF nem cartão.
// - Redirect de sucesso NÃO confirma pagamento, e CHECKOUT_PAID
//   sozinho também não: só PAYMENT_CONFIRMED/PAYMENT_RECEIVED com o
//   pagamento conferido na API do Asaas libera os 30 dias.
// - externalReference identifica produto/assinatura/tentativa:
//   lingoup:sub:<id>:attempt:<uuid>:plan:<single|all>
//   Eventos de outro produto são ignorados, sem tocar em acesso.
// - Webhook é "at least once": evento repetido não duplica prazo.
//   Pagamentos distintos e válidos somam 30 dias cada um, a partir do
//   fim do acesso vigente (renovação antecipada não perde dias).
// - Expiração/cancelamento/reembolso/chargeback atualizam a tentativa
//   sem apagar o histórico (payment_attempts + asaas_webhook_events).

const crypto = require('crypto');

const PRODUCT = 'lingoup';
const ACCESS_DAYS = 30;
const CONFIRMED_PAYMENT_STATUSES = new Set(['CONFIRMED', 'RECEIVED', 'RECEIVED_IN_CASH']);
const CONFIRMED_EVENTS = new Set(['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED', 'CHECKOUT_PAID']);

function cleanBaseUrl(value) {
  return String(value || 'https://api.asaas.com/v3').replace(/\/$/, '');
}

function configFromEnv(env = process.env) {
  const apiKey = String(env.ASAAS_API_KEY || '').trim();
  const webhookToken = String(env.ASAAS_WEBHOOK_TOKEN || '').trim();
  const minutes = Number(env.ASAAS_CHECKOUT_MINUTES || 60);
  return {
    apiKey,
    webhookToken,
    apiBaseUrl: cleanBaseUrl(env.ASAAS_API_BASE_URL),
    checkoutMinutes: Number.isInteger(minutes) && minutes >= 10 && minutes <= 1440 ? minutes : 60,
    siteUrl: String(env.SITE_URL || 'https://lingoupidiomas.com.br').replace(/\/$/, ''),
  };
}

function webhookTokenLooksValid(token) {
  return typeof token === 'string' && token.length >= 32 && token.length <= 255 && !/\s/.test(token);
}

function effectiveWebhookToken(config) {
  const token = String(config.webhookToken || '').trim();
  // Token vazio ou igual à chave da API (colar errado) = modo sem token:
  // a proteção passa a ser a conferência do pagamento na API.
  if (!token || token === config.apiKey) return '';
  return token;
}

function isConfigured(config) {
  if (!config.apiKey) return false;
  const token = effectiveWebhookToken(config);
  // Token definido mas inválido fecha a integração (erro de configuração).
  return !token || webhookTokenLooksValid(token);
}

function timingSafeEqualText(a, b) {
  const ha = crypto.createHash('sha256').update(String(a || '')).digest();
  const hb = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function amountToCents(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}

function checkoutItemsTotalCents(checkout) {
  if (!checkout || !Array.isArray(checkout.items) || !checkout.items.length) return null;
  let total = 0;
  for (const item of checkout.items) {
    const cents = amountToCents(item && item.value);
    const quantity = Number(item && item.quantity);
    if (cents === null || !Number.isInteger(quantity) || quantity <= 0) return null;
    total += cents * quantity;
  }
  return total;
}

function parseExternalReference(reference) {
  const match = /^lingoup:sub:(\d+):attempt:([A-Za-z0-9-]+):plan:(single|all)$/.exec(String(reference || ''));
  if (!match) return null;
  return { subscriptionId: Number(match[1]), attemptUuid: match[2], plan: match[3] };
}

function asaasError(message, code, status) {
  const error = new Error(message);
  error.code = code;
  if (status) error.status = status;
  return error;
}

function createAsaasService({ db, config = configFromEnv(), fetchImpl = globalThis.fetch, now = () => new Date(), notifyAccessReleased = null, logger = console }) {
  if (!db) throw new Error('createAsaasService precisa do banco (db).');
  if (typeof fetchImpl !== 'function') throw new Error('createAsaasService precisa de fetch.');

  async function apiRequest(path, { method = 'GET', body } = {}) {
    if (!config.apiKey) throw asaasError('Asaas não configurado no servidor.', 'ASAAS_NOT_CONFIGURED', 503);
    let response;
    try {
      response = await fetchImpl(`${config.apiBaseUrl}${path}`, {
        method,
        headers: {
          access_token: config.apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'User-Agent': 'LINGOUP-IDIOMAS/1.0',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });
    } catch (e) {
      throw asaasError('Não foi possível falar com o Asaas agora. Tente de novo em alguns minutos.', 'ASAAS_NETWORK_ERROR', 502);
    }
    const text = await response.text().catch(() => '');
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!response.ok) {
      // Registra só código e descrição do erro (sem dados do pagador:
      // sequências longas de dígitos são mascaradas).
      const first = data && Array.isArray(data.errors) ? data.errors[0] : null;
      const description = first && first.description
        ? String(first.description).replace(/\d{6,}/g, '***').slice(0, 200)
        : '';
      const code = first && first.code ? String(first.code).slice(0, 60) : '';
      if (logger && logger.error) logger.error(`[asaas] API respondeu ${response.status} em ${method} ${path.split('?')[0]} ${code} ${description}`);
      throw asaasError(
        description
          ? `O Asaas recusou: ${description} Confira os dados e tente de novo.`
          : 'O Asaas recusou a operação agora. Tente de novo em alguns minutos.',
        'ASAAS_API_ERROR',
        response.status >= 500 ? 502 : 400,
      );
    }
    return data;
  }

  async function findReusableCheckout(subscriptionId, amountCents) {
    const rows = await db.all(
      `SELECT * FROM payment_attempts
       WHERE subscription_id = ? AND provider = 'asaas' AND product = ?
         AND amount_cents = ? AND status = 'checkout_created'
         AND checkout_url IS NOT NULL
       ORDER BY created_at DESC, id DESC`,
      [subscriptionId, PRODUCT, amountCents],
    );
    const current = now().getTime();
    return rows.find((row) => {
      if (!row.checkout_expires_at) return false;
      // Margem de 2 minutos para o aluno não cair num checkout vencendo.
      return new Date(row.checkout_expires_at).getTime() > current + 2 * 60 * 1000;
    }) || null;
  }

  async function createCheckout({ subscription, planLabel, courseName, amountCents: requestedAmountCents }) {
    if (!isConfigured(config)) {
      throw asaasError('Pagamento pelo Asaas ainda não está ligado. Use o Pix manual abaixo.', 'ASAAS_NOT_CONFIGURED', 503);
    }
    if (!subscription || !subscription.id) throw asaasError('Assinatura não encontrada.', 'SUBSCRIPTION_NOT_FOUND', 404);
    const amountCents = Number(requestedAmountCents || subscription.price_cents);
    if (!Number.isInteger(amountCents) || amountCents <= 0) throw asaasError('Valor da assinatura inválido.', 'INVALID_AMOUNT', 400);

    const reusable = await findReusableCheckout(subscription.id, amountCents);
    if (reusable) {
      return {
        attemptId: reusable.id,
        checkoutId: reusable.checkout_id,
        checkoutUrl: reusable.checkout_url,
        externalReference: reusable.external_reference,
        expiresAt: reusable.checkout_expires_at,
        reused: true,
      };
    }

    const attemptUuid = crypto.randomUUID();
    const externalReference = `${PRODUCT}:sub:${subscription.id}:attempt:${attemptUuid}:plan:${subscription.plan}`;
    const inserted = await db.run(
      `INSERT INTO payment_attempts
        (subscription_id, user_id, provider, product, plan, course_code, amount_cents, external_reference, status)
       VALUES (?, ?, 'asaas', ?, ?, ?, ?, ?, 'created')`,
      [subscription.id, subscription.user_id, PRODUCT, subscription.plan, subscription.course_code || null, amountCents, externalReference],
    );
    const attemptId = inserted.lastInsertRowid;
    const itemName = `LINGOUP IDIOMAS — ${planLabel || subscription.plan}`;
    const description = subscription.plan === 'all'
      ? 'Acesso a todos os cursos por 30 dias. Sem renovação automática.'
      : `Acesso ao curso ${courseName || subscription.course_code || ''} por 30 dias. Sem renovação automática.`;
    const payload = {
      billingTypes: ['PIX', 'CREDIT_CARD'],
      chargeTypes: ['DETACHED'],
      minutesToExpire: config.checkoutMinutes,
      externalReference,
      callback: {
        successUrl: `${config.siteUrl}/?pagamento=asaas-sucesso#prices`,
        cancelUrl: `${config.siteUrl}/?pagamento=asaas-cancelado#prices`,
        expiredUrl: `${config.siteUrl}/?pagamento=asaas-expirado#prices`,
      },
      items: [{
        name: itemName,
        description,
        quantity: 1,
        value: amountCents / 100,
      }],
    };

    let checkout;
    try {
      checkout = await apiRequest('/checkouts', { method: 'POST', body: payload });
    } catch (e) {
      await db.run(
        "UPDATE payment_attempts SET status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [attemptId],
      ).catch(() => {});
      throw e;
    }
    if (!checkout || !checkout.id) {
      await db.run(
        "UPDATE payment_attempts SET status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [attemptId],
      ).catch(() => {});
      throw asaasError('O Asaas não devolveu o checkout. Tente de novo em alguns minutos.', 'ASAAS_INVALID_RESPONSE', 502);
    }

    let checkoutUrl = `https://asaas.com/checkoutSession/show?id=${encodeURIComponent(checkout.id)}`;
    if (checkout.link) {
      try {
        const parsedLink = new URL(String(checkout.link));
        if (parsedLink.protocol === 'https:' && /(^|\.)asaas\.com$/.test(parsedLink.hostname)) {
          checkoutUrl = parsedLink.toString();
        }
      } catch { /* mantém a URL montada pelo id */ }
    }
    const expiresAt = new Date(now().getTime() + config.checkoutMinutes * 60 * 1000).toISOString();
    await db.run(
      `UPDATE payment_attempts
       SET checkout_id = ?, checkout_url = ?, checkout_expires_at = ?,
           status = 'checkout_created', updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [String(checkout.id), checkoutUrl, expiresAt, attemptId],
    );
    return { attemptId, checkoutId: String(checkout.id), checkoutUrl, externalReference, expiresAt, reused: false };
  }


  function onlyDigits(value) { return String(value || '').replace(/\D/g, ''); }

  function cpfLooksValid(cpf) {
    const digits = onlyDigits(cpf);
    if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
    for (const size of [9, 10]) {
      let sum = 0;
      for (let i = 0; i < size; i += 1) sum += Number(digits[i]) * (size + 1 - i);
      const check = (sum * 10) % 11 % 10;
      if (check !== Number(digits[size])) return false;
    }
    return true;
  }

  function validateCustomerData(customerData) {
    const name = String((customerData && customerData.name) || '').trim();
    const email = String((customerData && customerData.email) || '').trim().toLowerCase();
    const cpfCnpj = onlyDigits(customerData && customerData.cpfCnpj);
    let phone = onlyDigits(customerData && customerData.phone);
    if (phone.length > 11 && phone.startsWith('55')) phone = phone.slice(2);
    if (name.length < 3) throw asaasError('Informe o nome completo do pagador.', 'INVALID_CUSTOMER', 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw asaasError('Informe um e-mail válido.', 'INVALID_CUSTOMER', 400);
    if (!cpfLooksValid(cpfCnpj)) throw asaasError('Informe um CPF válido do pagador.', 'INVALID_CUSTOMER', 400);
    if (phone.length < 10 || phone.length > 11) throw asaasError('Informe o celular com DDD.', 'INVALID_CUSTOMER', 400);
    return { name, email, cpfCnpj, phone };
  }

  // Formulário no site (nome, e-mail, CPF, celular, forma de pagamento)
  // -> cobrança no Asaas -> página segura do Asaas (invoiceUrl), onde o
  // cliente digita os dados do cartão de crédito ou débito. Número de
  // cartão nunca passa por este site. CPF não é guardado no banco.
  async function createInvoicePayment({ subscription, planLabel, courseName, amountCents: requestedAmountCents, customerData, method }) {
    if (!isConfigured(config)) {
      throw asaasError('Pagamento pelo Asaas ainda não está ligado. Use o Pix manual abaixo.', 'ASAAS_NOT_CONFIGURED', 503);
    }
    if (!subscription || !subscription.id) throw asaasError('Assinatura não encontrada.', 'SUBSCRIPTION_NOT_FOUND', 404);
    const amountCents = Number(requestedAmountCents || subscription.price_cents);
    if (!Number.isInteger(amountCents) || amountCents <= 0) throw asaasError('Valor da assinatura inválido.', 'INVALID_AMOUNT', 400);
    const customer = validateCustomerData(customerData);
    const chosenMethod = ['pix', 'credit', 'debit'].includes(method) ? method : 'pix';
    // Débito só existe na página da fatura do Asaas com billingType
    // CREDIT_CARD (documentação oficial); lá o cliente escolhe
    // crédito ou débito ao digitar o cartão.
    const billingType = chosenMethod === 'pix' ? 'PIX' : 'CREDIT_CARD';

    const reusable = await findReusableCheckout(subscription.id, amountCents);
    if (reusable && reusable.billing_type === billingType) {
      return {
        attemptId: reusable.id,
        checkoutId: reusable.checkout_id,
        checkoutUrl: reusable.checkout_url,
        externalReference: reusable.external_reference,
        expiresAt: reusable.checkout_expires_at,
        reused: true,
      };
    }

    // Cliente no Asaas: reaproveita pelo CPF, senão cadastra.
    let asaasCustomer = null;
    const found = await apiRequest(`/customers?cpfCnpj=${encodeURIComponent(customer.cpfCnpj)}`);
    if (found && Array.isArray(found.data) && found.data.length) asaasCustomer = found.data[0];
    if (!asaasCustomer || !asaasCustomer.id) {
      asaasCustomer = await apiRequest('/customers', {
        method: 'POST',
        body: {
          name: customer.name,
          cpfCnpj: customer.cpfCnpj,
          email: customer.email,
          mobilePhone: customer.phone,
          externalReference: `${PRODUCT}:user:${subscription.user_id}`,
        },
      });
    }
    if (!asaasCustomer || !asaasCustomer.id) {
      throw asaasError('Não foi possível cadastrar o pagador no Asaas. Tente de novo.', 'ASAAS_INVALID_RESPONSE', 502);
    }

    const attemptUuid = crypto.randomUUID();
    const externalReference = `${PRODUCT}:sub:${subscription.id}:attempt:${attemptUuid}:plan:${subscription.plan}`;
    const inserted = await db.run(
      `INSERT INTO payment_attempts
        (subscription_id, user_id, provider, product, plan, course_code, amount_cents, external_reference, status, billing_type)
       VALUES (?, ?, 'asaas', ?, ?, ?, ?, ?, 'created', ?)`,
      [subscription.id, subscription.user_id, PRODUCT, subscription.plan, subscription.course_code || null, amountCents, externalReference, billingType],
    );
    const attemptId = inserted.lastInsertRowid;
    const description = subscription.plan === 'all'
      ? 'LINGOUP IDIOMAS — todos os cursos por 30 dias. Sem renovação automática.'
      : `LINGOUP IDIOMAS — curso ${courseName || subscription.course_code || ''} por 30 dias. Sem renovação automática.`;
    const dueDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(now());

    let payment;
    try {
      payment = await apiRequest('/payments', {
        method: 'POST',
        body: {
          customer: asaasCustomer.id,
          billingType,
          value: amountCents / 100,
          dueDate,
          description,
          externalReference,
        },
      });
    } catch (e) {
      await db.run(
        "UPDATE payment_attempts SET status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [attemptId],
      ).catch(() => {});
      throw e;
    }
    if (!payment || !payment.id || !payment.invoiceUrl) {
      await db.run(
        "UPDATE payment_attempts SET status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [attemptId],
      ).catch(() => {});
      throw asaasError('O Asaas não devolveu a página de pagamento. Tente de novo em alguns minutos.', 'ASAAS_INVALID_RESPONSE', 502);
    }
    let invoiceUrl = null;
    try {
      const parsed = new URL(String(payment.invoiceUrl));
      if (parsed.protocol === 'https:' && /(^|\.)asaas\.com$/.test(parsed.hostname)) invoiceUrl = parsed.toString();
    } catch { invoiceUrl = null; }
    if (!invoiceUrl) {
      throw asaasError('O Asaas devolveu um link de pagamento inválido.', 'ASAAS_INVALID_RESPONSE', 502);
    }
    const expiresAt = new Date(now().getTime() + config.checkoutMinutes * 60 * 1000).toISOString();
    await db.run(
      `UPDATE payment_attempts
       SET payment_id = ?, checkout_url = ?, checkout_expires_at = ?,
           status = 'checkout_created', updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [String(payment.id), invoiceUrl, expiresAt, attemptId],
    );
    return { attemptId, checkoutId: null, checkoutUrl: invoiceUrl, externalReference, expiresAt, reused: false };
  }

  function verifyWebhookToken(receivedToken) {
    const token = effectiveWebhookToken(config);
    if (!token) return true; // sem token: vale a conferência na API
    if (!webhookTokenLooksValid(token)) return false;
    return timingSafeEqualText(receivedToken, token);
  }

  async function claimEvent({ eventId, eventType, paymentId, checkoutId, externalReference, payloadHash }) {
    const existing = await db.get('SELECT * FROM asaas_webhook_events WHERE event_id = ?', [eventId]);
    if (existing) {
      if (existing.processing_status === 'processed' || existing.processing_status === 'ignored') {
        return { duplicate: true, event: existing };
      }
      if (existing.processing_status === 'processing') {
        const updatedAt = existing.updated_at ? new Date(String(existing.updated_at).replace(' ', 'T') + (String(existing.updated_at).includes('T') ? '' : 'Z')) : null;
        const stale = !updatedAt || Number.isNaN(updatedAt.getTime()) || now().getTime() - updatedAt.getTime() > 2 * 60 * 1000;
        if (!stale) {
          // Outra entrega está processando agora: devolve erro para o
          // Asaas repetir depois, em vez de confirmar uma entrega que
          // ainda pode falhar na primeira tentativa.
          throw asaasError('Evento do Asaas já está sendo processado.', 'ASAAS_EVENT_PROCESSING', 409);
        }
        // Processo anterior morreu no meio: reaproveita o evento.
        await db.run(
          `UPDATE asaas_webhook_events
           SET processing_status = 'processing', result = NULL, updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [existing.id],
        );
        return { duplicate: false, event: existing };
      }
      await db.run(
        `UPDATE asaas_webhook_events
         SET processing_status = 'processing', result = NULL, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [existing.id],
      );
      return { duplicate: false, event: existing };
    }
    try {
      const inserted = await db.run(
        `INSERT INTO asaas_webhook_events
          (event_id, event_type, payment_id, checkout_id, external_reference, payload_hash, processing_status)
         VALUES (?, ?, ?, ?, ?, ?, 'processing')`,
        [eventId, eventType, paymentId || null, checkoutId || null, externalReference || null, payloadHash],
      );
      return { duplicate: false, event: { id: inserted.lastInsertRowid, event_id: eventId } };
    } catch (e) {
      // Corrida entre duas entregas simultâneas: a outra venceu o INSERT.
      const raced = await db.get('SELECT * FROM asaas_webhook_events WHERE event_id = ?', [eventId]);
      if (raced && (raced.processing_status === 'processed' || raced.processing_status === 'ignored')) {
        return { duplicate: true, event: raced };
      }
      if (raced) throw asaasError('Evento do Asaas já está sendo processado.', 'ASAAS_EVENT_PROCESSING', 409);
      throw e;
    }
  }

  async function finishEvent(eventRowId, processingStatus, result) {
    await db.run(
      `UPDATE asaas_webhook_events
       SET processing_status = ?, result = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [processingStatus, result, eventRowId],
    );
  }

  async function findAttempt({ payment, checkout }) {
    const externalReference = (payment && payment.externalReference) || (checkout && checkout.externalReference) || null;
    if (externalReference) {
      const parsed = parseExternalReference(externalReference);
      if (!parsed) return { attempt: null, externalReference, reason: 'other_product' };
      const attempt = await db.get('SELECT * FROM payment_attempts WHERE external_reference = ?', [externalReference]);
      return { attempt: attempt || null, externalReference, reason: attempt ? null : 'unknown_attempt' };
    }
    if (checkout && checkout.id) {
      const attempt = await db.get('SELECT * FROM payment_attempts WHERE checkout_id = ?', [String(checkout.id)]);
      return { attempt: attempt || null, externalReference: attempt ? attempt.external_reference : null, reason: attempt ? null : 'unknown_checkout' };
    }
    if (payment && payment.id) {
      const attempt = await db.get('SELECT * FROM payment_attempts WHERE payment_id = ?', [String(payment.id)]);
      return { attempt: attempt || null, externalReference: attempt ? attempt.external_reference : null, reason: attempt ? null : 'unknown_payment' };
    }
    return { attempt: null, externalReference: null, reason: 'missing_reference' };
  }

  async function verifiedPayment(payment) {
    if (!payment || !payment.id) return payment;
    if (!config.apiKey) return payment;
    const fetched = await apiRequest(`/payments/${encodeURIComponent(payment.id)}`);
    if (!fetched || String(fetched.id) !== String(payment.id)) {
      throw asaasError('Pagamento não conferido na API do Asaas.', 'ASAAS_PAYMENT_NOT_VERIFIED', 502);
    }
    return fetched;
  }

  function validateConfirmedPayment({ attempt, payment, checkout }) {
    const parsed = parseExternalReference(attempt.external_reference);
    if (!parsed || Number(attempt.subscription_id) !== parsed.subscriptionId || attempt.plan !== parsed.plan) {
      return 'invalid_attempt_reference';
    }
    if (payment) {
      if (payment.externalReference && payment.externalReference !== attempt.external_reference) return 'external_reference_mismatch';
      if (amountToCents(payment.value) !== Number(attempt.amount_cents)) return 'amount_mismatch';
      if (!CONFIRMED_PAYMENT_STATUSES.has(String(payment.status || ''))) return 'payment_not_confirmed';
      if (payment.billingType && !['PIX', 'CREDIT_CARD', 'DEBIT_CARD'].includes(String(payment.billingType))) return 'billing_type_mismatch';
      if (payment.deleted) return 'payment_deleted';
      return null;
    }
    if (checkout) {
      if (String(checkout.id) !== String(attempt.checkout_id)) return 'checkout_mismatch';
      if (checkout.externalReference && checkout.externalReference !== attempt.external_reference) return 'external_reference_mismatch';
      if (String(checkout.status || '') !== 'PAID') return 'checkout_not_paid';
      const total = checkoutItemsTotalCents(checkout);
      if (total !== null && total !== Number(attempt.amount_cents)) return 'amount_mismatch';
      return null;
    }
    return 'missing_payment';
  }

  async function grantAccess(attempt, { payment, checkout }) {
    let grantedSubscription = null;
    let action = 'already_granted';
    await db.withTransaction(async (tx) => {
      const lock = tx.isPostgres ? ' FOR UPDATE' : '';
      const currentAttempt = await tx.get(`SELECT * FROM payment_attempts WHERE id = ?${lock}`, [attempt.id]);
      if (!currentAttempt || !currentAttempt.subscription_id) {
        action = 'attempt_without_subscription';
        return;
      }
      if (['refunded', 'chargeback_requested', 'chargeback_dispute'].includes(currentAttempt.status)) {
        action = 'attempt_reversed';
        return;
      }
      const subscription = await tx.get(`SELECT * FROM subscriptions WHERE id = ?${lock}`, [currentAttempt.subscription_id]);
      if (!subscription) {
        action = 'subscription_missing';
        return;
      }

      const paymentId = payment && payment.id ? String(payment.id) : currentAttempt.payment_id;
      const billingType = payment && payment.billingType ? String(payment.billingType) : currentAttempt.billing_type;
      const nextStatus = payment && String(payment.status) === 'RECEIVED' ? 'received' : 'confirmed';

      if (currentAttempt.access_expires_at && ['confirmed', 'received', 'partially_refunded', 'refund_in_progress', 'chargeback_reversal_pending'].includes(currentAttempt.status)) {
        await tx.run(
          `UPDATE payment_attempts
           SET payment_id = COALESCE(payment_id, ?), billing_type = COALESCE(?, billing_type),
               status = CASE WHEN status IN ('partially_refunded','refund_in_progress') THEN status ELSE ? END,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [paymentId || null, billingType || null, nextStatus, currentAttempt.id],
        );
        if (currentAttempt.status === 'chargeback_reversal_pending') {
          const originalExpiry = new Date(currentAttempt.access_expires_at);
          if (originalExpiry.getTime() > now().getTime() && subscription.status !== 'active') {
            await tx.run(
              `UPDATE subscriptions
               SET status = 'active', access_expires_at = ?, access_source = 'asaas',
                   access_grant_attempt_id = ?, payment_method = ?
               WHERE id = ?`,
              [currentAttempt.access_expires_at, currentAttempt.id, billingType === 'CREDIT_CARD' ? 'credit' : billingType === 'DEBIT_CARD' ? 'debit' : 'pix', subscription.id],
            );
          }
        } else if (billingType && Number(subscription.access_grant_attempt_id || 0) === Number(currentAttempt.id)) {
          await tx.run(
            'UPDATE subscriptions SET payment_method = ? WHERE id = ?',
            [billingType === 'CREDIT_CARD' ? 'credit' : billingType === 'DEBIT_CARD' ? 'debit' : 'pix', subscription.id],
          );
        }
        action = 'already_granted';
        return;
      }

      const currentTime = now();
      const currentExpiry = subscription.status === 'active' && subscription.access_expires_at
        ? new Date(subscription.access_expires_at)
        : null;
      const startsAt = currentExpiry && currentExpiry.getTime() > currentTime.getTime() ? currentExpiry : currentTime;
      const expiresAt = new Date(startsAt.getTime() + ACCESS_DAYS * 24 * 60 * 60 * 1000);
      const confirmedAt = currentTime.toISOString();

      await tx.run(
        `UPDATE payment_attempts
         SET payment_id = COALESCE(payment_id, ?), billing_type = COALESCE(billing_type, ?),
             status = ?, confirmed_at = COALESCE(confirmed_at, ?),
             access_starts_at = ?, access_expires_at = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [paymentId || null, billingType || null, nextStatus, confirmedAt, startsAt.toISOString(), expiresAt.toISOString(), currentAttempt.id],
      );
      await tx.run(
        `UPDATE subscriptions
         SET status = 'active', price_cents = ?, payment_method = ?,
             access_expires_at = ?, access_source = 'asaas', access_grant_attempt_id = ?
         WHERE id = ?`,
        [
          Number(currentAttempt.amount_cents),
          billingType === 'CREDIT_CARD' ? 'credit' : billingType === 'DEBIT_CARD' ? 'debit' : 'pix',
          expiresAt.toISOString(),
          currentAttempt.id,
          subscription.id,
        ],
      );
      grantedSubscription = await tx.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
      action = 'granted';
    });

    if (action === 'granted' && grantedSubscription && notifyAccessReleased) {
      await notifyAccessReleased(grantedSubscription).catch((e) => {
        if (logger && logger.error) logger.error('[asaas] Falha ao avisar liberação:', e.message);
      });
    }
    return { action, subscription: grantedSubscription };
  }

  async function updateAttemptStatus(attempt, status, { payment, onlyIfNotGranted = true, excludeStatuses = [], onlyFromStatuses = [] } = {}) {
    const paymentId = payment && payment.id ? String(payment.id) : null;
    const billingType = payment && payment.billingType ? String(payment.billingType) : null;
    const safeStatuses = (values) => values.filter((value) => /^[a-z_]+$/.test(value));
    const excluded = safeStatuses(excludeStatuses);
    const onlyFrom = safeStatuses(onlyFromStatuses);
    const guard = [
      excluded.length ? `AND status NOT IN (${excluded.map((value) => `'${value}'`).join(',')})` : '',
      onlyFrom.length ? `AND status IN (${onlyFrom.map((value) => `'${value}'`).join(',')})` : '',
    ].join(' ');
    if (onlyIfNotGranted) {
      const result = await db.run(
        `UPDATE payment_attempts
         SET status = ?, payment_id = COALESCE(payment_id, ?),
             billing_type = COALESCE(billing_type, ?), updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND access_expires_at IS NULL
           AND status NOT IN ('confirmed','received','partially_refunded','refunded') ${guard}`,
        [status, paymentId, billingType, attempt.id],
      );
      return result.changes ? 'updated' : 'kept_granted';
    }
    const result = await db.run(
      `UPDATE payment_attempts
       SET status = ?, payment_id = COALESCE(payment_id, ?),
           billing_type = COALESCE(billing_type, ?), updated_at = CURRENT_TIMESTAMP
       WHERE id = ? ${guard}`,
      [status, paymentId, billingType, attempt.id],
    );
    return result.changes ? 'updated' : 'kept_current_status';
  }

  async function reverseGrant(attempt, { payment, status }) {
    let action = 'reversed';
    await db.withTransaction(async (tx) => {
      const lock = tx.isPostgres ? ' FOR UPDATE' : '';
      const currentAttempt = await tx.get(`SELECT * FROM payment_attempts WHERE id = ?${lock}`, [attempt.id]);
      if (!currentAttempt) {
        action = 'attempt_missing';
        return;
      }
      const alreadyReversed = currentAttempt.status === status && currentAttempt.refunded_at;
      await tx.run(
        `UPDATE payment_attempts
         SET status = ?, payment_id = COALESCE(payment_id, ?),
             billing_type = COALESCE(billing_type, ?),
             refunded_at = COALESCE(refunded_at, ?), updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          status,
          payment && payment.id ? String(payment.id) : null,
          payment && payment.billingType ? String(payment.billingType) : null,
          now().toISOString(),
          currentAttempt.id,
        ],
      );
      if (!currentAttempt.subscription_id || !currentAttempt.access_expires_at) {
        action = alreadyReversed ? 'already_reversed' : 'reversed_without_grant';
        return;
      }

      const subscription = await tx.get(`SELECT * FROM subscriptions WHERE id = ?${lock}`, [currentAttempt.subscription_id]);
      if (!subscription) {
        action = 'subscription_missing';
        return;
      }

      // Outro pagamento Asaas válido ainda cobre o aluno?
      const otherGrants = await tx.all(
        `SELECT * FROM payment_attempts
         WHERE subscription_id = ? AND id != ? AND access_expires_at IS NOT NULL
           AND status IN ('confirmed','received','partially_refunded')
         ORDER BY access_expires_at DESC`,
        [subscription.id, currentAttempt.id],
      );
      const currentTime = now();
      const otherExpiry = otherGrants.length ? new Date(otherGrants[0].access_expires_at) : null;
      if (otherExpiry && otherExpiry.getTime() > currentTime.getTime()) {
        await tx.run(
          `UPDATE subscriptions
           SET status = 'active', access_expires_at = ?, access_source = 'asaas',
               access_grant_attempt_id = ?
           WHERE id = ?`,
          [otherExpiry.toISOString(), otherGrants[0].id, subscription.id],
        );
        action = 'reversed_other_grant_kept';
        return;
      }

      // Acesso manual vigente, concedido pelo dono, não é apagado por
      // reembolso de um checkout Asaas que não era a fonte do prazo.
      const subscriptionExpiry = subscription.access_expires_at ? new Date(subscription.access_expires_at) : null;
      if (
        subscription.status === 'active' &&
        subscription.access_source === 'manual' &&
        subscriptionExpiry && subscriptionExpiry.getTime() > currentTime.getTime() &&
        Number(subscription.access_grant_attempt_id || 0) !== Number(currentAttempt.id)
      ) {
        action = 'reversed_manual_access_kept';
        return;
      }

      await tx.run(
        `UPDATE subscriptions
         SET status = 'cancelled', access_expires_at = ?, access_source = 'asaas',
             access_grant_attempt_id = ?
         WHERE id = ?`,
        [currentTime.toISOString(), currentAttempt.id, subscription.id],
      );
      await tx.run('DELETE FROM notifications WHERE subscription_id = ? AND seen_at IS NULL', [subscription.id]);
      action = alreadyReversed ? 'already_reversed' : 'reversed_access_cancelled';
    });
    return { action };
  }

  async function processWebhook(payload) {
    const eventType = String((payload && payload.event) || '');
    if (!eventType) throw asaasError('Evento do Asaas sem tipo.', 'INVALID_WEBHOOK', 400);
    const payment = payload.payment || null;
    const checkout = payload.checkout || null;
    const payloadHash = crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
    const eventId = String(payload.id || `hash:${payloadHash}`);
    const externalReference = (payment && payment.externalReference) || (checkout && checkout.externalReference) || null;

    const claim = await claimEvent({
      eventId,
      eventType,
      paymentId: payment && payment.id ? String(payment.id) : null,
      checkoutId: checkout && checkout.id ? String(checkout.id) : null,
      externalReference,
      payloadHash,
    });
    if (claim.duplicate) return { ok: true, duplicate: true, action: 'duplicate_event' };

    try {
      const found = await findAttempt({ payment, checkout });
      if (!found.attempt) {
        await finishEvent(claim.event.id, 'ignored', found.reason || 'unknown_attempt');
        return { ok: true, duplicate: false, action: 'ignored', reason: found.reason || 'unknown_attempt' };
      }
      const attempt = found.attempt;
      let result;

      if (eventType === 'CHECKOUT_PAID' && !payment) {
        // Sem objeto de pagamento não há o que conferir na API; quem
        // libera é o PAYMENT_CONFIRMED/PAYMENT_RECEIVED do mesmo checkout.
        await finishEvent(claim.event.id, 'processed', 'awaiting_payment_confirmation');
        return { ok: true, duplicate: false, action: 'awaiting_payment_confirmation' };
      } else if (CONFIRMED_EVENTS.has(eventType)) {
        const authoritativePayment = payment ? await verifiedPayment(payment) : null;
        const invalid = validateConfirmedPayment({ attempt, payment: authoritativePayment, checkout });
        if (invalid) {
          await finishEvent(claim.event.id, 'ignored', invalid);
          return { ok: true, duplicate: false, action: 'ignored', reason: invalid };
        }
        result = await grantAccess(attempt, { payment: authoritativePayment, checkout });
      } else if (eventType === 'CHECKOUT_CREATED') {
        result = { action: await updateAttemptStatus(attempt, 'checkout_created', { payment }) };
      } else if (eventType === 'CHECKOUT_EXPIRED') {
        result = { action: await updateAttemptStatus(attempt, 'expired', { payment }) };
      } else if (eventType === 'CHECKOUT_CANCELED' || eventType === 'CHECKOUT_CANCELLED') {
        result = { action: await updateAttemptStatus(attempt, 'cancelled', { payment }) };
      } else if (eventType === 'PAYMENT_CREATED' || eventType === 'PAYMENT_UPDATED' || eventType === 'PAYMENT_RESTORED') {
        result = { action: await updateAttemptStatus(attempt, 'pending', { payment }) };
      } else if (eventType === 'PAYMENT_APPROVED_BY_RISK_ANALYSIS') {
        result = { action: await updateAttemptStatus(attempt, 'pending', { payment }) };
      } else if (eventType === 'PAYMENT_AWAITING_RISK_ANALYSIS') {
        result = { action: await updateAttemptStatus(attempt, 'awaiting_risk_analysis', { payment }) };
      } else if (eventType === 'PAYMENT_OVERDUE') {
        result = { action: await updateAttemptStatus(attempt, 'overdue', { payment }) };
      } else if (eventType === 'PAYMENT_DELETED') {
        result = { action: await updateAttemptStatus(attempt, 'cancelled', { payment }) };
      } else if (eventType === 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED' || eventType === 'PAYMENT_REPROVED_BY_RISK_ANALYSIS') {
        result = { action: await updateAttemptStatus(attempt, 'failed', { payment }) };
      } else if (eventType === 'PAYMENT_REFUND_IN_PROGRESS') {
        result = { action: await updateAttemptStatus(attempt, 'refund_in_progress', { payment, onlyIfNotGranted: false, excludeStatuses: ['refunded', 'chargeback_requested', 'chargeback_dispute'] }) };
      } else if (eventType === 'PAYMENT_PARTIALLY_REFUNDED') {
        // Reembolso parcial não cancela sozinho: fica registrado para o
        // dono conferir. Reembolso total vem como PAYMENT_REFUNDED.
        result = { action: await updateAttemptStatus(attempt, 'partially_refunded', { payment, onlyIfNotGranted: false, excludeStatuses: ['refunded', 'chargeback_requested', 'chargeback_dispute'] }) };
      } else if (eventType === 'PAYMENT_REFUNDED' || eventType === 'PAYMENT_RECEIVED_IN_CASH_UNDONE') {
        // Cancelar acesso exige o pagamento conferido na API como
        // reembolsado; payload sozinho nunca cancela.
        const authoritativePayment = payment ? await verifiedPayment(payment) : null;
        if (!authoritativePayment || String(authoritativePayment.status || '') !== 'REFUNDED') {
          await finishEvent(claim.event.id, 'ignored', 'payment_not_refunded');
          return { ok: true, duplicate: false, action: 'ignored', reason: 'payment_not_refunded' };
        }
        result = await reverseGrant(attempt, { payment: authoritativePayment, status: 'refunded' });
      } else if (eventType === 'PAYMENT_CHARGEBACK_REQUESTED' || eventType === 'PAYMENT_CHARGEBACK_DISPUTE' || eventType === 'PAYMENT_AWAITING_CHARGEBACK_REVERSAL') {
        const expected = {
          PAYMENT_CHARGEBACK_REQUESTED: ['chargeback_requested', 'CHARGEBACK_REQUESTED'],
          PAYMENT_CHARGEBACK_DISPUTE: ['chargeback_dispute', 'CHARGEBACK_DISPUTE'],
          PAYMENT_AWAITING_CHARGEBACK_REVERSAL: ['chargeback_reversal_pending', 'AWAITING_CHARGEBACK_REVERSAL'],
        }[eventType];
        const authoritativePayment = payment ? await verifiedPayment(payment) : null;
        if (!authoritativePayment || String(authoritativePayment.status || '') !== expected[1]) {
          await finishEvent(claim.event.id, 'ignored', 'chargeback_not_confirmed');
          return { ok: true, duplicate: false, action: 'ignored', reason: 'chargeback_not_confirmed' };
        }
        result = {
          action: await updateAttemptStatus(attempt, expected[0], {
            payment: authoritativePayment,
            onlyIfNotGranted: false,
            excludeStatuses: eventType === 'PAYMENT_CHARGEBACK_REQUESTED' ? ['refunded', 'chargeback_dispute'] : eventType === 'PAYMENT_CHARGEBACK_DISPUTE' ? ['refunded'] : [],
            onlyFromStatuses: eventType === 'PAYMENT_AWAITING_CHARGEBACK_REVERSAL' ? ['chargeback_requested', 'chargeback_dispute', 'refunded'] : [],
          }),
        };
      } else if (eventType === 'PAYMENT_REFUND_DENIED') {
        const fresh = await db.get('SELECT * FROM payment_attempts WHERE id = ?', [attempt.id]);
        if (fresh && fresh.access_expires_at) {
          result = { action: await updateAttemptStatus(attempt, 'confirmed', { payment, onlyIfNotGranted: false, onlyFromStatuses: ['refund_in_progress'] }) };
        } else {
          result = { action: await updateAttemptStatus(attempt, 'pending', { payment }) };
        }
      } else {
        await finishEvent(claim.event.id, 'ignored', 'unsupported_event');
        return { ok: true, duplicate: false, action: 'ignored', reason: 'unsupported_event' };
      }

      await finishEvent(claim.event.id, 'processed', result.action);
      return { ok: true, duplicate: false, action: result.action };
    } catch (e) {
      await finishEvent(claim.event.id, 'failed', e.code || 'processing_error').catch(() => {});
      throw e;
    }
  }

  return {
    config,
    isConfigured: () => isConfigured(config),
    webhookConfigured: () => isConfigured(config),
    createCheckout,
    createInvoicePayment,
    verifyWebhookToken,
    processWebhook,
  };
}

module.exports = {
  createAsaasService,
  configFromEnv,
  isConfigured,
  webhookTokenLooksValid,
  parseExternalReference,
  amountToCents,
  checkoutItemsTotalCents,
};
