// Testes locais da integração Asaas com API simulada (mock).
// Nenhuma chamada real, cobrança ou segredo é usado aqui.
const fs = require('fs');
const os = require('os');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert/strict');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lingoup-asaas-test-'));
process.env.DATABASE_PATH = path.join(tempDir, 'test.db');
delete process.env.DATABASE_URL;

const db = require('../server/db');
const { createAsaasService } = require('../server/asaas');

const WEBHOOK_TOKEN = 'token-de-teste-com-mais-de-32-caracteres';
let fixedNow = new Date('2026-12-14T12:00:00.000Z');
let checkoutPayload = null;
let checkoutHeaders = null;
let paymentToReturn = null;
let paymentFetchCount = 0;
let notifications = 0;
let checkoutCount = 0;
let customerPayload = null;
let invoicePaymentPayload = null;

async function mockFetch(url, options = {}) {
  const pathname = new URL(url).pathname;
  if (options.method === 'POST' && pathname.endsWith('/checkouts')) {
    checkoutPayload = JSON.parse(options.body);
    checkoutHeaders = options.headers;
    checkoutCount += 1;
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ id: `checkout-test-${checkoutCount}` }),
    };
  }
  if (pathname.endsWith('/customers') && options.method !== 'POST') {
    return { ok: true, status: 200, text: async () => JSON.stringify({ data: [] }) };
  }
  if (pathname.endsWith('/customers') && options.method === 'POST') {
    customerPayload = JSON.parse(options.body);
    return { ok: true, status: 200, text: async () => JSON.stringify({ id: 'cus_test_1' }) };
  }
  if (pathname.endsWith('/payments') && options.method === 'POST') {
    invoicePaymentPayload = JSON.parse(options.body);
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        id: 'pay_invoice_1',
        invoiceUrl: 'https://www.asaas.com/i/pay_invoice_1',
        status: 'PENDING',
      }),
    };
  }
  if (pathname.includes('/payments/')) {
    paymentFetchCount += 1;
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify(paymentToReturn),
    };
  }
  return { ok: false, status: 404, text: async () => JSON.stringify({ error: 'not found' }) };
}

function makeService(overrides = {}) {
  return createAsaasService({
    db,
    config: {
      apiKey: 'chave-de-teste',
      webhookToken: WEBHOOK_TOKEN,
      apiBaseUrl: 'https://api.asaas.com/v3',
      checkoutMinutes: 60,
      siteUrl: 'https://lingoupidiomas.com.br',
      ...overrides,
    },
    fetchImpl: mockFetch,
    now: () => new Date(fixedNow),
    notifyAccessReleased: async () => { notifications += 1; },
    logger: { error: () => {}, log: () => {} },
  });
}

async function createUserAndSubscription(email, plan = 'single', courseCode = 'en', priceCents = 1990) {
  const user = await db.run(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
    ['Aluno Teste', email, 'hash-de-teste'],
  );
  const sub = await db.run(
    `INSERT INTO subscriptions
      (user_id, plan, course_code, price_cents, status, payment_method, pix_key)
     VALUES (?, ?, ?, ?, 'pending', 'pix', 'Borgex.sualoja@gmail.com')`,
    [user.lastInsertRowid, plan, plan === 'single' ? courseCode : null, priceCents],
  );
  return db.get('SELECT * FROM subscriptions WHERE id = ?', [sub.lastInsertRowid]);
}

test.before(async () => {
  await db.initDb();
});

test.after(async () => {
  await db.closeDb();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('cria checkout Asaas com Pix/cartão, externalReference do produto e sem coletar CPF', async () => {
  const service = makeService();
  const subscription = await createUserAndSubscription('checkout@example.com');
  const checkout = await service.createCheckout({
    subscription,
    planLabel: 'Um curso',
    courseName: 'Inglês',
  });

  assert.equal(checkout.checkoutUrl, 'https://asaas.com/checkoutSession/show?id=checkout-test-1');
  assert.deepEqual(checkoutPayload.billingTypes, ['PIX', 'CREDIT_CARD']);
  assert.deepEqual(checkoutPayload.chargeTypes, ['DETACHED']);
  assert.equal(checkoutPayload.items[0].value, 19.9);
  assert.match(checkoutPayload.externalReference, new RegExp(`^lingoup:sub:${subscription.id}:attempt:[^:]+:plan:single$`));
  assert.equal(checkoutPayload.customerData, undefined);
  assert.equal(checkoutPayload.customer, undefined);
  assert.equal(checkoutHeaders.access_token, 'chave-de-teste');
  assert.equal(checkoutPayload.callback.successUrl, 'https://lingoupidiomas.com.br/?pagamento=asaas-sucesso#prices');

  const attempt = await db.get('SELECT * FROM payment_attempts WHERE id = ?', [checkout.attemptId]);
  assert.equal(attempt.status, 'checkout_created');
  assert.equal(attempt.checkout_id, 'checkout-test-1');
});

test('webhook válido ativa uma vez e repetição não duplica o prazo', async () => {
  const service = makeService();
  const subscription = await createUserAndSubscription('webhook@example.com');
  const checkout = await service.createCheckout({ subscription, planLabel: 'Um curso', courseName: 'Inglês' });
  const payment = {
    id: 'pay_test_1',
    externalReference: checkout.externalReference,
    value: 19.9,
    billingType: 'PIX',
    status: 'CONFIRMED',
    deleted: false,
  };
  paymentToReturn = payment;

  assert.equal(service.verifyWebhookToken('token-errado-com-mais-de-32-caracteres'), false);
  assert.equal(service.verifyWebhookToken(WEBHOOK_TOKEN), true);

  const first = await service.processWebhook({ id: 'evt_test_1', event: 'PAYMENT_CONFIRMED', payment });
  assert.equal(first.action, 'granted');
  assert.equal(paymentFetchCount, 1);
  assert.equal(notifications, 1);

  let updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  assert.equal(updated.status, 'active');
  assert.equal(updated.access_source, 'asaas');
  assert.equal(updated.access_expires_at, '2027-01-13T12:00:00.000Z');
  const firstExpiry = updated.access_expires_at;

  const duplicate = await service.processWebhook({ id: 'evt_test_1', event: 'PAYMENT_CONFIRMED', payment });
  assert.equal(duplicate.duplicate, true);

  paymentToReturn = { ...payment, status: 'RECEIVED' };
  const received = await service.processWebhook({
    id: 'evt_test_2',
    event: 'PAYMENT_RECEIVED',
    payment: paymentToReturn,
  });
  assert.equal(received.action, 'already_granted');

  updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  assert.equal(updated.access_expires_at, firstExpiry);
  assert.equal(notifications, 1);
});

test('CHECKOUT_PAID sozinho não ativa; pagamento conferido ativa e pagamento distinto soma mais 30 dias', async () => {
  const service = makeService();
  const subscription = await createUserAndSubscription('checkout-paid@example.com');
  const firstCheckout = await service.createCheckout({ subscription, planLabel: 'Um curso', courseName: 'Inglês' });

  const paid = await service.processWebhook({
    id: 'evt_checkout_paid',
    event: 'CHECKOUT_PAID',
    checkout: {
      id: firstCheckout.checkoutId,
      status: 'PAID',
      externalReference: firstCheckout.externalReference,
      items: [{ name: 'LINGOUP IDIOMAS — Um curso', quantity: 1, value: 19.9 }],
    },
  });
  assert.equal(paid.action, 'awaiting_payment_confirmation');
  const stillPending = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  assert.equal(stillPending.status, 'pending');

  const firstPayment = {
    id: 'pay_test_first',
    externalReference: firstCheckout.externalReference,
    value: 19.9,
    billingType: 'PIX',
    status: 'CONFIRMED',
    deleted: false,
  };
  paymentToReturn = firstPayment;
  const confirmed = await service.processWebhook({
    id: 'evt_first_payment',
    event: 'PAYMENT_CONFIRMED',
    payment: firstPayment,
  });
  assert.equal(confirmed.action, 'granted');

  const active = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  const secondCheckout = await service.createCheckout({ subscription: active, planLabel: 'Um curso', courseName: 'Inglês' });
  const secondPayment = {
    id: 'pay_test_second',
    externalReference: secondCheckout.externalReference,
    value: 19.9,
    billingType: 'CREDIT_CARD',
    status: 'CONFIRMED',
    deleted: false,
  };
  paymentToReturn = secondPayment;
  const second = await service.processWebhook({
    id: 'evt_second_payment',
    event: 'PAYMENT_CONFIRMED',
    payment: secondPayment,
  });
  assert.equal(second.action, 'granted');

  const updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  assert.equal(updated.access_expires_at, '2027-02-12T12:00:00.000Z');
  assert.equal(updated.payment_method, 'credit');
});

test('pagamento de outro produto ou com valor errado não ativa', async () => {
  const service = makeService();
  const subscription = await createUserAndSubscription('valor@example.com', 'all', null, 2990);
  const checkout = await service.createCheckout({ subscription, planLabel: 'Todos os cursos' });

  const otherProduct = await service.processWebhook({
    id: 'evt_other_product',
    event: 'PAYMENT_CONFIRMED',
    payment: {
      id: 'pay_other',
      externalReference: 'taafim:order:123:item:premium',
      value: 29.9,
      billingType: 'PIX',
      status: 'CONFIRMED',
    },
  });
  assert.equal(otherProduct.action, 'ignored');
  assert.equal(otherProduct.reason, 'other_product');

  const wrongAmountPayment = {
    id: 'pay_wrong_amount',
    externalReference: checkout.externalReference,
    value: 19.9,
    billingType: 'PIX',
    status: 'CONFIRMED',
    deleted: false,
  };
  paymentToReturn = wrongAmountPayment;
  const wrongAmount = await service.processWebhook({
    id: 'evt_wrong_amount',
    event: 'PAYMENT_CONFIRMED',
    payment: wrongAmountPayment,
  });
  assert.equal(wrongAmount.action, 'ignored');
  assert.equal(wrongAmount.reason, 'amount_mismatch');

  const updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  assert.equal(updated.status, 'pending');
  assert.equal(updated.access_expires_at, null);
});

test('checkout expirado marca a tentativa e mantém Pix manual pendente', async () => {
  const service = makeService();
  const subscription = await createUserAndSubscription('expirado@example.com');
  const checkout = await service.createCheckout({ subscription, planLabel: 'Um curso', courseName: 'Inglês' });

  const result = await service.processWebhook({
    id: 'evt_checkout_expired',
    event: 'CHECKOUT_EXPIRED',
    checkout: {
      id: checkout.checkoutId,
      status: 'EXPIRED',
      items: [{ name: 'LINGOUP', quantity: 1, value: 19.9 }],
    },
  });
  assert.equal(result.action, 'updated');

  const attempt = await db.get('SELECT * FROM payment_attempts WHERE id = ?', [checkout.attemptId]);
  const updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  assert.equal(attempt.status, 'expired');
  assert.equal(updated.status, 'pending');
});

test('reembolso cancela o acesso concedido e preserva o histórico', async () => {
  const service = makeService();
  const subscription = await createUserAndSubscription('reembolso@example.com');
  const checkout = await service.createCheckout({ subscription, planLabel: 'Um curso', courseName: 'Inglês' });
  const payment = {
    id: 'pay_refund_1',
    externalReference: checkout.externalReference,
    value: 19.9,
    billingType: 'CREDIT_CARD',
    status: 'CONFIRMED',
    deleted: false,
  };
  paymentToReturn = payment;
  await service.processWebhook({ id: 'evt_refund_paid', event: 'PAYMENT_CONFIRMED', payment });

  paymentToReturn = { ...payment, status: 'REFUNDED' };
  const refunded = await service.processWebhook({
    id: 'evt_refunded',
    event: 'PAYMENT_REFUNDED',
    payment: paymentToReturn,
  });
  assert.equal(refunded.action, 'reversed_access_cancelled');

  const updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  const attempt = await db.get('SELECT * FROM payment_attempts WHERE id = ?', [checkout.attemptId]);
  const events = await db.all('SELECT * FROM asaas_webhook_events WHERE payment_id = ?', ['pay_refund_1']);
  assert.equal(updated.status, 'cancelled');
  assert.equal(attempt.status, 'refunded');
  assert.ok(attempt.access_expires_at);
  assert.ok(attempt.refunded_at);
  assert.equal(events.length, 2);
});

test('chargeback vencido restaura o prazo original sem somar dias', async () => {
  const service = makeService();
  const subscription = await createUserAndSubscription('chargeback@example.com');
  const checkout = await service.createCheckout({ subscription, planLabel: 'Um curso', courseName: 'Inglês' });
  const payment = {
    id: 'pay_chargeback_1',
    externalReference: checkout.externalReference,
    value: 19.9,
    billingType: 'CREDIT_CARD',
    status: 'CONFIRMED',
    deleted: false,
  };
  paymentToReturn = payment;
  await service.processWebhook({ id: 'evt_cb_paid', event: 'PAYMENT_CONFIRMED', payment });
  const granted = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);

  paymentToReturn = { ...payment, status: 'CHARGEBACK_REQUESTED' };
  await service.processWebhook({
    id: 'evt_cb_requested',
    event: 'PAYMENT_CHARGEBACK_REQUESTED',
    payment: { ...payment, status: 'CHARGEBACK_REQUESTED' },
  });
  paymentToReturn = { ...payment, status: 'REFUNDED' };
  await service.processWebhook({ id: 'evt_cb_refunded', event: 'PAYMENT_REFUNDED', payment: paymentToReturn });
  let updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  assert.equal(updated.status, 'cancelled');

  paymentToReturn = { ...payment, status: 'AWAITING_CHARGEBACK_REVERSAL' };
  await service.processWebhook({
    id: 'evt_cb_reversal',
    event: 'PAYMENT_AWAITING_CHARGEBACK_REVERSAL',
    payment: { ...payment, status: 'AWAITING_CHARGEBACK_REVERSAL' },
  });
  paymentToReturn = payment;
  const restored = await service.processWebhook({ id: 'evt_cb_restored', event: 'PAYMENT_CONFIRMED', payment });
  assert.equal(restored.action, 'already_granted');

  updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  assert.equal(updated.status, 'active');
  assert.equal(updated.access_expires_at, granted.access_expires_at);
});

test('sem chave o Asaas fica desligado; sem token vale a conferência na API', async () => {
  const subscription = await createUserAndSubscription('fallback@example.com');
  const withoutKey = makeService({ apiKey: '' });
  const withoutToken = makeService({ webhookToken: '' });
  const tokenEqualsKey = makeService({ webhookToken: 'chave-de-teste' });

  assert.equal(withoutKey.isConfigured(), false);
  assert.equal(withoutToken.isConfigured(), true);
  assert.equal(withoutToken.verifyWebhookToken('qualquer'), true);
  assert.equal(tokenEqualsKey.isConfigured(), true);
  assert.equal(tokenEqualsKey.verifyWebhookToken('qualquer'), true);
  await assert.rejects(
    () => withoutKey.createCheckout({ subscription, planLabel: 'Um curso', courseName: 'Inglês' }),
    (error) => error.code === 'ASAAS_NOT_CONFIGURED' && error.status === 503,
  );

  const updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  assert.equal(updated.status, 'pending');
  assert.equal(updated.payment_method, 'pix');
});

test('reembolso forjado (API não confirma) não cancela o acesso', async () => {
  const service = makeService({ webhookToken: '' });
  const subscription = await createUserAndSubscription('forjado@example.com');
  const checkout = await service.createCheckout({ subscription, planLabel: 'Um curso', courseName: 'Inglês' });
  const payment = {
    id: 'pay_forged_1',
    externalReference: checkout.externalReference,
    value: 19.9,
    billingType: 'PIX',
    status: 'CONFIRMED',
    deleted: false,
  };
  paymentToReturn = payment;
  await service.processWebhook({ id: 'evt_forged_paid', event: 'PAYMENT_CONFIRMED', payment });

  // Payload diz REFUNDED, mas a API continua dizendo CONFIRMED.
  const forged = await service.processWebhook({
    id: 'evt_forged_refund',
    event: 'PAYMENT_REFUNDED',
    payment: { ...payment, status: 'REFUNDED' },
  });
  assert.equal(forged.action, 'ignored');
  assert.equal(forged.reason, 'payment_not_refunded');

  const updated = await db.get('SELECT * FROM subscriptions WHERE id = ?', [subscription.id]);
  assert.equal(updated.status, 'active');
});

test('formulário do site gera cobrança Asaas (débito vai para a página segura) sem guardar CPF', async () => {
  const service = makeService({ webhookToken: '' });
  const subscription = await createUserAndSubscription('formulario@example.com');
  const result = await service.createInvoicePayment({
    subscription,
    planLabel: 'Um curso',
    courseName: 'Inglês',
    customerData: {
      name: 'Maria Silva',
      email: 'maria@example.com',
      cpfCnpj: '529.982.247-25',
      phone: '(11) 99999-9999',
    },
    method: 'debit',
  });
  assert.equal(result.checkoutUrl, 'https://www.asaas.com/i/pay_invoice_1');
  assert.equal(customerPayload.cpfCnpj, '52998224725');
  assert.equal(invoicePaymentPayload.billingType, 'CREDIT_CARD');
  assert.equal(invoicePaymentPayload.value, 19.9);
  assert.match(invoicePaymentPayload.externalReference, /^lingoup:sub:\d+:attempt:[^:]+:plan:single$/);

  const attempt = await db.get('SELECT * FROM payment_attempts WHERE id = ?', [result.attemptId]);
  assert.equal(attempt.payment_id, 'pay_invoice_1');
  assert.equal(JSON.stringify(attempt).includes('52998224725'), false);

  await assert.rejects(
    () => service.createInvoicePayment({
      subscription,
      customerData: { name: 'Maria Silva', email: 'maria@example.com', cpfCnpj: '111.111.111-11', phone: '11999999999' },
      method: 'pix',
    }),
    (error) => error.code === 'INVALID_CUSTOMER',
  );
});
