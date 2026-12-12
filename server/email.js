// LINGOUP IDIOMAS — envio de e-mail pelo Resend (https://resend.com).
//
// A chave NUNCA fica no código: ela vem da variável de ambiente
// RESEND_API_KEY (configurada no Render). O remetente vem de EMAIL_FROM
// (padrão: escola@lingoupidiomas.com.br — o domínio precisa estar
// verificado no Resend, via registros DNS, para o envio sair de verdade).
//
// Sem a chave, sendEmail NÃO quebra nada: só registra no log do servidor
// que o e-mail não foi enviado e devolve { sent: false }. Assim, a
// liberação de acesso e a recuperação de senha funcionam normalmente
// enquanto a chave não é colocada; quando ela entrar no Render, os
// e-mails passam a sair sem nenhuma alteração de código.

const SITE_URL = (process.env.SITE_URL || 'https://lingoupidiomas.com.br').replace(/\/$/, '');
const EMAIL_FROM = process.env.EMAIL_FROM || 'LINGOUP IDIOMAS <escola@lingoupidiomas.com.br>';

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Envia um e-mail pela API do Resend. Nunca lança erro para quem chamou:
// qualquer falha vira { sent: false, reason } + log no servidor.
async function sendEmail({ to, subject, text, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(`[email] RESEND_API_KEY não configurada — e-mail NÃO enviado para ${to} (assunto: ${subject}).`);
    return { sent: false, reason: 'missing_api_key' };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, text, html }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      console.error(`[email] Resend respondeu ${res.status} ao enviar para ${to}: ${detail.slice(0, 300)}`);
      return { sent: false, reason: 'resend_error', status: res.status };
    }
    console.log(`[email] E-mail enviado para ${to} (assunto: ${subject}).`);
    return { sent: true };
  } catch (e) {
    console.error(`[email] Falha ao enviar e-mail para ${to}:`, e.message);
    return { sent: false, reason: 'network_error' };
  }
}

// E-mail ao aluno quando o dono libera o acesso no Painel do dono.
async function sendAccessReleasedEmail({ to, studentName, planLabel, courseName }) {
  const firstName = String(studentName || '').trim().split(/\s+/)[0] || 'aluno(a)';
  const what = courseName ? `de ${courseName}` : `(${planLabel})`;
  const subject = '🎉 Suas lições estão liberadas! — LINGOUP IDIOMAS';
  const text = [
    `Olá, ${firstName}!`,
    '',
    `Boa notícia: suas lições ${what} estão liberadas para estudo na LINGOUP IDIOMAS. 🎉`,
    'Seu acesso vale por 30 dias, contados de agora.',
    '',
    `Entre e comece a estudar: ${SITE_URL}`,
    '',
    'Bons estudos!',
    'Equipe LINGOUP IDIOMAS (escola 100% online)',
  ].join('\n');
  const html = `
    <div style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6;">
      <h2 style="color: #15803d;">🎉 Suas lições estão liberadas!</h2>
      <p>Olá, ${escapeHtml(firstName)}!</p>
      <p>Boa notícia: suas lições ${escapeHtml(what)} estão liberadas para estudo na <strong>LINGOUP IDIOMAS</strong>.</p>
      <p>Seu acesso vale por <strong>30 dias</strong>, contados de agora.</p>
      <p><a href="${SITE_URL}" style="display:inline-block;background:#16a34a;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold;">▶ Entrar e estudar</a></p>
      <p>Ou acesse: <a href="${SITE_URL}">${SITE_URL}</a></p>
      <p>Bons estudos!<br>Equipe LINGOUP IDIOMAS (escola 100% online)</p>
    </div>`;
  return sendEmail({ to, subject, text, html });
}

// E-mail de recuperação de senha, com link de validade curta (1 hora).
async function sendPasswordResetEmail({ to, studentName, resetUrl }) {
  const firstName = String(studentName || '').trim().split(/\s+/)[0] || 'aluno(a)';
  const subject = 'Recuperação de senha — LINGOUP IDIOMAS';
  const text = [
    `Olá, ${firstName}!`,
    '',
    'Recebemos um pedido para redefinir a sua senha na LINGOUP IDIOMAS.',
    'Para criar uma nova senha, abra o link abaixo (ele vale por 1 hora e só pode ser usado uma vez):',
    '',
    resetUrl,
    '',
    'Se você não pediu isso, ignore este e-mail: sua senha continua a mesma.',
    '',
    'Equipe LINGOUP IDIOMAS (escola 100% online)',
  ].join('\n');
  const html = `
    <div style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6;">
      <h2>Recuperação de senha</h2>
      <p>Olá, ${escapeHtml(firstName)}!</p>
      <p>Recebemos um pedido para redefinir a sua senha na <strong>LINGOUP IDIOMAS</strong>.</p>
      <p>Para criar uma nova senha, toque no botão abaixo. O link vale por <strong>1 hora</strong> e só pode ser usado uma vez.</p>
      <p><a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#16a34a;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold;">Redefinir minha senha</a></p>
      <p>Ou copie e cole este endereço no navegador:<br><a href="${escapeHtml(resetUrl)}">${escapeHtml(resetUrl)}</a></p>
      <p>Se você não pediu isso, ignore este e-mail: sua senha continua a mesma.</p>
      <p>Equipe LINGOUP IDIOMAS (escola 100% online)</p>
    </div>`;
  return sendEmail({ to, subject, text, html });
}

module.exports = { SITE_URL, EMAIL_FROM, sendEmail, sendAccessReleasedEmail, sendPasswordResetEmail };
