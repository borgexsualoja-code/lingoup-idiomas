// LINGOUP IDIOMAS — frontend que consome a API do servidor.
const api = async (path, opts = {}) => {
  // Leitura (GET) com prazo: se o servidor estiver acordando no Render,
  // a tela não fica esperando para sempre — mostra o conteúdo estático
  // e o erro amigável. Escrita (pagamento, cadastro) sem prazo curto.
  const isGet = !opts.method || String(opts.method).toUpperCase() === 'GET';
  let signal = opts.signal;
  let timer = null;
  if (isGet && !signal && typeof AbortController !== 'undefined') {
    const ctrl = new AbortController();
    signal = ctrl.signal;
    timer = setTimeout(() => ctrl.abort(), 20000);
  }
  try {
    const res = await fetch(path, { headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...opts, signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Erro ao falar com o servidor.');
    return data;
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('O servidor está acordando. Aguarde alguns segundos e toque de novo.');
    throw e;
  } finally {
    if (timer) clearTimeout(timer);
  }
};
// Sessão guardada com proteção: se o armazenamento do navegador estiver
// corrompido/bloqueado (cache antigo), o site abre deslogado em vez de
// travar o JavaScript inteiro na entrada.
let token = '';
let user = null;
try {
  token = localStorage.getItem('lingoup_token') || '';
  user = JSON.parse(localStorage.getItem('lingoup_user') || 'null');
} catch (e) { token = ''; user = null; }
const $ = id => document.getElementById(id);
// Dono da escola (Painel do dono): a conta com este e-mail vê o painel
// com as assinaturas para liberar. O servidor confere de novo (403 para
// qualquer outro e-mail) — isto aqui só esconde/mostra a tela.
const OWNER_EMAIL = 'borgex.sualoja@gmail.com';
function isOwner() {
  return !!(user && user.email && String(user.email).toLowerCase() === OWNER_EMAIL);
}

// ---------- Notificação "suas lições estão liberadas" ----------
// Quando o dono libera o acesso, o aluno vê esta mensagem ao entrar no
// site (ou em até 1 minuto, se já estiver logado). Ela aparece UMA vez:
// ao mostrar, já marcamos como vista no servidor, então não repete nas
// próximas visitas. Pode fechar ou tocar em "Começar a estudar".
let accessNotificationBusy = false;
async function checkAccessNotifications() {
  if (!token || !user || accessNotificationBusy) return;
  const box = $('access-notification');
  if (!box || !box.classList.contains('hidden')) return;
  accessNotificationBusy = true;
  try {
    const data = await api('/api/notifications');
    const n = (data.notifications || [])[0];
    if (!n) return;
    box.innerHTML = '';
    const title = document.createElement('h3');
    title.textContent = n.title || '🎉 Suas lições estão liberadas!';
    const text = document.createElement('p');
    text.textContent = (n.message || 'Suas lições estão liberadas para estudo. Bons estudos!');
    const actions = document.createElement('div');
    actions.className = 'access-notification-actions';
    const startBtn = document.createElement('button');
    startBtn.className = 'btn primary';
    startBtn.textContent = '▶ Começar a estudar';
    startBtn.onclick = () => {
      box.classList.add('hidden');
      if (n.courseCode) openCourseInNewTab(n.courseCode);
      else { const c = $('cursos'); if (c) c.scrollIntoView({ behavior: 'smooth' }); }
    };
    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn ghost';
    closeBtn.textContent = 'Fechar ✕';
    closeBtn.onclick = () => box.classList.add('hidden');
    actions.appendChild(startBtn);
    actions.appendChild(closeBtn);
    box.appendChild(title);
    box.appendChild(text);
    box.appendChild(actions);
    box.classList.remove('hidden');
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    api('/api/notifications/' + n.id + '/seen', { method: 'POST' }).catch(() => {});
  } catch (e) { /* sem notificação, sem erro na tela */ } finally {
    accessNotificationBusy = false;
  }
}
// ---------- Esqueci minha senha ----------
let passwordResetToken = '';
function showForgotPassword() {
  const panel = $('forgot-panel');
  if (!panel) return;
  panel.classList.toggle('hidden');
  const emailInput = $('forgot-form') ? $('forgot-form').querySelector('input[name="email"]') : null;
  const loginEmail = $('login-form') ? $('login-form').querySelector('input[name="email"]') : null;
  if (emailInput && loginEmail && loginEmail.value) emailInput.value = loginEmail.value;
  if (emailInput && !panel.classList.contains('hidden')) emailInput.focus();
}
function showResetPassword(resetToken) {
  passwordResetToken = resetToken || '';
  closeNavMenu();
  closeAccountMenu();
  $('auth').classList.remove('hidden');
  $('account').classList.add('hidden');
  $('register-panel').classList.add('hidden');
  $('login-panel').classList.remove('hidden');
  if ($('forgot-panel')) $('forgot-panel').classList.add('hidden');
  if ($('reset-panel')) $('reset-panel').classList.remove('hidden');
  $('auth').scrollIntoView();
}
// ---------- Fluxo cadastro → login → conta ----------
// Cadastro e login são telas separadas, uma de cada vez:
// (1) criar a conta esconde o cadastro e mostra SÓ o login, com
//     "Conta criada com sucesso!" e o e-mail já preenchido;
// (2) entrar esconde a tela de login por completo e mostra a conta
//     (boas-vindas, cursos, certificados); o cadastro não reaparece
//     enquanto o aluno estiver logado. Sair volta para o login.
function showRegister() {
  closeNavMenu();
  closeAccountMenu();
  if (user) { showAccount(); return; }
  hideLogoutNotice();
  $('auth').classList.remove('hidden');
  $('account').classList.add('hidden');
  $('register-panel').classList.remove('hidden');
  $('login-panel').classList.add('hidden');
  $('auth').scrollIntoView();
}
function showLogin(message) {
  closeNavMenu();
  closeAccountMenu();
  if (user) { showAccount(); return; }
  hideLogoutNotice();
  $('auth').classList.remove('hidden');
  $('account').classList.add('hidden');
  $('register-panel').classList.add('hidden');
  $('login-panel').classList.remove('hidden');
  $('login-success').textContent = message || '';
  $('login-msg').textContent = '';
  $('auth').scrollIntoView();
  // O cursor já cai no campo de e-mail: é só digitar e entrar.
  const emailInput = $('login-form') ? $('login-form').querySelector('input[name="email"]') : null;
  if (emailInput) emailInput.focus();
}
function showAccount() {
  if (!user) { showLogin(); return; }
  closeNavMenu();
  closeAccountMenu();
  hideLogoutNotice();
  checkAccessNotifications();
  // Dentro do curso (modo focado), a conta não reaparece por cima do
  // curso: o aluno continua estudando; a conta fica na aba anterior.
  if (document.body.classList.contains('course-mode')) {
    $('auth').classList.add('hidden');
    $('account').classList.add('hidden');
    refreshUserArea();
    return;
  }
  $('auth').classList.add('hidden');
  $('account').classList.remove('hidden');
  $('account-title').textContent = 'Bem-vindo(a), ' + user.name + '!';
  refreshUserArea();
  loadCertificates();
  loadLevelTracker();
  loadOwnerPanel();
  loadMyAccess();
  $('account').scrollIntoView();
}
function refreshUserArea() {
  // Na barra do topo, o nome do aluno NÃO aparece: logado, só "Sair".
  // O nome continua nas boas-vindas dentro da seção da conta (showAccount).
  // Deslogado, NADA aparece no topo: o botão amarelo "Entrar / Criar
  // conta" foi removido daqui — o login continua pela "Minha Conta".
  $('user-area').innerHTML = user
    ? '<button onclick="logout()">Sair</button>'
    : '';
  // O item "Painel do dono" só aparece no menu para o dono.
  const navOwner = $('nav-owner');
  if (navOwner) navOwner.classList.toggle('hidden', !isOwner());
  // O botão "⋮" do menu da conta só aparece para quem está logado.
  const menuBtn = $('account-menu-btn');
  if (menuBtn) menuBtn.classList.toggle('hidden', !user);
  if (!user) closeAccountMenu();
  // O formulário de depoimento só aparece para quem está logado.
  if (typeof setupTestimonialForm === 'function' && setupTestimonialForm.sync) setupTestimonialForm.sync();
}
// Aviso de "você saiu da conta": aparece no topo da página e some
// sozinho depois de alguns segundos — ou na próxima navegação.
let logoutNoticeTimer = null;
function showLogoutNotice(text) {
  const el = $('logout-notice');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('hidden');
  if (logoutNoticeTimer) clearTimeout(logoutNoticeTimer);
  logoutNoticeTimer = setTimeout(hideLogoutNotice, 6000);
}
function hideLogoutNotice() {
  if (logoutNoticeTimer) { clearTimeout(logoutNoticeTimer); logoutNoticeTimer = null; }
  const el = $('logout-notice');
  if (el) el.classList.add('hidden');
}
function logout() {
  closeNavMenu();
  closeAccountMenu();
  token = ''; user = null;
  localStorage.removeItem('lingoup_token'); localStorage.removeItem('lingoup_user');
  refreshUserArea();
  loadCertificates();
  loadMyAccess();
  // Sair leva de volta ao início do site (topo da página), e não deixa
  // o aluno parado na tela de login. A barra do topo fica sem botão —
  // o login continua pela "Minha Conta" do menu.
  $('account').classList.add('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  showLogoutNotice('Você saiu da sua conta. Até logo! 👋'); const cb = document.getElementById('continue-btn'); if (cb) cb.remove(); loadCourses();
}

// O curso abre em OUTRA ABA do navegador: a aba atual continua na lista
// de cursos da conta, e a nova aba abre direto o curso escolhido
// (link ?course=<código>, que carrega o curso ao abrir).
function openCourseInNewTab(code) {
  window.open(location.pathname + '?course=' + code, '_blank', 'noopener');
}
const COURSE_IMAGES = { en: 'assets/ingles.webp', es: 'assets/espanhol.jpg', pt: 'assets/portugues.jpg', fr: 'assets/frances.jpg', uk: 'assets/ucraniano.jpg', de: 'assets/alemao.jpg', ar: 'assets/arabe.jpg', ja: 'assets/japones.jpg', enk: 'assets/ingles-kids.jpg', esk: 'assets/espanhol-kids.jpg' };
// Cursos Kids (contrato do servidor: kids: true e ageRange no curso):
// Inglês Kids (enk, Lili) e Espanhol Kids (esk, Max), para 3 a 10 anos.
// O código entra como reserva, caso o campo kids ainda não venha na API.
function isKidsCourse(c) {
  return !!c && (c.kids === true || c.code === 'enk' || c.code === 'esk');
}
async function loadCourses() {
  const courses = await api('/api/courses');
  // Posicionamento (2026-12-19): inglês e espanhol são o ponto forte da
  // escola e vêm primeiro na grade (adultos e Kids); os demais cursos
  // mantêm a ordem original do servidor.
  const FLAGSHIP_ORDER = { en: 0, es: 1, enk: 2, esk: 3 };
  courses.sort((a, b) => (FLAGSHIP_ORDER[a.code] ?? 99) - (FLAGSHIP_ORDER[b.code] ?? 99));
  // Nível do aluno em cada curso (só quando logado): aparece no cartão.
  let summaries = {};
  if (token) {
    try { summaries = Object.fromEntries((await api('/api/progress/summary')).map(s => [s.courseCode, s])); } catch { summaries = {}; }
  }
  $('course-list').innerHTML = courses.map(c => {
    const kids = isKidsCourse(c);
    const flagship = c.code === 'en' || c.code === 'es' || c.code === 'enk' || c.code === 'esk';
    const ageRange = c.ageRange || '3 a 10 anos';
    return `
    <div class="course${kids ? ' kids' : ''}${flagship ? ' flagship-course' : ''}" onclick="handleCourseTap('${c.code}', '${c.name.replace(/'/g, "\\'")}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();handleCourseTap('${c.code}', '${c.name.replace(/'/g, "\\'")}')}" role="link" tabindex="0" aria-label="Abrir o curso de ${c.name} — 1ª lição grátis" title="Toque para abrir este curso — 1ª lição grátis">
      ${COURSE_IMAGES[c.code] ? `<img src="${COURSE_IMAGES[c.code]}" alt="Foto de ${c.city}" loading="lazy" onerror="this.outerHTML='<div class=\'course-img-ph\'>${c.flag}</div>'">` : `<div class="course-img-ph" role="img" aria-label="${esc(c.name)} com ${esc(c.character)}">${c.flag}<span class="course-img-ph-name">${esc(c.character)}</span></div>`}
      <div class="course-body">
        ${flagship ? `<span class="flagship-badge">${kids ? '⭐ Destaque da escola' : '⭐ Mais procurado'}</span>` : ''}
        ${kids ? `<span class="kids-badge">🧒 Kids • ${esc(ageRange)}</span>` : ''}
        <h3>${c.flag ? c.flag + ' ' : ''}${c.name} <span class="native">${c.priceNote || ''}</span></h3>
        <p class="teacher-inline"><img src="teachers/${c.character.toLowerCase()}.jpg" alt="${esc(c.character)}, professor${c.characterGender === 'male' ? '' : 'a'} de ${esc(c.name)}" loading="lazy" onerror="this.style.display='none'"><span>${c.city} • Com ${esc(c.character)}, professor${c.characterGender === 'male' ? '' : 'a'} (voz ${c.characterGender === 'male' ? 'masculina' : 'feminina'})</span></p>
        ${kids ? `<p>🧒 Para crianças de ${esc(ageRange)} — aulas divertidas, com brincadeiras e frases do dia a dia.</p>` : ''}
        <p class="course-meta"><span><b>${c.modules}</b> módulos</span><span><b>${c.lessonCount}</b> lições</span><span>50 min cada</span></p>
        <div class="levels"><span>Iniciante</span><span>Intermediário</span><span>Avançado</span></div>
        ${summaries[c.code] && summaries[c.code].done > 0 ? `<div class="level-mini"><div class="level-bar"><div class="level-fill" style="width:${summaries[c.code].percent}%"></div></div><p class="muted">Seu nível: <strong>${summaries[c.code].currentLevel.name} (${summaries[c.code].currentLevel.range})</strong> • ${summaries[c.code].done}/${summaries[c.code].total} lições • ${summaries[c.code].percent}%</p></div>` : ''}
        <p>📖 Leitura e 🎵 música do país incluídas</p>
        <p><strong>Certificado ao concluir o Avançado</strong></p><p><strong>🎉 1ª lição grátis</strong> • depois, R$ 19,90/mês</p>
      </div>
    </div>`;
  }).join('');
}

// ---------- Voz do personagem (fala) ----------
// Voz de IA gratuita do próprio navegador (speechSynthesis): nenhuma API
// paga e nenhuma credencial. A voz é escolhida no idioma do curso e com o
// gênero do personagem — feminina para Emma, Ana, Olena e Layla; masculina
// para Diego, Hugo, Felix e Kenji — para o aluno treinar o ouvido no idioma.
let currentCourse = null;
let currentLesson = null; // lição exibida no momento (escolhida no seletor de lições)
let courseAccess = false; // acesso pago ao curso aberto (assinatura ativa)
let pendingPlan = null; // plano que o aluno escolheu na lição bloqueada ('single'|'all') — mostra o QR Code Pix na hora, sem alerta
let subscribingPlan = false; // trava contra toque duplo no botão de assinar
let rerenderCurrentLesson = null; // reexibe a lição atual (após login/assinatura)
let autoSpeak = localStorage.getItem('lingoup_autospeak') === '1';
const FEMALE_VOICE_HINTS = ['female', 'feminina', 'samantha', 'zira', 'aria', 'jenny', 'susan', 'karen', 'moira', 'tessa', 'veena', 'fiona', 'serena', 'natasha', 'katya', 'maria', 'ana', 'lucia', 'paulina', 'monica', 'amélie', 'hortense', 'katja', 'conchita', 'kyoko', 'haruka', 'ayumi', 'mei-jia', 'google us english', 'google uk english female', 'microsoft zira', 'microsoft aria', 'microsoft elsa', 'microsoft heloise', 'microsoft ingrid', 'microsoft irina', 'microsoft katja', 'microsoft maria', 'microsoft monica', 'microsoft pauline', 'microsoft susan', 'google português do brasil', 'google 日本語'];
const MALE_VOICE_HINTS = ['male', 'masculino', 'daniel', 'david', 'alex', 'fred', 'jorge', 'diego', 'thomas', 'mark', 'paul', 'guy', 'pablo', 'raul', 'google uk english male', 'microsoft david', 'microsoft guy', 'microsoft pablo', 'microsoft raul', 'microsoft jorge', 'microsoft mark', 'microsoft paul', 'microsoft stefan', 'microsoft haruka male'];
function pickVoice(lang, gender) {
  if (!('speechSynthesis' in window)) return null;
  const voices = speechSynthesis.getVoices();
  if (!voices.length) return null;
  const prefix = String(lang || '').slice(0, 2).toLowerCase();
  let candidates = voices.filter(v => (v.lang || '').toLowerCase().startsWith(prefix));
  if (!candidates.length) candidates = voices.filter(v => (v.lang || '').toLowerCase().includes(prefix));
  if (!candidates.length) return null;
  const hints = gender === 'male' ? MALE_VOICE_HINTS : FEMALE_VOICE_HINTS;
  const scored = candidates.map(v => ({ v, score: hints.some(h => v.name.toLowerCase().includes(h)) ? 2 : 0 }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0].v;
}
function voiceStatus(lang, gender) {
  const v = pickVoice(lang, gender);
  const label = gender === 'male' ? 'masculina' : 'feminina';
  return v ? `Voz do personagem: ${label} em ${lang} (${v.name}).` : `Voz do personagem: ${label} em ${lang} (o navegador vai escolher a voz disponível nesse idioma).`;
}
function setSpeaking(on) {
  const el = document.getElementById('chat-speaking');
  if (el) el.classList.toggle('hidden', !on);
  const avatar = document.getElementById('chat-avatar');
  if (avatar) avatar.classList.toggle('speaking', !!on);
  // Ondas de som no painel de videochamada enquanto o professor fala.
  const screen = document.getElementById('vc-screen');
  if (screen) screen.classList.toggle('talking', !!on);
}
function speak(text, lang, gender) {
  if (!('speechSynthesis' in window)) { alert('Seu navegador não tem leitura em voz alta. Tente no Chrome ou no Safari.'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang || 'pt-BR';
  const voice = pickVoice(lang, gender);
  if (voice) u.voice = voice;
  u.pitch = gender === 'male' ? 0.85 : 1.1;
  u.rate = 0.9;
  // Indicador "frente a frente": mostra que o professor está falando e
  // some quando ele termina de falar.
  u.onstart = () => setSpeaking(true);
  u.onend = () => setSpeaking(false);
  u.onerror = () => setSpeaking(false);
  speechSynthesis.speak(u);
}
function speakPhrase(i) {
  if (!currentCourse) return;
  const p = (currentLesson || currentCourse.lessons[0]).phrases[i];
  if (p) speak(p.text, currentCourse.lang, currentCourse.characterGender);
}
// Lê uma fala do mini-diálogo da lição em voz alta, com a voz do personagem.
function speakDialogue(i) {
  if (!currentCourse) return;
  const d = (currentLesson || currentCourse.lessons[0]).dialogue || [];
  if (d[i]) speak(d[i].text, currentCourse.lang, currentCourse.characterGender);
}
// Mesma tolerância do servidor para corrigir o que o aluno DIGITA:
// ignora maiúsculas, acentos, espaços extras e pontuação.
function normalizeClientAnswer(s) {
  return String(s || '').trim().toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ').trim();
}
// CTA de pagamento ao fim da 1ª lição grátis (todos os cursos, adultos
// e Kids): sem assinatura, o aluno sempre vê como pagar para continuar.
// O botão abre a Lição 2 travada, onde fica o checkout existente
// (Asaas Pix/crédito/débito) com este curso já pré-selecionado.
function lesson1PayCTAHTML() {
  if (!currentCourse || courseAccess) return '';
  return `<div class="lesson1-pay-cta">
    <p>🎉 <strong>Você terminou a 1ª lição grátis de ${esc(currentCourse.name)}!</strong><br>
    Experimente também o ⚡ Treino rápido grátis aqui na página. Para continuar da Lição 2 em diante, assine: <strong>R$ 19,90/mês</strong> só este curso ou <strong>R$ 29,90/mês</strong> todos os 10 cursos — Pix, cartão de crédito ou débito.</p>
    <p><button type="button" class="btn primary lesson1-pay-btn" onclick="openLesson2Checkout()">Assinar para continuar →</button></p>
    ${token ? '' : '<p class="muted">Você cria sua conta grátis na hora de assinar, para salvar seu progresso.</p>'}
  </div>`;
}
function openLesson2Checkout() {
  pendingPlan = 'single'; // plano de um curso, com este curso pré-selecionado
  if (typeof openLessonGlobal === 'function') openLessonGlobal(2);
  const area = document.getElementById('lesson-area');
  if (area) area.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
// Corrige o treino da lição na tela: mostra ✅ ou ❌ em cada pergunta e,
// quando erra, mostra a resposta certa (inclusive nas digitadas).
function checkLessonQuiz() {
  if (!currentLesson) return;
  let correct = 0;
  currentLesson.quiz.forEach((q, i) => {
    const fb = document.getElementById('quiz-f' + i);
    if (!fb) return;
    if (q.type === 'typing') {
      const input = document.getElementById('quiz-a' + i);
      const typed = input ? input.value : '';
      const ok = !!normalizeClientAnswer(typed) && normalizeClientAnswer(typed) === normalizeClientAnswer(q.answerText);
      if (ok) { correct++; fb.textContent = '✅ Correto! Muito bem!'; fb.className = 'quiz-feedback ok'; }
      else { fb.textContent = '❌ Ainda não. A resposta certa é: ' + q.answerText; fb.className = 'quiz-feedback wrong'; }
    } else {
      const sel = document.querySelector('input[name="quiz-q' + i + '"]:checked');
      const ok = sel && Number(sel.value) === q.answer;
      if (ok) { correct++; fb.textContent = '✅ Correto!'; fb.className = 'quiz-feedback ok'; }
      else { fb.textContent = '❌ A resposta certa é: ' + q.options[q.answer]; fb.className = 'quiz-feedback wrong'; }
    }
  });
  const msg = document.getElementById('lesson-msg');
  if (msg) {
    msg.textContent = 'Você acertou ' + correct + ' de ' + currentLesson.quiz.length + ' no treino desta lição.';
    // Desafio "acertou tudo" na Lição 1: comemoração especial com o
    // banner dourado. NÃO abre lições pagas — só celebra; as lições
    // 2–30 abrem quando o pagamento for confirmado (o dono libera no
    // painel ou a confirmação automática futura).
    if (currentLesson.number === 1 && correct === currentLesson.quiz.length) {
      const langName = currentCourse ? currentCourse.name : 'o idioma';
      document.querySelectorAll('.perfect-banner').forEach(b => b.remove());
      const banner = document.createElement('div');
      banner.className = 'perfect-banner';
      banner.innerHTML = '🎉 <strong>Você acertou tudo! Nota máxima na 1ª lição!</strong><br>'
        + 'Você já consegue se apresentar em ' + esc(langName) + '! Assim que o pagamento for confirmado, todas as 30 lições abrem automaticamente para você.';
      msg.after(banner);
      recordPerfectQuiz();
    }
    // Terminou o treino da 1ª lição grátis sem assinatura: mostra na
    // hora a opção de pagar para continuar (antes só havia texto, sem
    // botão — o aluno terminava e não via como assinar).
    if (currentLesson.number === 1 && !courseAccess) {
      document.querySelectorAll('.lesson1-pay-cta, .lesson1-pay-cta-dynamic').forEach(b => b.remove());
      const cta = document.createElement('div');
      cta.className = 'lesson1-pay-cta-dynamic';
      cta.innerHTML = lesson1PayCTAHTML();
      msg.after(cta);
      cta.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}
// Grava o "acertou tudo" da Lição 1 no servidor (só para o selo
// aparecer na conta do aluno). O servidor corrige as respostas de novo
// com o gabarito dele — uma nota perfeita nunca abre lição paga.
async function recordPerfectQuiz() {
  if (!token || !currentCourse || !currentLesson || currentLesson.number !== 1) return;
  try {
    const answers = currentLesson.quiz.map((q, i) => {
      if (q.type === 'typing') {
        const input = document.getElementById('quiz-a' + i);
        return input ? input.value : '';
      }
      const sel = document.querySelector('input[name="quiz-q' + i + '"]:checked');
      return sel ? Number(sel.value) : null;
    });
    const r = await api('/api/quiz-perfect', { method: 'POST', body: JSON.stringify({ courseCode: currentCourse.code, answers }) });
    if (r && r.perfect) loadLevelTracker();
  } catch { /* o selo é só um bônus: se falhar, a comemoração já apareceu */ }
}
// Lê o texto de leitura do idioma em voz alta, com a voz do personagem.
function speakReading() {
  if (!currentCourse || !currentCourse.reading) return;
  speak(currentCourse.reading.text, currentCourse.lang, currentCourse.characterGender);
}
// Carrega as vozes do navegador (elas chegam de forma assíncrona) e atualiza
// o aviso da voz do personagem quando estiverem prontas.
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {
  const el = document.getElementById('voice-status');
  if (el && currentCourse) el.textContent = voiceStatus(currentCourse.lang, currentCourse.characterGender);
};

// ---------- Conversa com o personagem ----------
let chatMessages = [];
let chatBusy = false;
function addChatMessage(role, text, translation, opts = {}) {
  const box = document.getElementById('chat-box');
  if (!box || !currentCourse) return;
  const msg = document.createElement('div');
  msg.className = 'chat-msg ' + (role === 'user' ? 'chat-user' : 'chat-char');
  const who = document.createElement('strong');
  who.textContent = role === 'user' ? 'Você' : currentCourse.character;
  const body = document.createElement('div');
  body.textContent = text;
  msg.appendChild(who);
  msg.appendChild(body);
  if (translation) {
    const tr = document.createElement('div');
    tr.className = 'muted chat-translation';
    tr.textContent = translation;
    msg.appendChild(tr);
  }
  // Correção do professor: aparece em destaque, separada da tradução.
  if (opts.correction) {
    const corr = document.createElement('div');
    corr.className = 'chat-correction';
    corr.textContent = '✏️ Correção: ' + opts.correction;
    msg.appendChild(corr);
  }
  if (role === 'char') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'speak-btn';
    btn.textContent = '🔊 Ouvir';
    btn.addEventListener('click', () => speak(text, currentCourse.lang, currentCourse.characterGender));
    msg.appendChild(btn);
  }
  // Horário da mensagem, como no WhatsApp (por último, no canto do balão).
  const time = document.createElement('span');
  time.className = 'chat-time';
  time.textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  msg.appendChild(time);
  box.appendChild(msg);
  box.scrollTop = box.scrollHeight;
  return msg;
}
function showTyping() {
  const box = document.getElementById('chat-box');
  if (!box || !currentCourse) return null;
  const el = document.createElement('div');
  el.className = 'chat-msg chat-char chat-typing';
  el.id = 'chat-typing';
  el.textContent = currentCourse.character + ' está digitando...';
  box.appendChild(el);
  box.scrollTop = box.scrollHeight;
  return el;
}
// Conversa aberta com o professor: a mensagem vai para o servidor
// (POST /api/chat), que responde livremente quando a IA está ligada, ou
// no modo guiado (frases das lições + pergunta) quando ainda não está.
// Sem a IA, o servidor NÃO finge entender o texto livre — a nota do modo
// guiado explica isso ao aluno.
async function characterReply(studentText) {
  if (!currentCourse) return;
  const typing = showTyping();
  try {
    const out = await api('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ courseCode: currentCourse.code, message: studentText, history: chatMessages.slice(-10) }),
    });
    if (typing) typing.remove();
    chatMessages.push({ role: 'char', text: out.reply, translation: out.translation || '' });
    addChatMessage('char', out.reply, out.translation || '', { correction: out.correction || null });
    const note = document.getElementById('chat-mode-note');
    if (note) {
      if (out.mode === 'guided') {
        note.textContent = '💬 ' + (out.note || 'Modo guiado: o professor responde com frases das lições. O diálogo aberto com IA ainda não está ativado.');
        note.classList.remove('hidden');
      } else {
        note.textContent = '💬 Conversa aberta ativa: ' + currentCourse.character + ' responde livremente e corrige seus erros.';
        note.classList.remove('hidden');
      }
    }
    if (autoSpeak) speak(out.reply, currentCourse.lang, currentCourse.characterGender);
  } catch (err) {
    if (typing) typing.remove();
    const note = document.getElementById('chat-mode-note');
    if (note) { note.textContent = '⚠️ Não consegui falar com o servidor agora. Tente de novo em alguns segundos.'; note.classList.remove('hidden'); }
  }
}
async function sendChatText(text) {
  text = (text || '').trim();
  if (!text || !currentCourse || chatBusy) return;
  chatBusy = true;
  chatMessages.push({ role: 'user', text });
  addChatMessage('user', text, null);
  await characterReply(text);
  chatBusy = false;
}
function sendChatMessage(e) {
  e.preventDefault();
  const input = document.getElementById('chat-input');
  const text = input.value;
  input.value = '';
  sendChatText(text);
}

// ---------- Responder falando (microfone) ----------
// Reconhecimento de voz gratuito do próprio navegador
// (SpeechRecognition / webkitSpeechRecognition): nenhuma API paga e nenhuma
// credencial. O aluno fala no idioma estudado, o navegador transcreve, a
// frase aparece no chat como se tivesse sido digitada e o personagem
// responde falando, com a voz do seu gênero, e com a tradução abaixo.
let recognition = null;
let listening = false;
function recognitionSupported() {
  return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
}
function setMicStatus(msg) {
  const el = document.getElementById('mic-status');
  if (el) el.textContent = msg || '';
}
function setMicListening(on) {
  listening = on;
  const btn = document.getElementById('mic-btn');
  if (btn) {
    btn.classList.toggle('listening', !!on);
    btn.textContent = on ? '⏹️ Parar' : '🎙️ Falar';
    btn.setAttribute('aria-label', on ? 'Parar de ouvir' : 'Falar com o microfone');
  }
  setMicStatus(on ? 'Ouvindo... fale agora em ' + (currentCourse ? currentCourse.name : '') + '.' : '');
}
function toggleMic() {
  if (!currentCourse) return;
  if (!recognitionSupported()) {
    setMicStatus('Seu navegador não tem reconhecimento de voz. Use o Chrome no computador ou no Android, ou continue digitando.');
    return;
  }
  if (listening && recognition) { recognition.stop(); return; }
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new Rec();
  recognition.lang = currentCourse.lang;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;
  recognition.onresult = e => {
    let interim = '';
    let finalText = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
      else interim += e.results[i][0].transcript;
    }
    const input = document.getElementById('chat-input');
    if (input && interim) input.value = interim;
    if (finalText.trim()) {
      const input2 = document.getElementById('chat-input');
      if (input2) input2.value = '';
      sendChatText(finalText);
    }
  };
  recognition.onerror = e => {
    setMicListening(false);
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setMicStatus('O microfone não foi permitido. Libere o microfone nas configurações do navegador e tente de novo — ou continue digitando.');
    else if (e.error === 'no-speech') setMicStatus('Não ouvi nada. Toque em "Falar" e fale de novo — ou digite a resposta.');
    else if (e.error !== 'aborted') setMicStatus('Não consegui ouvir (' + e.error + '). Tente de novo ou digite a resposta.');
  };
  recognition.onend = () => setMicListening(false);
  try {
    recognition.start();
    setMicListening(true);
  } catch (err) {
    setMicListening(false);
    setMicStatus('Não consegui ligar o microfone. Tente de novo ou digite a resposta.');
  }
}

// ---------- Visão focada do curso + 1ª lição grátis ----------
// Quando o aluno entra num curso, a página mostra SÓ o curso escolhido:
// os outros idiomas e as informações gerais (cursos, preços, depoimentos,
// certificados) somem enquanto ele estuda. A 1ª lição é grátis para
// experimentar, sem assinatura; da Lição 2 em diante, as lições são
// pagas e aparecem bloqueadas, com os preços e o Pix — exceto para quem
// já tem assinatura ativa, que continua com acesso total.
function enterCourseMode() {
  document.body.classList.add('course-mode');
  if (user) { $('auth').classList.add('hidden'); $('account').classList.add('hidden'); }
}
function exitCourseMode() {
  document.body.classList.remove('course-mode');
  currentCourse = null;
  currentLesson = null;
  courseAccess = false;
  courseDoneIds = new Set();
  openLessonGlobal = null;
  rerenderCurrentLesson = null;
  $('course-detail').classList.add('hidden');
  $('course-detail').innerHTML = '';
  // Volta para a página inicial, sem o ?course= na URL.
  history.replaceState(null, '', location.pathname);
  if (user) showAccount();
  else { $('account').classList.add('hidden'); $('auth').classList.remove('hidden'); showLogin(); }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
// Reconsulta o acesso pago ao curso aberto (depois de login/assinatura)
// e reexibe a lição atual — sem recarregar a página nem perder o chat.
// Quando o acesso é liberado, a tela do curso muda na hora: o banner de
// "assine" e os 🔒 do seletor somem e as 30 lições ficam abertas.
async function refreshCourseAccess() {
  if (!currentCourse) return;
  courseAccess = false;
  if (token) {
    try { courseAccess = !!(await api('/api/access/' + currentCourse.code)).hasAccess; } catch { courseAccess = false; }
  }
  if (courseAccess) pendingPlan = null;
  syncCourseAccessUI();
  if (rerenderCurrentLesson) rerenderCurrentLesson();
}
// Sincroniza a tela do curso com o acesso pago: com acesso liberado, o
// banner "1ª lição grátis / assine" some, o texto das lições vira
// "todas liberadas" e os 🔒 das lições 2 a 30 somem nas seções por nível.
function syncCourseAccessUI() {
  if (!currentCourse) return;
  const banner = document.getElementById('trial-banner');
  if (banner) banner.classList.toggle('hidden', courseAccess);
  const note = document.getElementById('lessons-note');
  if (note) {
    note.innerHTML = courseAccess
      ? '✅ <strong>Acesso liberado!</strong> Todas as 30 lições estão abertas para você — escolha qualquer lição abaixo e estude. No nível Avançado, o treino da lição também pede para você <strong>DIGITAR</strong> a resposta no idioma.'
      : 'Escolha a lição e estude as frases. A <strong>Lição 1 é grátis</strong> para experimentar; as lições 2 a 30 são pagas e aparecem com 🔒 até você assinar. No nível Avançado, o treino da lição também pede para você <strong>DIGITAR</strong> a resposta no idioma.';
  }
  // Os 🔒 das lições 2 a 30 somem (ou voltam) nas seções por nível.
  renderLessonGroups();
}
// Assina o curso aberto (Pix, manual): um curso ou todos os cursos.
// Sem nenhum alerta: depois de criar a assinatura pendente, o painel da
// lição mostra na hora o QR Code Pix e a chave do plano escolhido.
async function subscribeCourse(plan) {
  if (!currentCourse || subscribingPlan) return;
  const msg = document.getElementById('locked-subscribe-msg');
  if (!token) {
    if (msg) msg.textContent = 'Crie uma conta e faça login primeiro para assinar.';
    showLogin();
    document.getElementById('auth').scrollIntoView({ behavior: 'smooth' });
    return;
  }
  subscribingPlan = true;
  try {
    await api('/api/subscribe', { method: 'POST', body: JSON.stringify({ plan, courseCode: currentCourse.code, paymentMethod: 'pix' }) });
    pendingPlan = plan;
    if (rerenderCurrentLesson) rerenderCurrentLesson();
    const area = document.getElementById('lesson-area');
    if (area) area.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    if (msg) msg.textContent = err.message;
  } finally {
    subscribingPlan = false;
  }
}
// Copia um texto (chave ou código Pix) com reserva para navegadores sem
// a API de área de transferência; avisa na linha abaixo dos botões.
async function copyLockedText(text, okText) {
  try { await navigator.clipboard.writeText(text); }
  catch { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
  const m = document.getElementById('locked-copy-msg');
  if (m) m.textContent = okText;
}
function copyLockedPixKey() { copyLockedText('Borgex.sualoja@gmail.com', 'Chave Pix copiada: Borgex.sualoja@gmail.com'); }
function copyLockedPixCode() {
  const plan = pendingPlan === 'all' ? 'all' : 'single';
  copyLockedText(PIX_CODES[plan], 'Código Pix copiado (' + (plan === 'all' ? 'R$ 29,90 — todos os cursos' : 'R$ 19,90 — um curso') + '). Cole no aplicativo do seu banco.');
}
// "Já paguei": confere se a escola já liberou o acesso. Se liberou, as
// lições abrem e o QR Code/pagamento some na hora — sem recarregar a
// página; se ainda não, avisa na tela para tentar de novo depois.
async function checkPaymentReleasedHome() { const hb = document.getElementById('home-paid-btn'); const hm = document.getElementById('home-paid-msg'); const say = t => { if (hm) { hm.classList.remove('hidden'); hm.textContent = t; } }; if (!user) { showLogin('Faça login para verificar a liberação do seu acesso.'); return; } const code = selectedCourseCode; if (!code && selectedPlan !== 'all') { say('Escolha um curso acima para verificar a liberação do acesso.'); return; } if (hb) { hb.disabled = true; hb.textContent = 'Verificando…'; } try { const d = code ? await api('/api/access/' + code) : await api('/api/my-access'); const ok = code ? !!(d && d.hasAccess) : !!(d && d.hasAll); if (ok) { say('✅ Acesso liberado! O pagamento foi confirmado e o acesso ao curso está ativo.'); if (code) setTimeout(() => openCourseInNewTab(code), 900); else setTimeout(() => { const el = document.getElementById('courses'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 900); } else say('Ainda não confirmado — a escola confere o pagamento e libera. Tente de novo em alguns minutos.'); } catch (e) { say('Não foi possível verificar agora. Tente de novo em alguns minutos.'); } if (hb) { hb.disabled = false; hb.textContent = 'Já paguei — verificar liberação'; } } async function checkPaymentReleased() {
  if (!currentCourse) return;
  const btn = document.getElementById('locked-paid-btn');
  if (btn) btn.disabled = true;
  const wasLocked = !courseAccess;
  await refreshCourseAccess();
  if (courseAccess) {
    // Acesso liberado: confirma na tela, no topo da área da lição, que
    // o pagamento sumiu e as 30 lições estão abertas.
    if (wasLocked) {
      const area = document.getElementById('lesson-area');
      if (area) area.insertAdjacentHTML('afterbegin', '<p class="release-success">✅ <strong>Acesso liberado!</strong> O QR Code e o pagamento sumiram — todas as 30 lições de ' + esc(currentCourse.name) + ' estão abertas para você. Bom estudo! 🎉</p>');
    }
    return; // o acesso liberado já reexibiu a lição aberta
  }
  const msg = document.getElementById('locked-pay-msg');
  if (msg) msg.textContent = 'Ainda não confirmado — a escola confere o pagamento e libera. Tente de novo em alguns minutos.';
  if (btn) btn.disabled = false;
}
function clearPendingPlan() {
  pendingPlan = null;
  if (rerenderCurrentLesson) rerenderCurrentLesson();
}
// Painel da lição paga (bloqueada): preços e botões de assinatura.
// Depois de escolher o plano, o painel vira o pagamento: QR Code Pix e
// chave do plano escolhido, sem nenhum alerta.
function lockedLessonHTML(lesson) {
  const plan = pendingPlan || 'single';
  const qr = PIX_QR[plan];
  const courseOptions = [
    ['en', '🇺🇸 Inglês'], ['es', '🇪🇸 Espanhol'], ['pt', '🇧🇷 Português'],
    ['fr', '🇫🇷 Francês'], ['uk', '🇺🇦 Ucraniano'], ['de', '🇩🇪 Alemão'],
    ['ar', '🇸🇦 Árabe'], ['ja', '🇯🇵 Japonês'],
    ['enk', '🇺🇸 Inglês Kids (3 a 10 anos)'], ['esk', '🇪🇸 Espanhol Kids (3 a 10 anos)'],
  ].map(([code, label]) => `<option value="${code}"${currentCourse && code === currentCourse.code ? ' selected' : ''}>${label}</option>`).join('');
  return `
    <div class="locked-lesson">
      <h3>🔒 ${lesson.title} — lição paga</h3>
      <p><strong>A 1ª lição foi grátis.</strong> Para continuar da Lição 2 em diante, finalize sua assinatura:</p>
      ${!token ? '<p><strong>Faça login primeiro</strong> para assinar e salvar seu progresso.</p>' : ''}
      <div class="ml-checkout">
        <div class="ml-section">
          <h4>Resumo da assinatura</h4>
          <label class="ml-row">
            <input type="radio" name="lp-plan" value="single" ${plan === 'single' ? 'checked' : ''} onchange="syncLessonCheckout()">
            <span class="ml-row-text">Um curso<small>30 dias de acesso</small></span>
            <strong>R$ 19,90</strong>
          </label>
          <label class="ml-course" id="lp-course-wrap">Escolha o curso
            <select id="lp-course">${courseOptions}</select>
          </label>
          <label class="ml-row">
            <input type="radio" name="lp-plan" value="all" ${plan === 'all' ? 'checked' : ''} onchange="syncLessonCheckout()">
            <span class="ml-row-text">Todos os cursos<small>10 cursos por 30 dias · melhor custo-benefício</small></span>
            <strong>R$ 29,90</strong>
          </label>
        </div>
        <div class="ml-section">
          <h4>Meios de pagamento</h4>
          <label class="ml-row">
            <input type="radio" name="lp-method" value="pix" checked>
            <span class="ml-icon ml-icon-pix">◆</span>
            <span class="ml-row-text">Pix<small>Aprovação rápida pelo QR Code</small></span>
          </label>
          <label class="ml-row">
            <input type="radio" name="lp-method" value="credit">
            <span class="ml-icon">💳</span>
            <span class="ml-row-text">Novo cartão de crédito<small>Você digita o cartão na página segura</small></span>
          </label>
          <label class="ml-row">
            <input type="radio" name="lp-method" value="debit">
            <span class="ml-icon">💳</span>
            <span class="ml-row-text">Novo cartão de débito<small>Você digita o cartão na página segura</small></span>
          </label>
        </div>
        <div class="ml-section">
          <h4>Faturamento</h4>
          <div class="pay-form">
            <label>Nome completo do pagador
              <input id="lp-name" type="text" autocomplete="name" placeholder="Ex.: Maria Silva">
            </label>
            <label>E-mail
              <input id="lp-email" type="email" autocomplete="email" placeholder="voce@email.com">
            </label>
            <label>CPF do pagador
              <input id="lp-cpf" type="text" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00">
            </label>
            <label>Celular com DDD (WhatsApp)
              <input id="lp-phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="(11) 99999-9999">
            </label>
          </div>
        </div>
        <div class="ml-total">
          <span>Total</span>
          <strong id="lp-total">${plan === 'all' ? 'R$ 29,90' : 'R$ 19,90'}</strong>
        </div>
        <button class="ml-pay-btn" type="button" onclick="payFromLesson(this)">Pagar e finalizar</button>
        <p class="muted pay-safe">🔒 Pagamento seguro pelo Asaas. No Pix, aparece o QR Code; no cartão, os números são digitados na página segura do Asaas. Depois da confirmação, as lições 2 a 30 abrem aqui.</p>
        <p id="locked-pay-msg" class="msg"></p>
        <p class="locked-pay-actions">
          <button class="btn primary" id="locked-paid-btn" type="button" onclick="checkPaymentReleased()">Já paguei — verificar liberação</button>
        </p>

      </div>
    </div>`;
}
function syncLessonCheckout() {
  const planEl = document.querySelector('input[name="lp-plan"]:checked');
  const plan = planEl ? planEl.value : 'single';
  pendingPlan = plan;
  const total = document.getElementById('lp-total');
  if (total) total.textContent = plan === 'all' ? 'R$ 29,90' : 'R$ 19,90';
  const wrap = document.getElementById('lp-course-wrap');
  if (wrap) wrap.classList.toggle('hidden', plan === 'all');
}
async function payFromLesson(button) {
  const planEl = document.querySelector('input[name="lp-plan"]:checked');
  const plan = planEl ? planEl.value : 'single';
  const select = document.getElementById('lp-course');
  const courseCode = plan === 'single' ? (select ? select.value : currentCourse.code) : null;
  await startAsaasCheckout(plan, courseCode, document.getElementById('locked-pay-msg'), button, true, 'lp');
}

// ---------- Lições agrupadas por nível (visão do curso) ----------
// A navegação principal do curso: três seções visíveis — Iniciante
// (Lições 1–10), Intermediário (11–20) e Avançado (21–30) — cada uma
// com as suas 10 lições, o progresso do nível e a prova do Avançado
// com o certificado DENTRO da seção do Avançado. Não há bloqueio por
// nível: a única trava é a assinatura (lições 2–30 sem acesso pago).
// As lições concluídas vêm de GET /api/progress (só quando logado).
let courseDoneIds = new Set(); // ids das lições concluídas no curso aberto
let openLessonGlobal = null; // abre uma lição do curso aberto (definida em openCourse)
const LEVEL_GROUPS = [
  { id: 'iniciante', icon: '🟢', name: 'Iniciante', range: 'A1–A2', from: 1, to: 10 },
  { id: 'intermediario', icon: '🟡', name: 'Intermediário', range: 'B1–B2', from: 11, to: 20 },
  { id: 'avancado', icon: '🔴', name: 'Avançado', range: 'C1', from: 21, to: 30 },
];
function lessonDisplayTitle(lesson) {
  return lesson.title.replace(/^Lição \d+ — /, '');
}
function lessonRowHTML(l) {
  const done = courseDoneIds.has(l.id);
  const locked = l.number > 1 && !courseAccess && !done; // Lição concluída fica aberta para sempre, mesmo sem assinatura ativa
  const state = done ? '✅' : locked ? '🔒' : '▶';
  return `<li><button type="button" class="lesson-row${locked ? ' locked' : ''}${done ? ' done' : ''}" data-lesson="${l.number}" onclick="openLessonGlobal(${l.number})"><span class="lesson-num">${l.number}</span><span class="lesson-title">${esc(lessonDisplayTitle(l))}</span><span class="lesson-state" aria-label="${done ? 'Concluída' : locked ? 'Bloqueada — precisa de assinatura' : 'Abrir lição'}">${state}</span></button></li>`;
}
function insertContinueButton() { if (!token) { const old = document.getElementById('continue-btn'); if (old) old.remove(); return; } const cd = $('course-detail'); const lp = $('level-panel'); if (!cd || !lp || document.getElementById('continue-lesson-btn')) return; const b = document.createElement('button'); b.id = 'continue-lesson-btn'; b.type = 'button'; b.className = 'btn primary continue-btn'; b.textContent = '▶ Continuar de onde parei'; b.addEventListener('click', () => { const ls = currentCourse.lessons || []; const f = ls.find(l => !courseDoneIds.has(l.id)); const n = f ? f.number : 1; const row = document.querySelector('#lesson-groups .lesson-row[data-lesson="' + n + '"]'); if (row) { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); row.click(); } else if (typeof openLessonGlobal === 'function') openLessonGlobal(n); }); cd.insertBefore(b, lp); } function renderLessonGroups() {
  const wrap = document.getElementById('lesson-groups');
  if (!wrap || !currentCourse) return;
  // Já montado: só atualiza os estados, sem reconstruir a prova nem o
  // certificado (uma prova em andamento não pode perder as respostas).
  if (wrap.dataset.built === '1') { updateLessonGroups(); return; }
  wrap.dataset.built = '1';
  wrap.innerHTML = LEVEL_GROUPS.map(g => {
    const lessons = currentCourse.lessons.filter(l => l.number >= g.from && l.number <= g.to);
    return `
    <section class="level-group" data-level="${g.id}">
      <h4>${g.icon} ${g.name} (${g.range}) — Lições ${g.from}–${g.to} <span class="level-group-progress" data-progress="${g.id}"></span></h4>
      <ul class="lesson-list">
        ${lessons.map(l => lessonRowHTML(l)).join('')}
      </ul>
      ${g.id === 'avancado' ? `
      <div class="level-exam">
        <h4>🎓 Prova do Avançado (C1)</h4>
        <p class="muted">A prova do Avançado tem 20 questões (15 de múltipla escolha e 5 para digitar a resposta), precisa de 14 acertos e só fica disponível depois de concluir as 30 lições do curso.</p>
        <div id="exam-gate"><p class="muted">${token ? 'Carregando a prova do Avançado...' : '🔒 Entre na sua conta e conclua o nível Avançado (C1) para liberar a prova.'}</p></div>
        <div id="exam-area"></div>
        <p id="exam-msg" class="msg"></p>
        <h4>🎓 Certificado</h4>
        <p id="cert-progress" class="muted">Carregando seu progresso...</p>
        <div id="course-cert"></div>
      </div>` : ''}
    </section>`;
  }).join('');
  updateLessonGroups();
  markActiveLesson(currentLesson ? currentLesson.number : 1); insertContinueButton();
}
// Atualiza só os estados das linhas (✅ / 🔒) e o progresso de cada
// nível, sem tocar na prova nem no certificado.
function updateLessonGroups() {
  const wrap = document.getElementById('lesson-groups');
  if (!wrap || !currentCourse) return;
  for (const g of LEVEL_GROUPS) {
    const lessons = currentCourse.lessons.filter(l => l.number >= g.from && l.number <= g.to);
    const done = lessons.filter(l => courseDoneIds.has(l.id)).length;
    const prog = wrap.querySelector(`[data-progress="${g.id}"]`);
    if (prog) { const pct = lessons.length ? Math.round(done / lessons.length * 100) : 0; const nx = (currentCourse.lessons || []).find(l => !courseDoneIds.has(l.id)); const isHere = nx && lessons.some(l => l.number === nx.number); prog.innerHTML = `${done}/${lessons.length} lições` + (isHere ? ' <span class="level-here">📍 Você está aqui</span>' : '') + `<span class="level-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso do nível ${g.name}"><span class="level-fill" style="width:${pct}%"></span></span>`; }
  }
  wrap.querySelectorAll('.lesson-row').forEach(btn => {
    const n = Number(btn.dataset.lesson);
    const lesson = currentCourse.lessons.find(l => l.number === n);
    if (!lesson) return;
    const done = courseDoneIds.has(lesson.id);
    const locked = n > 1 && !courseAccess && !done; // Lição concluída fica aberta para sempre, mesmo sem assinatura ativa
    btn.classList.toggle('locked', locked);
    btn.classList.toggle('done', done);
    const state = btn.querySelector('.lesson-state');
    if (state) {
      state.textContent = done ? '✅' : locked ? '🔒' : '▶';
      state.setAttribute('aria-label', done ? 'Concluída' : locked ? 'Bloqueada — precisa de assinatura' : 'Abrir lição');
    }
  });
}
function markActiveLesson(n) {
  document.querySelectorAll('#lesson-groups .lesson-row').forEach(btn => btn.classList.toggle('active', Number(btn.dataset.lesson) === n));
}

async function openCourse(code) {
  const c = await api('/api/courses/' + code);
  currentCourse = c;
  pendingPlan = null; // o QR Code do plano é sempre do curso que foi aberto
  chatMessages = [];
  // Acesso pago a este curso (assinatura ativa). Sem login ou sem
  // assinatura, courseAccess fica false: só a Lição 1 abre.
  courseAccess = false;
  if (token) {
    try { courseAccess = !!(await api('/api/access/' + code)).hasAccess; } catch { courseAccess = false; }
  }
  // Lições já concluídas neste curso (para os ✅ das seções por nível).
  courseDoneIds = new Set();
  if (token) {
    try {
      const rows = await api('/api/progress');
      courseDoneIds = new Set(rows.filter(r => r.course_code === code && r.completed).map(r => r.lesson_id));
    } catch { courseDoneIds = new Set(); }
  }
  enterCourseMode();
  const first = c.lessons[0];
  const genderLabel = c.characterGender === 'male' ? 'masculina' : 'feminina';
  const kids = isKidsCourse(c);
  const ageRange = c.ageRange || '3 a 10 anos';
  $('course-detail').classList.remove('hidden');
  $('course-detail').innerHTML = `
    <p><button class="btn outline" onclick="exitCourseMode()">← Voltar para todos os cursos</button></p>
    <h2>${c.flag} ${c.name} — com ${c.character}${kids ? ` <span class="kids-badge">🧒 Kids • ${esc(ageRange)}</span>` : ''}</h2>
    <p class="muted">${c.city} • ${c.modules} módulos • ${c.lessons.length} lições • 3 níveis${kids ? ` • Para crianças de ${esc(ageRange)}` : ''}</p>
    ${courseAccess ? '' : `<p class="trial-banner" id="trial-banner">🎉 <strong>1ª lição grátis!</strong> Na Lição 1 você já aprende a se apresentar em ${c.name} — seu nome, de onde você é, e a dizer que está aprendendo o idioma. Experimente também o ⚡ Treino rápido grátis aqui na página. Para continuar da Lição 2 em diante, assine: <strong>R$ 19,90/mês</strong> só este curso ou <strong>R$ 29,90/mês</strong> todos os 10 cursos, incluindo Inglês Kids e Espanhol Kids, pagando por Pix, cartão de crédito ou débito.</p>`}
    <div id="level-panel"></div>
    <h3>📚 Lições do curso</h3>
    <p class="muted" id="lessons-note">Escolha a lição e estude as frases. A <strong>Lição 1 é grátis</strong> para experimentar${courseAccess ? '' : '; as lições 2 a 30 são pagas e aparecem com 🔒 até você assinar'}. No nível Avançado, o treino da lição também pede para você <strong>DIGITAR</strong> a resposta no idioma.</p>
    <div id="lesson-groups"></div>
    <div id="lesson-area"></div>
    <div id="quick-train"></div>
    ${kids ? '<div id="kids-games"></div>' : ''}
    <h3 id="lesson-videocall">💬 Converse com ${c.character}</h3>
    <p class="muted">É como uma <strong>videochamada</strong> com ${c.character}, ${c.characterGender === 'male' ? 'seu professor' : 'sua professora'} de ${c.name}: ${c.characterGender === 'male' ? 'ele' : 'ela'} aparece na tela, como na foto, e conversa com você — responda <strong>falando no microfone</strong> ou <strong>digitando</strong>, como no WhatsApp. ${c.characterGender === 'male' ? 'Ele' : 'Ela'} responde falando em ${c.name}, corrige seus erros com carinho, faz perguntas para a conversa continuar e mostra a tradução em português abaixo.</p>
    <p id="chat-mode-note" class="chat-mode-note hidden"></p>
    <div id="chat-starters" class="chat-starters"></div>
    <div class="videocall">
      <div class="vc-header">
        <div class="vc-avatar-mini" style="position:relative;width:40px;height:40px;border-radius:50%;overflow:hidden;flex:none;background:#fff"><img src="/teachers/${c.character.toLowerCase()}.jpg" alt="" style="position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:center 30%;display:block;margin:0;transform:none" onerror="this.parentNode.textContent='${c.flag}'"></div>
        <div class="vc-header-info"><strong>${c.character}</strong><span class="vc-online">Online — Professor${c.characterGender === 'male' ? '' : 'a'} de ${c.name}</span></div>
        <span class="vc-icons" title="Videochamada com o professor">📹 🎙️</span>
      </div>
      <div id="vc-screen" class="vc-screen" style="position:relative;display:block;width:100%;aspect-ratio:16/10;min-height:300px;max-height:520px;overflow:hidden;padding:0;background:#0b1220;color:#fff;text-align:left">
        <img class="vc-main-img" src="/teachers/${c.character.toLowerCase()}.jpg" alt="Professor${c.characterGender === 'male' ? '' : 'a'} ${c.character} na videochamada" style="position:absolute;inset:0;width:100%;height:100%;max-width:none;min-width:0;object-fit:cover;object-position:center 28%;display:block;margin:0;transform:none;animation:none" onerror="this.style.display='none'">
        <div aria-hidden="true" style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,18,32,0) 55%,rgba(11,18,32,.82) 100%);pointer-events:none"></div>
        <div class="vc-main-info" style="position:absolute;left:16px;bottom:14px;right:140px;z-index:2">
          <div class="vc-teacher-name" style="font-size:24px;font-weight:800;line-height:1.15;text-shadow:0 2px 8px rgba(0,0,0,.6)">${c.flag} ${c.character}</div>
          <div class="vc-teacher-sub" style="font-size:14px;color:#e0f2f1;text-shadow:0 1px 6px rgba(0,0,0,.7)">Professor${c.characterGender === 'male' ? '' : 'a'} de ${c.name} • voz ${genderLabel} • ${c.city}</div>
          <div class="vc-waves" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
          <span id="chat-speaking" class="speaking hidden">🎙️ ${c.character} está falando...</span>
        </div>
        <div class="vc-selfview" style="position:absolute;right:12px;bottom:12px;width:110px;height:82px;z-index:3">
          <video id="vc-self-video" autoplay muted playsinline class="hidden"></video>
          <span id="vc-self-placeholder" class="vc-self-placeholder">📷 Você</span>
          <span class="vc-self-label">Você</span>
        </div>
      </div>
      <div class="vc-controls">
        <button id="vc-voice-toggle" type="button" class="vc-control-btn">${autoSpeak ? '🔊 Voz ligada' : '🔇 Voz desligada'}</button>
        <button id="vc-camera-toggle" type="button" class="vc-control-btn">📷 Ligar minha câmera</button>
        <span class="vc-note">Converse por voz ou digitando, no seu ritmo.</span>
        <span id="vc-camera-status" class="vc-note"></span>
      </div>
    </div>
    <p id="voice-status" class="voice-note">${voiceStatus(c.lang, c.characterGender)}</p>
    <label class="autospeak"><input type="checkbox" id="autospeak-toggle" ${autoSpeak ? 'checked' : ''}> Ouvir as respostas de ${c.character} automaticamente</label>
    <div id="chat-box" class="chat-box"></div>
    <form id="chat-form"><input id="chat-input" placeholder="Escreva ou fale em ${c.name}..." aria-label="Escreva ou fale em ${c.name}" autocomplete="off"><button id="mic-btn" type="button" class="mic-btn" title="Falar com o microfone" aria-label="Falar com o microfone">🎙️ Falar</button><button class="btn primary" type="submit">Enviar</button></form>
    <p id="mic-status" class="muted mic-status"></p>
    <h3 id="lesson-reading">📖 Leitura — ${c.reading ? c.reading.title : 'Texto de leitura'}</h3>
    <p class="muted">Leia o texto em ${c.name}, ouça com a voz de ${c.character} e confira a tradução em português abaixo. Ler em voz alta ajuda a treinar a pronúncia.</p>
    ${c.reading ? `
    <div class="reading-box">
      <p class="reading-title">${c.reading.title}</p>
      <p class="reading-text">${c.reading.text}</p>
      <button class="btn outline" onclick="speakReading()">🔊 Ouvir a leitura (${c.characterGender === 'male' ? 'voz masculina' : 'voz feminina'})</button>
      <p class="reading-translation"><strong>Tradução em português:</strong><br>${c.reading.translation}</p>
    </div>` : '<p class="muted">Leitura em breve.</p>'}
    <h3 id="lesson-music">🎵 Música do país — ${c.music ? c.music.title : ''}</h3>
    <p class="muted">Conheça mais a cultura do país ouvindo uma música famosa dele. A música abre no YouTube ou no Spotify — nada é baixado nem guardado aqui.</p>
    ${c.music ? `
    <div class="music-box">
      <p class="music-title">🎶 ${c.music.title}</p>
      <p><strong>${c.music.artist}</strong></p>
      <p>${c.music.description}</p>
      <p class="music-links">
        <a class="btn primary" href="${c.music.youtube}" target="_blank" rel="noopener">▶ Ouvir no YouTube</a>
        <a class="btn outline" href="${c.music.spotify}" target="_blank" rel="noopener">🎧 Ouvir no Spotify</a>
      </p>
    </div>` : '<p class="muted">Música em breve.</p>'}`;
  // Lição exibida + treino da lição: o aluno escolhe a lição no seletor
  // (as 30 lições) e vê as frases e o treino dela. No Avançado, o treino
  // inclui uma pergunta para DIGITAR a resposta no idioma.
  function showLesson(n) {
    const lesson = c.lessons.find(l => l.number === n) || c.lessons[0];
    currentLesson = lesson;
    markActiveLesson(lesson.number);
    const area = document.getElementById('lesson-area');
    if (!area) return;
    // Lição paga sem assinatura: mostra o bloqueio com preços e Pix,
    // em vez do conteúdo da lição. A Lição 1 sempre abre, para todos.
    if (lesson.number > 1 && !courseAccess && !courseDoneIds.has(lesson.id)) { // Lição concluída fica aberta para sempre, mesmo sem assinatura ativa
      area.innerHTML = lockedLessonHTML(lesson);
      // Tocar na lição leva direto a ela: rola até o conteúdo (ou o
      // aviso de lição paga), em vez de deixar o aluno parado na lista.
      scrollToLessonPart('lesson-area');
      return;
    }
    area.innerHTML = `
      <h3>${lesson.title} (50 minutos)</h3><nav class="lesson-parts"><span>Esta lição tem:</span><button type="button" onclick="scrollToLessonPart('lesson-phrases')">Frases</button><button type="button" onclick="scrollToLessonPart('lesson-dialogue')">Diálogo</button><button type="button" onclick="scrollToLessonPart('lesson-quiz')">Treino</button><button type="button" onclick="scrollToLessonPart('lesson-videocall')">Videochamada</button><button type="button" onclick="scrollToLessonPart('lesson-reading')">Leitura</button><button type="button" onclick="scrollToLessonPart('lesson-music')">Música</button></nav>
      ${lesson.number === 1 ? `<div class="lesson1-hook">🎉 <strong>Sua primeira aula!</strong> Ao final desta lição você já vai se apresentar em ${c.name}: dizer seu nome, de onde você é e que está aprendendo o idioma. Fale cada frase em voz alta com o botão 🔊 — e no final converse com ${c.character}.</div>` : ''}
      <h4 id="lesson-phrases">Frases para aprender</h4>${lesson.phrases.map((p, i) => `<div class="phrase"><div><strong>${p.text}</strong><br><span class="muted">${p.translation}</span>${p.pronunciation ? `<br><span class="pron">🗣️ Pronúncia: ${p.pronunciation}</span>` : ''}</div><button onclick="speakPhrase(${i})">🔊 Ouvir</button></div>`).join('')}
      <span id="lesson-dialogue"></span>${(lesson.dialogue && lesson.dialogue.length) ? `<h4>💬 Diálogo</h4><p class="muted">Leia o diálogo em ${c.name} e ouça cada fala. A tradução está logo abaixo de cada fala.</p><div class="dialogue">${lesson.dialogue.map((d, i) => `<div class="dlg-msg ${d.speaker === 'B' ? 'dlg-b' : 'dlg-a'}"><span class="dlg-speaker">${d.speaker === 'A' ? c.character : d.speaker === 'B' ? 'Você' : d.speaker}</span><div class="dlg-text"><strong>${d.text}</strong><br><span class="dlg-translation">${d.translation}</span></div><button class="dlg-listen" onclick="speakDialogue(${i})" title="Ouvir esta fala" aria-label="Ouvir esta fala">🔊</button></div>`).join('')}</div>` : ''}
      <h4 id="lesson-quiz">✏️ Treino da lição</h4>
      <p class="muted">Responda e toque em "Verificar respostas". ${lesson.level === 'avancado' ? 'No Avançado, uma pergunta pede para você DIGITAR a resposta no idioma — sem escolher opção.' : ''}</p>
      ${lesson.quiz.map((q, i) => q.type === 'typing'
        ? `<div class="quiz-q"><p><strong>${i + 1}.</strong> ${q.question}</p><input class="typing-input" id="quiz-a${i}" type="text" placeholder="Digite sua resposta em ${c.name}..." aria-label="Resposta da pergunta ${i + 1}: digite em ${c.name}" autocomplete="off" lang="${c.lang}"><p class="quiz-feedback" id="quiz-f${i}"></p></div>`
        : `<div class="quiz-q"><p><strong>${i + 1}.</strong> ${q.question}</p>${q.options.map((o, j) => `<label class="exam-opt"><input type="radio" name="quiz-q${i}" value="${j}"> ${o}</label>`).join('')}<p class="quiz-feedback" id="quiz-f${i}"></p></div>`).join('')}
      <p><button class="btn outline" onclick="checkLessonQuiz()">Verificar respostas</button></p>
      <p><button class="btn primary" onclick="completeLesson('${c.code}', '${lesson.id}')">Concluir lição e salvar progresso</button></p>
      <p id="lesson-msg" class="msg"></p>
      ${lesson.number === 1 ? lesson1PayCTAHTML() : ''}`;
    // Tocar na lição leva direto a ela: rola até o conteúdo, em vez de
    // deixar o aluno parado na lista de lições.
    scrollToLessonPart('lesson-area');
  }
  // Abre uma lição a partir das seções por nível (também usado pelo
  // botão "Continuar" da Lição 1 e pelo link direto ?lesson=N).
  openLessonGlobal = n => showLesson(n);
  renderLessonGroups();
  rerenderCurrentLesson = () => showLesson(currentLesson ? currentLesson.number : 1);
  showLesson(1);
  renderQuickTrain(c);
  if (kids) renderKidsGames(c);
  document.getElementById('autospeak-toggle').addEventListener('change', e => {
    autoSpeak = e.target.checked;
    localStorage.setItem('lingoup_autospeak', autoSpeak ? '1' : '0');
    syncVoiceToggle();
  });
  // Botão de voz do painel de videochamada: liga/desliga a voz do professor.
  function syncVoiceToggle() {
    const b = document.getElementById('vc-voice-toggle');
    if (!b) return;
    b.textContent = autoSpeak ? '🔊 Voz ligada' : '🔇 Voz desligada';
    b.classList.toggle('off', !autoSpeak);
    const t = document.getElementById('autospeak-toggle');
    if (t) t.checked = autoSpeak;
  }
  document.getElementById('vc-voice-toggle').addEventListener('click', () => {
    autoSpeak = !autoSpeak;
    localStorage.setItem('lingoup_autospeak', autoSpeak ? '1' : '0');
    syncVoiceToggle();
  });
  syncVoiceToggle();
  // Câmera real do aluno: mostra o rosto dele no quadro "Você". A imagem
  // fica só no aparelho dele — não é gravada nem enviada a lugar nenhum.
  let selfStream = null;
  async function toggleSelfCamera() {
    const btn = document.getElementById('vc-camera-toggle');
    const video = document.getElementById('vc-self-video');
    const placeholder = document.getElementById('vc-self-placeholder');
    const status = document.getElementById('vc-camera-status');
    if (selfStream) {
      selfStream.getTracks().forEach(t => t.stop());
      selfStream = null;
      if (video) { video.srcObject = null; video.classList.add('hidden'); }
      if (placeholder) placeholder.classList.remove('hidden');
      if (btn) btn.textContent = '📷 Ligar minha câmera';
      if (status) status.textContent = '';
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (status) status.textContent = 'Sua câmera não está disponível neste navegador ou aparelho.';
      return;
    }
    try {
      selfStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (video) { video.srcObject = selfStream; video.classList.remove('hidden'); }
      if (placeholder) placeholder.classList.add('hidden');
      if (btn) btn.textContent = '📷 Desligar minha câmera';
      if (status) status.textContent = 'Sua câmera está ligada só para você — a imagem não é gravada nem enviada.';
    } catch (e) {
      if (status) status.textContent = 'Não consegui ligar a câmera. Verifique a permissão da câmera no navegador.';
    }
  }
  document.getElementById('vc-camera-toggle').addEventListener('click', toggleSelfCamera);
  document.getElementById('chat-form').addEventListener('submit', sendChatMessage);
  document.getElementById('mic-btn').addEventListener('click', toggleMic);
  // Assuntos para começar a conversa: perguntas do banco de frases do curso.
  const startersBox = document.getElementById('chat-starters');
  const pool = c.lessons.flatMap(l => l.phrases);
  const questions = pool.filter(p => /[?？]$/.test(p.text.trim())).slice(0, 3);
  questions.forEach(p => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chat-starter';
    b.textContent = p.text;
    b.addEventListener('click', () => sendChatText(p.text));
    startersBox.appendChild(b);
  });
  // Mostra se o diálogo aberto está ativo ou se o chat está no modo guiado.
  api('/api/chat/status').then(s => {
    const note = document.getElementById('chat-mode-note');
    if (!note) return;
    if (s.openDialogue) {
      note.textContent = '💬 Conversa aberta ativa: ' + c.character + ' responde livremente no idioma e corrige seus erros.';
    } else {
      note.textContent = '💬 Modo guiado: por enquanto, ' + c.character + ' responde com frases das lições e perguntas do curso. O diálogo aberto com IA ainda não está ativado — a escola precisa ligar a IA para conversar livremente.';
    }
    note.classList.remove('hidden');
  }).catch(() => {});
  if (!recognitionSupported()) setMicStatus('Seu navegador não tem reconhecimento de voz — neste aparelho, responda digitando. No Chrome (computador ou Android), o botão "Falar" funciona.');
  // Saudação do personagem: primeira frase da lição, com tradução abaixo.
  const greeting = first.phrases[0];
  chatMessages.push({ role: 'char', text: greeting.text, translation: greeting.translation });
  addChatMessage('char', greeting.text, greeting.translation);
  // Progresso rumo ao certificado (30 lições + prova do Avançado).
  updateCertProgress();
  updateLevelPanel();
  $('course-detail').scrollIntoView();
}
async function completeLesson(courseCode, lessonId) { document.querySelectorAll('.lesson1-pay-cta, .lesson1-pay-cta-dynamic').forEach(b => b.remove());
  if (!token) {
    const m = $('lesson-msg');
    // Sem login, concluir a 1ª lição grátis também mostra como pagar
    // para continuar (o checkout pede a conta grátis antes de pagar).
    if (currentLesson && currentLesson.number === 1 && !courseAccess) {
      m.innerHTML = '🎉 <strong>Você terminou a 1ª lição grátis!</strong> Crie sua conta grátis para salvar seu progresso e assine para continuar da Lição 2 em diante.'
        + lesson1PayCTAHTML();
    } else {
      m.textContent = 'Faça login ou crie sua conta grátis para salvar seu progresso.';
    }
    m.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  if (currentLesson && currentLesson.number > 1 && !courseAccess) { $('lesson-msg').textContent = 'Esta lição é paga. Assine para continuar estudando.'; return; }
  const finishedNumber = currentLesson ? currentLesson.number : 0;
  const before = await loadStudyStats();
  const saved = await api('/api/progress', { method: 'POST', body: JSON.stringify({ courseCode, lessonId, completed: true }) });
  const stats = (saved && saved.studyStats) || await loadStudyStats();
  // Só ganhou 10 pontos se a lição não estava concluída antes; refazer
  // uma lição já feita não dá ponto novo (os pontos contam lições únicas).
  const gained = !!(stats && before && stats.lessonsCompleted > before.lessonsCompleted);
  const gainLine = stats ? studyGainLine(stats, gained) : '';
  // A linha da lição concluída vira ✅ na hora, sem recarregar a página.
  courseDoneIds.add(lessonId);
  if (typeof updateLessonGroups === 'function') updateLessonGroups();
  // Lição 1 concluída SEM assinatura: celebração + gancho para a Lição 2
  // (paga), com botão que abre o painel da Lição 2, onde estão os
  // planos e o Pix. A Lição 2 continua trancada até assinar.
  if (finishedNumber === 1 && currentCourse && !courseAccess) {
    const msgEl = $('lesson-msg');
    msgEl.innerHTML = `🎉 <strong>Parabéns! Você já consegue se apresentar em ${currentCourse.name}!</strong><br>Na Lição 2 você vai falar da sua família, pedir comida e fazer sua primeira conversa completa — e ainda faltam 29 lições até o certificado.`
      + lesson1PayCTAHTML()
      + `${gainLine ? `<p class="study-stats-line">${gainLine}</p>` : ''}`;
    msgEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else if (finishedNumber >= 30) {
    // Última lição: celebração + prova do Avançado no lugar da
    // "lição 31" — não existe lição depois da 30. O botão abre a prova
    // e a página rola até a seção da prova, onde ela também aparece.
    $('lesson-msg').innerHTML = `🎉 <strong>Você concluiu as 30 lições de ${currentCourse ? currentCourse.name : 'o curso'}!</strong><br>Agora só falta a prova do Avançado para receber o certificado. <button id="lesson30-exam" class="btn primary">Fazer a prova do Avançado →</button>${gainLine ? `<p class="study-stats-line">${gainLine}</p>` : ''}`;
    const btn = document.getElementById('lesson30-exam');
    if (btn) btn.addEventListener('click', () => { if (typeof takeAdvancedExam === 'function') takeAdvancedExam(); });
    setTimeout(() => {
      const gate = document.getElementById('exam-gate');
      if (gate) gate.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 1800);
  } else if (finishedNumber > 0) {
    // Com assinatura, a próxima lição abre sozinha depois da
    // celebração — o aluno não precisa tocar em nada para continuar.
    // Se ele já tiver ido para outra lição (ou saído do curso), o
    // avanço é cancelado: currentLesson já não é mais esta lição.
    $('lesson-msg').innerHTML = `✅ Lição concluída! ${gainLine ? gainLine + '<br>' : ''}Abrindo a próxima lição... ➡️`;
    const next = finishedNumber + 1;
    setTimeout(() => {
      if (!currentLesson || currentLesson.number !== finishedNumber) return;
      if (typeof openLessonGlobal !== 'function') return;
      openLessonGlobal(next);
      const area = document.getElementById('lesson-area');
      if (area) area.scrollIntoView();
    }, 2200);
  } else {
    $('lesson-msg').innerHTML = gainLine ? `✅ Lição concluída! ${gainLine}` : 'Progresso salvo no servidor! ✓';
  }
  updateCertProgress();
  updateLevelPanel();
  loadLevelTracker();
  loadCourses().catch(() => {});
}

// ---------- Pontos e sequência de dias estudando ----------
// 10 pontos por lição concluída + 50 de bônus por prova do Avançado
// aprovada. A sequência conta os dias seguidos com pelo menos uma lição
// feita (calendário de São Paulo). Os números vêm de GET /api/study-stats.
async function loadStudyStats() {
  if (!token) return null;
  try { return await api('/api/study-stats'); } catch { return null; }
}
function pluralPt(n, one, many) { return n === 1 ? one : many; }
// Linha de pontos + sequência (conta e curso). Textos curtos com
// flex-wrap, para não estourar a tela do celular.
function studyStatsHTML(s) {
  if (!s) return '';
  const streakWord = pluralPt(s.streakDays, 'dia seguido', 'dias seguidos');
  return `<p class="study-stats">⭐ <b>${s.points} pontos</b><span>🔥 <b>${s.streakDays}</b> ${streakWord}</span><span class="muted">🏆 recorde: ${s.bestStreak} ${pluralPt(s.bestStreak, 'dia', 'dias')}</span><span class="muted">📅 ${s.daysStudied} ${pluralPt(s.daysStudied, 'dia estudado', 'dias estudados')}</span></p>`
    + (s.streakDays >= 7 ? `<p class="study-streak7">🎉 <strong>${s.streakDays} dias seguidos!</strong> Você está imparável — continue assim e não perca a sequência!</p>` : '');
}
// Frase de incentivo ao concluir uma lição, com os pontos e a sequência
// atualizados. "gained" é falso quando a lição já estava concluída antes
// (refazer não dá ponto novo).
function studyGainLine(s, gained) {
  const streakWord = pluralPt(s.streakDays, 'dia seguido', 'dias seguidos');
  let line = gained
    ? `Você ganhou 10 pontos! ⭐ <b>${s.points} pontos</b> no total • 🔥 <b>${s.streakDays}</b> ${streakWord} — volte amanhã para não perder a sequência!`
    : `⭐ <b>${s.points} pontos</b> no total • 🔥 <b>${s.streakDays}</b> ${streakWord} — volte amanhã para não perder a sequência!`;
  if (s.streakDays >= 7) line += `<br>🎉 <strong>${s.streakDays} dias seguidos!</strong> Você está imparável!`;
  return line;
}
// ---------- Nível de estudo ----------
// O aluno acompanha o nível dentro da plataforma: nível atual, lições
// feitas de 30, porcentagem, barra de progresso e o avanço por nível.
// Os números vêm de GET /api/progress/summary (servidor), que calcula
// tudo a partir do progresso já salvo.
function levelBarHTML(s) {
  const perLevel = s.levels.map(l => `
    <div class="level-row"><span>${l.completed ? '✅ ' : ''}${l.name} <span class="muted">(${l.range})</span></span><span><b>${l.done}/${l.total}</b> • ${l.percent}%</span></div>
    <div class="level-bar"><div class="level-fill" style="width:${l.percent}%"></div></div>`).join('');
  return `
    <div class="level-tracker">
      <div class="level-head"><span class="level-badge">${s.completed ? '🎓 Curso concluído' : '📚 Nível atual: ' + s.currentLevel.name + ' (' + s.currentLevel.range + ')'}</span><span><b>${s.done}/${s.total}</b> lições • <b>${s.percent}%</b></span></div>
      <div class="level-bar big"><div class="level-fill" style="width:${s.percent}%"></div></div>
      ${perLevel}
      <p class="muted">${s.completed ? 'Você concluiu todas as lições! Faça a prova do Avançado para receber o certificado.' : 'Próximo passo: concluir as lições do nível ' + s.currentLevel.name + '.'}</p>
    </div>`;
}
// "Meu nível de estudo" na área da conta: um painel por curso começado.
async function loadLevelTracker() {
  const box = $('level-tracker');
  if (!box) return;
  if (!token) { box.innerHTML = ''; return; }
  try {
    const summaries = await api('/api/progress/summary');
    const stats = await loadStudyStats();
    const statsHTML = studyStatsHTML(stats);
    // Selo "acertou tudo" na 1ª lição (um por curso, vindo do servidor):
    // aparece na conta mesmo depois de recarregar a página.
    const perfectHTML = (stats && stats.perfectLessons && stats.perfectLessons.length)
      ? stats.perfectLessons.map(p => {
          const sum = summaries.find(s => s.courseCode === p.courseCode);
          const label = sum ? sum.flag + ' ' + sum.course : p.courseName;
          return `<p class="perfect-badge">🌟 Acertou tudo na 1ª lição de ${esc(label)}</p>`;
        }).join('')
      : '';
    const started = summaries.filter(s => s.done > 0);
    if (!started.length) {
      box.innerHTML = '<h3>📊 Meu nível de estudo</h3>' + statsHTML + perfectHTML + '<p class="muted">Você ainda não concluiu nenhuma lição. Escolha um curso e conclua a primeira lição para ganhar seus primeiros 10 pontos e começar sua sequência!</p>';
      return;
    }
    box.innerHTML = '<h3>📊 Meu nível de estudo</h3>' + statsHTML + perfectHTML + started.map(s => `<h4>${s.flag} ${s.course}</h4>` + levelBarHTML(s)).join('');
  } catch { box.innerHTML = ''; }
}
// ---------- Perfil do aluno (cartão no topo da conta) ----------
// Reúne num só cartão o que hoje estava espalhado pela conta: foto com
// as iniciais do nome, nome, e-mail, desde quando é aluno, pontos e
// sequência, plano e o botão para continuar de onde parou. Usa só dados
// que o site já tem (GET /api/me, /api/study-stats e
// /api/progress/summary); se algum deles falhar, o cartão mostra o que
// deu para carregar, sem apagar o resto da conta.
function profileInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '👤';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
// Abre o curso numa aba nova, já na lição indicada (?course=xx&lesson=N).
function continueCourse(code, lesson) {
  const n = Number(lesson);
  const q = '?course=' + encodeURIComponent(code) + (n >= 1 && n <= 30 ? '&lesson=' + n : '');
  window.open(location.pathname + q, '_blank', 'noopener');
}
async function loadProfileHeader() {
  const box = $('profile-header');
  if (!box || !user || !token) { if (box) box.innerHTML = ''; return; }
  let me = null, stats = null, summaries = [], certCount = null;
  try { me = await api('/api/me'); } catch { me = null; }
  try { stats = await api('/api/study-stats'); } catch { stats = null; }
  try { summaries = await api('/api/progress/summary'); } catch { summaries = []; }
  try { const certs = await api('/api/certificates'); certCount = certs.count; } catch { certCount = null; }
  const u = (me && me.user) || user;
  const name = u.name || user.name || 'Aluno(a)';
  const since = formatMemberSince(u.created_at);
  const subs = (me && me.subscriptions) || [];
  const active = subs.filter(s => s.status === 'active');
  const pending = subs.filter(s => s.status === 'pending' || s.status === 'expired'); // vencidas aguardam renovação/liberação
  const courseName = code => { const s = (summaries || []).find(x => x.courseCode === code); return s ? s.course : (code || ''); };
  // Preços publicados do site: R$ 19,90/mês um curso, R$ 29,90/mês todos.
  const planText = active.length
    ? (active.some(s => s.plan === 'all')
      ? '✅ Plano: Todos os cursos — R$ 29,90/mês'
      : '✅ Plano: ' + active.length + (active.length === 1 ? ' curso' : ' cursos') + ' (' + active.map(s => esc(courseName(s.course_code))).join(', ') + ') — R$ 19,90/mês')
    : pending.length ? '⏳ Aguardando liberação — ' + (pending.some(s => s.plan === 'all') ? 'Todos os cursos' : pending.map(s => esc(courseName(s.course_code))).join(', '))
    : 'Sem plano ativo — 1ª lição grátis em qualquer curso';
  const started = (summaries || []).filter(s => s.done > 0).sort((a, b) => b.done - a.done);
  const next = started.find(s => !s.completed) || started[0] || null;
  let nextHTML = '';
  if (next) {
    const nextLesson = next.completed ? null : Math.min(next.done + 1, next.total);
    const hasAccess = active.some(s => s.plan === 'all' || s.course_code === next.courseCode);
    const label = next.completed
      ? `🎓 ${esc(next.course)} concluído — fazer a prova do Avançado`
      : nextLesson === 1 ? `▶ Começar ${esc(next.course)} — Lição 1 grátis`
      : hasAccess ? `▶ Continuar ${esc(next.course)} — Lição ${nextLesson} de ${next.total}`
      : `🔒 ${esc(next.course)} — Lição ${nextLesson} de ${next.total} (ver planos)`;
    nextHTML = `<p class="profile-next"><button class="btn primary" type="button" onclick="continueCourse('${esc(next.courseCode)}', ${nextLesson || 0})">${label}</button></p>`;
  } else {
    nextHTML = `<p class="profile-next muted">Você ainda não começou nenhum curso — a 1ª lição é grátis.</p><p class="profile-next"><button class="btn primary" type="button" onclick="document.getElementById('courses').scrollIntoView()">Escolher um curso</button></p>`;
  }
  const chips = stats
    ? `<span>⭐ <b>${stats.points}</b> pontos</span><span>🔥 <b>${stats.streakDays}</b> ${pluralPt(stats.streakDays, 'dia seguido', 'dias seguidos')}</span><span class="muted">🏆 recorde: ${stats.bestStreak} ${pluralPt(stats.bestStreak, 'dia', 'dias')}</span><span>📚 <b>${stats.lessonsCompleted}</b> ${pluralPt(stats.lessonsCompleted, 'lição concluída', 'lições concluídas')}</span>${certCount == null ? '' : `<span>🎓 <b>${certCount}</b> ${pluralPt(certCount, 'certificado', 'certificados')}</span>`}`
    : '';
  // Selos "acertou tudo" na 1ª lição (mesmos do nível de estudo): ficam
  // também no cartão do perfil, para o aluno ver logo ao entrar.
  const perfectHTML = (stats && stats.perfectLessons && stats.perfectLessons.length)
    ? stats.perfectLessons.map(p => {
        const sum = (summaries || []).find(s => s.courseCode === p.courseCode);
        const label = sum ? sum.flag + ' ' + sum.course : p.courseName;
        return `<p class="perfect-badge">🌟 Acertou tudo na 1ª lição de ${esc(label)}</p>`;
      }).join('')
    : '';
  // Progresso por curso dentro do cartão: cursos começados ou com acesso
  // ativo (plano "all" ou single do curso). Curso sem acesso e sem lição
  // feita nem aparece aqui — o aluno o encontra na lista de cursos.
  const hasAccessTo = s => active.some(a => a.plan === 'all' || a.course_code === s.courseCode);
  const profileCourses = (summaries || []).filter(s => s.done > 0 || hasAccessTo(s)).sort((a, b) => b.done - a.done);
  const coursesHTML = '<div class="profile-courses profile-highlight"><h4>📚 Meu progresso</h4>' + (profileCourses.length
    ? profileCourses.map(s => `
      <div class="profile-course-row" role="button" tabindex="0" title="Abrir o curso" onclick="continueCourse('${s.courseCode}', ${s.done + 1})" onkeydown="if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); continueCourse('${s.courseCode}', ${s.done + 1}); }">
        <div class="profile-course-head"><span>${s.flag} <b>${esc(s.course)}</b> <span class="muted">• ${esc(s.currentLevel.name)} (${esc(s.currentLevel.range)})</span></span><span><b>${s.done}/${s.total}</b> lições • <b>${s.percent}%</b></span></div>
        ${s.done > 0
          ? `<div class="level-bar"><div class="level-fill" style="width:${s.percent}%"></div></div>`
          : '<p class="muted profile-not-started">Ainda não começou — a 1ª lição é grátis.</p>'}
      </div>`).join('')
    : '<p class="muted">Ainda não começou nenhum curso — a 1ª lição é grátis em qualquer idioma.</p>') + '</div>';
  box.innerHTML = `
    <h3 class="profile-title">👤 Meu perfil</h3>
    <div class="profile-avatar" aria-hidden="true">${esc(profileInitials(name))}</div>
    <div class="profile-info">
      <h3>${esc(name)}</h3>
      <p class="muted">${esc(u.email || user.email || '')}${since && since !== '—' ? ' • Aluno(a) desde ' + esc(since) : ''}</p>
      <p class="profile-plan-highlight">${planText}</p>
      ${chips ? `<p class="profile-chips">${chips}</p>` : ''}
      ${perfectHTML}
      ${nextHTML}
    </div>
    ${coursesHTML}<div class="profile-actions">
      <button class="btn outline" type="button" onclick="document.getElementById('settings-name-form').scrollIntoView({behavior:'smooth',block:'center'});document.getElementById('settings-name-input').focus()">✏️ Alterar nome</button>
      <button class="btn outline" type="button" onclick="document.getElementById('certificates').scrollIntoView()">🎓 Meus certificados</button>
    </div>
    `;
}
// ---------- Painel do dono ----------
// Só aparece para o dono (e-mail Borgex.sualoja@gmail.com): menu com
// abas — Pendentes, Acessos liberados, Cancelados, Alunos e Contas
// excluídas. O servidor confere o e-mail de novo — sem ele, a lista vem
// vazia (403).
async function loadOwnerPanel() {
  const box = $('owner-panel');
  if (!box) return;
  if (!isOwner()) { box.innerHTML = ''; return; }
  try {
    const data = await api('/api/admin/subscriptions');
      const subs = data.subscriptions || []; let grantCourses = []; try { grantCourses = await api('/api/courses'); } catch { grantCourses = []; } const grantHTML = `<div class="owner-grant"><h4>🎓 Liberar para o dono</h4><p class="muted">Libera todos os níveis e o certificado deste curso só para a sua conta de dono, sem precisar fazer as 30 lições e a prova. Nada muda para os alunos.</p><div class="owner-grant-list">${grantCourses.map(c => `<button type="button" class="btn primary" onclick="grantFullAccess('${c.code}', this)">${c.flag} ${esc(c.name)} — Liberar todos os níveis e o certificado para mim</button>`).join('')}</div><p id="owner-grant-msg" class="msg" role="status"></p></div>`;
    const fmtBRL = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    const rowHTML = s => `
      <div class="owner-row" data-sub-id="${s.id}" data-status="${s.status}">
        <div class="owner-info">
          <strong>${esc(s.studentName)}</strong>
          <span class="muted">${esc(s.studentEmail)}</span>
          <span>${s.plan === 'all' ? esc(s.planLabel) : esc(s.courseName) + ' • ' + esc(s.planLabel)} — <strong>${fmtBRL(s.amountBRL)}</strong></span>
          <span class="muted">📅 ${esc(s.createdAtSaoPaulo)} • ${s.accessSource === 'asaas' ? 'Asaas' : 'Pix manual'}${s.asaasStatus ? ' • Asaas: ' + esc(s.asaasStatus) : ''}</span>
        </div>
        <div class="owner-action">
          ${ownerActionHTML(s)}
        </div>
      </div>`;
    const pending = subs.filter(s => s.status === 'pending' || s.status === 'expired'); // vencidas aguardam renovação/liberação
    const active = subs.filter(s => s.status === 'active');
    const cancelled = subs.filter(s => s.status === 'cancelled');
    // Quantos alunos há e quem está estudando (aba "Alunos"). Se a
    // lista de alunos falhar, o painel continua com as assinaturas.
    let studentsHTML = '';
    let studentsCount = 0;
    try {
      const studentsData = await api('/api/admin/students');
      const summary = studentsData.summary || {};
      const students = studentsData.students || [];
      studentsCount = summary.totalStudents || students.length;
      const studentRowHTML = st => {
        const coursesText = st.hasAll ? 'Todos os cursos' : (st.courses.length ? st.courses.map(c => esc(c.name)).join(', ') : 'Sem assinatura ativa');
        const statusClass = st.status === 'today' ? 'active' : (st.status === 'week' ? 'pending' : 'inactive');
        return `
      <div class="owner-row student-row" data-student-id="${st.id}">
        <div class="owner-info">
          <strong>${esc(st.name)}</strong>
          <span class="muted">${esc(st.email)}</span>
          <span><span class="owner-status ${statusClass}">${esc(st.statusLabel)}</span> • ${coursesText}</span>
          <span class="muted">⭐ ${st.points} pontos • 🔥 ${st.streakDays} dias seguidos • 📚 ${st.lessonsCompleted} lições concluídas</span>
          <span class="muted">📅 Último estudo: ${esc(st.lastStudyDayFormatted)} • Cadastrado em ${esc(st.registeredAt || '—')}</span>
        </div>
        <div class="owner-action">
          <button class="btn danger" onclick="askDeleteStudent(${st.id}, this)">🗑️ Excluir conta</button>
        </div>
      </div>`;
      };
      studentsHTML = `
      <div id="owner-students-wrap" class="owner-tab-panel hidden">
        <h4>👥 Alunos (${studentsCount})</h4>
        <div class="owner-stats">
          <div class="owner-stat"><strong>${summary.totalStudents || 0}</strong><span>Total de alunos</span></div>
          <div class="owner-stat"><strong>${summary.activeSubscribers || 0}</strong><span>Assinantes ativos</span></div>
          <div class="owner-stat"><strong>${summary.studyingToday || 0}</strong><span>Estudando hoje</span></div>
          <div class="owner-stat"><strong>${summary.studyingThisWeek || 0}</strong><span>Estudaram esta semana</span></div>
        </div>
        ${students.length ? students.map(studentRowHTML).join('') : '<p class="muted owner-empty">Nenhum aluno cadastrado ainda.</p>'}
      </div>`;
    } catch { studentsHTML = ''; }
    // Contas excluídas (aba "Contas excluídas"): nome, e-mail, motivo,
    // quem excluiu e data/hora. Se a lista falhar, a aba fica vazia.
    let deletionsHTML = '';
    let deletionsCount = 0;
    try {
      const delData = await api('/api/admin/account-deletions');
      const deletions = delData.deletions || [];
      deletionsCount = deletions.length;
      const deletionRowHTML = d => `
      <div class="owner-row">
        <div class="owner-info">
          <strong>${esc(d.name)}</strong>
          <span class="muted">${esc(d.email)}</span>
          <span>📝 Motivo: ${esc(d.reason)}</span>
          <span class="muted">📅 ${esc(d.createdAtSaoPaulo)} • ${esc(d.deletedByLabel)}</span>
        </div>
      </div>`;
      deletionsHTML = `
      <div id="owner-deletions-wrap" class="owner-tab-panel hidden">
        <h4>🗑️ Contas excluídas (${deletionsCount})</h4>
        ${deletions.length ? deletions.map(deletionRowHTML).join('') : '<p class="muted owner-empty">Nenhuma conta excluída.</p>'}
      </div>`;
    } catch { deletionsHTML = ''; }
    box.innerHTML = `
      <h3>👑 Painel do dono</h3>
      <p class="muted">Confira o Pix manual recebido (valor R$ 19,90 ou R$ 29,90) e a data/hora — o nome e o e-mail do aluno estão na lista abaixo. Pagamentos pelo Asaas aparecem com o status da tentativa. Depois de conferir um Pix manual, toque em Liberar acesso. Para tirar o acesso de um aluno, toque em Cancelar. Para apagar um acesso de vez (a conta do aluno continua), toque em Excluir.</p>
      <div class="owner-tabs" role="tablist" aria-label="Seções do Painel do dono">
        <button type="button" class="owner-tab active" data-owner-tab="pending" onclick="showOwnerTab('pending', this)">⏳ Pendentes (<span id="owner-count-pending">${pending.length}</span>)</button>
        <button type="button" class="owner-tab" data-owner-tab="active" onclick="showOwnerTab('active', this)">✅ Acessos liberados (<span id="owner-count-active">${active.length}</span>)</button>
        <button type="button" class="owner-tab" data-owner-tab="cancelled" onclick="showOwnerTab('cancelled', this)">🚫 Cancelados (<span id="owner-count-cancelled">${cancelled.length}</span>)</button>
        <button type="button" class="owner-tab" data-owner-tab="students" onclick="showOwnerTab('students', this)">👥 Alunos (<span id="owner-count-students">${studentsCount}</span>)</button>
        <button type="button" class="owner-tab" data-owner-tab="deletions" onclick="showOwnerTab('deletions', this)">🗑️ Contas excluídas (<span id="owner-count-deletions">${deletionsCount}</span>)</button>
      </div>
      <div id="owner-pending-wrap" class="owner-tab-panel">
        <h4>⏳ Aguardando liberação (${pending.length})</h4>
        ${pending.length ? pending.map(rowHTML).join('') : '<p class="muted owner-empty">Ninguém aguardando liberação no momento.</p>'}
      </div>
      <div id="owner-active-wrap" class="owner-tab-panel hidden">
        <h4>✅ Acessos liberados (${active.length})</h4>
        ${active.length ? active.map(rowHTML).join('') : '<p class="muted owner-empty">Nenhum acesso liberado ainda.</p>'}
      </div>
      <div id="owner-cancelled-wrap" class="owner-tab-panel hidden">
        <h4>🚫 Cancelados (${cancelled.length})</h4>
        ${cancelled.length ? cancelled.map(rowHTML).join('') : '<p class="muted owner-empty">Nenhum acesso cancelado.</p>'}
      </div>
      ${studentsHTML}
      ${deletionsHTML} ${grantHTML}`;
  } catch { box.innerHTML = ''; }
}
// Troca a aba do Painel do dono: só a seção escolhida aparece.
async function grantFullAccess(code, btn) { if (!isOwner()) return; const msg = document.getElementById('owner-grant-msg'); const label = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = 'Liberando…'; } try { const data = await api('/api/admin/grant-full-access', { method: 'POST', body: JSON.stringify({ courseCode: code }) }); if (msg) msg.textContent = `✅ ${data.course || code}: 30 lições concluídas, prova do Avançado aprovada e certificado emitido para você. Veja em "Meus certificados".`; if (typeof loadCertificates === 'function') loadCertificates(); if (typeof loadProfileHeader === 'function') loadProfileHeader(); if (typeof loadLevelTracker === 'function') loadLevelTracker(); } catch (e) { if (msg) msg.textContent = '❌ Não foi possível liberar agora. Tente de novo em alguns minutos.'; } if (btn) { btn.disabled = false; btn.textContent = label; } } function showOwnerTab(name, btn) {
  document.querySelectorAll('.owner-tab').forEach(t => t.classList.toggle('active', t === btn || t.dataset.ownerTab === name));
  const wraps = { pending: 'owner-pending-wrap', active: 'owner-active-wrap', cancelled: 'owner-cancelled-wrap', students: 'owner-students-wrap', deletions: 'owner-deletions-wrap' };
  for (const [key, wrapId] of Object.entries(wraps)) {
    const w = document.getElementById(wrapId);
    if (w) w.classList.toggle('hidden', key !== name);
  }
}
// Botões de cada linha do painel do dono, conforme o status da assinatura.
// Toda linha tem "Excluir": apaga o acesso para sempre (a conta do aluno
// continua — só o registro da assinatura some).
function ownerActionHTML(s) {
  if (s.status === 'pending') return `<span class="owner-status pending">⏳ Aguardando pagamento</span><button class="btn primary" onclick="activateSubscription(${s.id}, this)">✅ Liberar acesso</button><button class="btn outline" onclick="askCancelSubscription(${s.id}, this)">❌ Cancelar</button><button class="btn danger" onclick="askDeleteSubscription(${s.id}, this)">🗑️ Excluir</button>`;
  if (s.status === 'expired') return `<span class="owner-status pending">⌛ Vencido — aguardando renovação</span><button class="btn primary" onclick="activateSubscription(${s.id}, this)">✅ Liberar novamente</button>`;
  if (s.status === 'cancelled') return `<span class="owner-status cancelled">🚫 Cancelado</span><button class="btn primary" onclick="activateSubscription(${s.id}, this)">✅ Liberar novamente</button><button class="btn danger" onclick="askDeleteSubscription(${s.id}, this)">🗑️ Excluir</button>`;
  return `<span class="owner-status active">✅ Ativo</span><button class="btn outline" onclick="askCancelSubscription(${s.id}, this)">❌ Cancelar acesso</button><button class="btn danger" onclick="askDeleteSubscription(${s.id}, this)">🗑️ Excluir</button>`;
}
// Reconta as linhas dos grupos do painel e os números das abas, e
// mostra/esconde o texto de "vazio" de cada um, sem recarregar a página.
function refreshOwnerGroups() {
  const groups = [
    ['owner-pending-wrap', 'owner-count-pending', '⏳ Aguardando liberação', 'Ninguém aguardando liberação no momento.'],
    ['owner-active-wrap', 'owner-count-active', '✅ Acessos liberados', 'Nenhum acesso liberado ainda.'],
    ['owner-cancelled-wrap', 'owner-count-cancelled', '🚫 Cancelados', 'Nenhum acesso cancelado.'],
  ];
  for (const [wrapId, countId, title, emptyText] of groups) {
    const w = document.getElementById(wrapId);
    if (!w) continue;
    const n = w.querySelectorAll('.owner-row').length;
    const h = w.querySelector('h4');
    if (h) h.textContent = `${title} (${n})`;
    const count = document.getElementById(countId);
    if (count) count.textContent = n;
    const empty = w.querySelector('.owner-empty');
    if (n === 0 && !empty) w.insertAdjacentHTML('beforeend', `<p class="muted owner-empty">${emptyText}</p>`);
    if (n > 0 && empty) empty.remove();
  }
  // Contagem de alunos na aba (as linhas de aluno ficam no wrap).
  const studentsWrap = document.getElementById('owner-students-wrap');
  if (studentsWrap) {
    const n = studentsWrap.querySelectorAll('.student-row').length;
    const count = document.getElementById('owner-count-students');
    if (count) count.textContent = n;
    const h = studentsWrap.querySelector('h4');
    if (h) h.textContent = `👥 Alunos (${n})`;
    const empty = studentsWrap.querySelector('.owner-empty');
    if (n === 0 && !empty) studentsWrap.insertAdjacentHTML('beforeend', '<p class="muted owner-empty">Nenhum aluno cadastrado ainda.</p>');
    if (n > 0 && empty) empty.remove();
  }
}
function moveOwnerRow(row, wrapId) {
  const w = document.getElementById(wrapId);
  if (!row || !w) return;
  w.appendChild(row);
  refreshOwnerGroups();
}
// Libera o acesso de um aluno (só o dono). Atualiza a linha na hora, sem
// recarregar a página e sem alerta: o aluno vê a liberação ao tocar em
// "Já paguei — verificar liberação" na lição. Também serve para liberar
// NOVAMENTE uma assinatura cancelada.
async function activateSubscription(id, btn) {
  if (!btn) return;
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Liberando...';
  try {
    await api('/api/admin/subscriptions/' + id + '/activate', { method: 'POST' });
    const row = btn.closest('.owner-row');
    const action = row ? row.querySelector('.owner-action') : null;
    if (row) row.dataset.status = 'active';
    if (action) action.innerHTML = `<span class="owner-status active">✅ Ativo</span><span class="owner-released">Acesso liberado! O aluno já pode estudar.</span><button class="btn outline" onclick="askCancelSubscription(${id}, this)">❌ Cancelar acesso</button><button class="btn danger" onclick="askDeleteSubscription(${id}, this)">🗑️ Excluir</button>`;
    if (row) {
      row.classList.add('released');
      // Move a linha para a seção de liberados e atualiza as contagens,
      // sem recarregar a página e sem refazer a lista inteira. Depois
      // abre a aba de liberados, para o dono ver o acesso na lista.
      moveOwnerRow(row, 'owner-active-wrap');
      showOwnerTab('active', document.querySelector('.owner-tab[data-owner-tab="active"]'));
    }
  } catch (e) {
    btn.disabled = false;
    btn.textContent = label;
    const row = btn.closest('.owner-row');
    const msg = row ? row.querySelector('.owner-error') : null;
    if (msg) msg.remove();
    if (row) row.insertAdjacentHTML('beforeend', `<p class="owner-error">${esc(e.message || 'Não foi possível liberar. Tente de novo.')}</p>`);
  }
}
// Pede confirmação NA LINHA antes de cancelar (nunca confirm/alert do
// navegador): os botões viram "Tem certeza? Sim, cancelar / Voltar".
function askCancelSubscription(id, btn) {
  const row = btn.closest('.owner-row');
  const action = row ? row.querySelector('.owner-action') : null;
  if (!action) return;
  action.innerHTML = `<span class="owner-confirm">Tem certeza?</span><button class="btn danger" onclick="cancelSubscription(${id}, this)">Sim, cancelar</button><button class="btn outline" onclick="restoreOwnerAction(${id}, this)">Voltar</button>`;
}
// Volta os botões originais da linha, conforme o status dela.
function restoreOwnerAction(id, btn) {
  const row = btn.closest('.owner-row');
  const action = row ? row.querySelector('.owner-action') : null;
  if (!action) return;
  const status = row ? (row.dataset.status || 'pending') : 'pending';
  action.innerHTML = ownerActionHTML({ id, status });
}
// Cancela o acesso de um aluno (só o dono): pendente ou ativo vira
// cancelado e o aluno perde o acesso na hora. A linha vai para o grupo
// "Cancelados", de onde pode ser liberada de novo.
async function cancelSubscription(id, btn) {
  if (!btn) return;
  btn.disabled = true;
  btn.textContent = 'Cancelando...';
  try {
    await api('/api/admin/subscriptions/' + id + '/cancel', { method: 'POST' });
    const row = btn.closest('.owner-row');
    if (row) {
      row.dataset.status = 'cancelled';
      row.classList.remove('released');
      const action = row.querySelector('.owner-action');
      if (action) action.innerHTML = ownerActionHTML({ id, status: 'cancelled' });
      moveOwnerRow(row, 'owner-cancelled-wrap');
      // Abre a aba de cancelados, para o dono ver o acesso na lista.
      showOwnerTab('cancelled', document.querySelector('.owner-tab[data-owner-tab="cancelled"]'));
    }
  } catch (e) {
    const row = btn.closest('.owner-row');
    const action = row ? row.querySelector('.owner-action') : null;
    if (action) action.innerHTML = ownerActionHTML({ id, status: row ? (row.dataset.status || 'pending') : 'pending' });
    const msg = row ? row.querySelector('.owner-error') : null;
    if (msg) msg.remove();
    if (row) row.insertAdjacentHTML('beforeend', `<p class="owner-error">${esc(e.message || 'Não foi possível cancelar. Tente de novo.')}</p>`);
  }
}
// Pede confirmação NA LINHA antes de excluir o acesso para sempre
// (nunca confirm/alert do navegador): os botões viram "Tem certeza?
// Sim, excluir / Voltar". Excluir o acesso NÃO apaga a conta do aluno
// — só o registro da assinatura some, e não tem volta.
function askDeleteSubscription(id, btn) {
  const row = btn.closest('.owner-row');
  const action = row ? row.querySelector('.owner-action') : null;
  if (!action) return;
  action.innerHTML = `<span class="owner-confirm">Tem certeza? O acesso some para sempre (a conta do aluno continua).</span><button class="btn danger" onclick="deleteSubscription(${id}, this)">Sim, excluir</button><button class="btn outline" onclick="restoreOwnerAction(${id}, this)">Voltar</button>`;
}
// Exclui o acesso de um aluno (só o dono): a linha some da lista na
// hora, sem recarregar a página. A conta do aluno não é apagada.
async function deleteSubscription(id, btn) {
  if (!btn) return;
  btn.disabled = true;
  btn.textContent = 'Excluindo...';
  try {
    await api('/api/admin/subscriptions/' + id, { method: 'DELETE' });
    const row = btn.closest('.owner-row');
    if (row) row.remove();
    refreshOwnerGroups();
  } catch (e) {
    const row = btn.closest('.owner-row');
    const action = row ? row.querySelector('.owner-action') : null;
    if (action) action.innerHTML = ownerActionHTML({ id, status: row ? (row.dataset.status || 'pending') : 'pending' });
    const msg = row ? row.querySelector('.owner-error') : null;
    if (msg) msg.remove();
    if (row) row.insertAdjacentHTML('beforeend', `<p class="owner-error">${esc(e.message || 'Não foi possível excluir. Tente de novo.')}</p>`);
  }
}
// Pede confirmação NA LINHA antes de excluir a conta de um aluno
// (nunca confirm/alert do navegador): o dono precisa escrever o motivo
// da exclusão — sem motivo, a conta não é apagada. A conta, o progresso
// e os certificados somem para sempre; a exclusão fica registrada na aba
// "Contas excluídas".
function askDeleteStudent(id, btn) {
  const row = btn.closest('.owner-row');
  const action = row ? row.querySelector('.owner-action') : null;
  if (!action) return;
  action.innerHTML = `
    <span class="owner-confirm">Tem certeza? A conta, o progresso e os certificados somem para sempre.</span>
    <label class="form-label">Motivo da exclusão (obrigatório)
      <input class="owner-reason-input" type="text" maxlength="500" placeholder="Ex.: pediu para sair, conta duplicada...">
    </label>
    <p class="owner-error hidden"></p>
    <button class="btn danger" onclick="deleteStudentAccount(${id}, this)">Sim, excluir conta</button>
    <button class="btn outline" onclick="restoreStudentAction(${id}, this)">Voltar</button>`;
  const input = action.querySelector('.owner-reason-input');
  if (input) input.focus();
}
// Volta o botão original da linha do aluno.
function restoreStudentAction(id, btn) {
  const row = btn.closest('.owner-row');
  const action = row ? row.querySelector('.owner-action') : null;
  if (!action) return;
  action.innerHTML = `<button class="btn danger" onclick="askDeleteStudent(${id}, this)">🗑️ Excluir conta</button>`;
}
// Exclui a conta de um aluno (só o dono): com o motivo vazio, a
// exclusão é BLOQUEADA com uma mensagem na linha. Depois de excluir,
// o painel recarrega (listas de alunos e de contas excluídas) e volta
// para a aba de alunos.
async function deleteStudentAccount(id, btn) {
  const row = btn.closest('.owner-row');
  const action = row ? row.querySelector('.owner-action') : null;
  const input = action ? action.querySelector('.owner-reason-input') : null;
  const errEl = action ? action.querySelector('.owner-error') : null;
  const reason = input ? input.value.trim() : '';
  if (!reason) {
    if (errEl) { errEl.textContent = 'Informe o motivo da exclusão para continuar.'; errEl.classList.remove('hidden'); }
    if (input) input.focus();
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = 'Excluindo...'; }
  try {
    await api('/api/admin/students/' + id, { method: 'DELETE', body: JSON.stringify({ reason }) });
    await loadOwnerPanel();
    showOwnerTab('students', document.querySelector('.owner-tab[data-owner-tab="students"]'));
  } catch (e) {
    if (errEl) { errEl.textContent = e.message || 'Não foi possível excluir. Tente de novo.'; errEl.classList.remove('hidden'); }
    if (btn) { btn.disabled = false; btn.textContent = 'Sim, excluir conta'; }
  }
}
// ---------- Menu "⋮" da conta (topo, só logado) ----------
// Abre um menu suspenso com 4 opções; cada uma mostra SÓ o seu painel
// dentro da conta — os painéis ficam escondidos até serem escolhidos.
function closeAccountMenu() {
  const m = $('account-menu');
  if (m) m.classList.add('hidden');
  const b = $('account-menu-btn');
  if (b) b.setAttribute('aria-expanded', 'false');
}
function toggleAccountMenu() {
  if (!user) return;
  const m = $('account-menu');
  if (!m) return;
  if (m.classList.contains('hidden')) {
    closeNavMenu();
    m.classList.remove('hidden');
    $('account-menu-btn').setAttribute('aria-expanded', 'true');
  } else {
    closeAccountMenu();
  }
}
// Os 4 painéis da conta: só um aparece por vez, quando escolhido no ⋮.
// Cada painel carrega os seus dados na hora de aparecer — nada é
// carregado à toa em cada login.
function showAccountPanel(name) {
  if (!user) { showLogin(); return; }
  closeAccountMenu();
  // Dentro de um curso, a conta está escondida: sai do curso e mostra a conta.
  if (document.body.classList.contains('course-mode')) exitCourseMode();
  else showAccount();
  document.querySelectorAll('.account-panel').forEach(p => p.classList.add('hidden'));
  const panel = $('panel-' + name);
  if (!panel) return;
  panel.classList.remove('hidden');
  if (name === 'profile') loadPanelProfile();
  if (name === 'preferences') loadPanelPreferences();
  if (name === 'plan') loadPanelPlan();
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
// "Meu perfil": cartão do perfil + alterar nome + apagar conta.
async function loadPanelProfile() {
  loadProfileHeader();
  // A conta do dono não pode ser apagada por aqui: o botão some e entra
  // um aviso no lugar.
  const deleteArea = $('settings-delete-area');
  if (deleteArea && isOwner()) deleteArea.innerHTML = '<p class="muted">A conta do dono da escola não pode ser apagada por aqui — ela é necessária para o Painel do dono.</p>';
  try {
    const me = await api('/api/me');
    const u = me.user || {};
    const nameInput = $('settings-name-input');
    if (nameInput && document.activeElement !== nameInput) nameInput.value = u.name || user.name || '';
  } catch { /* sem perfil carregado: o cartão mostra o que deu */ }
}
// "Preferências": estado atual da voz do professor.
function loadPanelPreferences() {
  const voiceToggle = $('settings-autospeak');
  if (voiceToggle) voiceToggle.checked = autoSpeak;
}
// "Meu plano": o que o aluno já tem (ativo, aguardando ou nada).
async function loadPanelPlan() {
  const planBox = $('settings-plan');
  if (!planBox || !user) return;
  try {
    const me = await api('/api/me');
    const subs = me.subscriptions || [];
    if (!subs.length) {
      planBox.innerHTML = '<p class="muted">Você ainda não tem um plano. Escolha um curso ou todos os cursos na área de preços e pague por Pix, cartão de crédito ou débito — a 1ª lição é grátis.</p>';
      return;
    }
    let courses = [];
    try { courses = await api('/api/courses'); } catch { courses = []; }
    const courseName = code => {
      const c = courses.find(x => x.code === code);
      return c ? c.name : (code || '');
    };
    const fmtBRL = v => Number(v / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    const statusLabel = { pending: '⏳ Aguardando liberação', active: '✅ Ativo', cancelled: '🚫 Cancelado', expired: '⌛ Vencido' };
    planBox.innerHTML = subs.map(s => {
      const label = s.plan === 'all' ? 'Todos os cursos' : courseName(s.course_code);
      const expires = s.access_expires_at ? new Date(s.access_expires_at) : null;
      const expiresText = expires && !Number.isNaN(expires.getTime())
        ? ' • ' + (s.status === 'expired' ? 'venceu em ' : 'acesso até ') + expires.toLocaleDateString('pt-BR')
        : '';
      return `<p><strong>${esc(label)}</strong> — ${fmtBRL(s.price_cents)} • ${statusLabel[s.status] || esc(s.status)}${expiresText}</p>`;
    }).join('');
  } catch { planBox.innerHTML = '<p class="muted">Não consegui carregar seu plano agora. Tente de novo em alguns minutos.</p>'; }
}
// Formata a data de cadastro (SQLite 'YYYY-MM-DD HH:MM:SS' ou ISO do
// Postgres) sem deixar o fuso mudar o dia.
function formatMemberSince(value) {
  if (!value) return '—';
  let d;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(value)) d = new Date(value.replace(' ', 'T') + 'Z');
  else d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}
// Trocar o nome: salva no servidor e atualiza as boas-vindas na hora.
$('settings-name-form').addEventListener('submit', async e => {
  e.preventDefault();
  const msg = $('settings-name-msg');
  msg.textContent = '';
  const name = $('settings-name-input').value.trim();
  try {
    const r = await api('/api/account', { method: 'PATCH', body: JSON.stringify({ name }) });
    user = r.user;
    localStorage.setItem('lingoup_user', JSON.stringify(user));
    $('account-title').textContent = 'Bem-vindo(a), ' + user.name + '!';
    if (typeof loadProfileHeader === 'function') loadProfileHeader();
    msg.textContent = r.message || 'Nome alterado com sucesso!';
    if (typeof setupTestimonialForm === 'function' && setupTestimonialForm.sync) setupTestimonialForm.sync();
  } catch (err) { msg.textContent = err.message; }
});
// Trocar a senha: confere a senha atual no servidor; a nova segue a
// regra do site (no máximo 6 dígitos). Nunca mostra a senha na tela.
$('settings-password-form').addEventListener('submit', async e => {
  e.preventDefault();
  const msg = $('settings-password-msg');
  msg.textContent = '';
  const f = new FormData(e.target);
  try {
    const r = await api('/api/account/change-password', { method: 'POST', body: JSON.stringify({ currentPassword: f.get('currentPassword'), newPassword: f.get('newPassword') }) });
    msg.textContent = r.message || 'Senha alterada com sucesso!';
    e.target.reset();
  } catch (err) { msg.textContent = err.message; }
});
// Preferência da voz do professor: liga/desliga e salva na hora (mesma
// chave usada dentro do curso — a mudança vale na próxima conversa).
$('settings-autospeak').addEventListener('change', e => {
  autoSpeak = e.target.checked;
  localStorage.setItem('lingoup_autospeak', autoSpeak ? '1' : '0');
  const t = $('autospeak-toggle');
  if (t) t.checked = autoSpeak;
  const b = $('vc-voice-toggle');
  if (b) { b.textContent = autoSpeak ? '🔊 Voz ligada' : '🔇 Voz desligada'; b.classList.toggle('off', !autoSpeak); }
});
// Apagar a conta: confirmação em dois passos, na própria tela (sem
// alerta do navegador), com o motivo da saída OBRIGATÓRIO e a senha
// atual obrigatória para confirmar. Sem motivo, a conta não é apagada.
function askDeleteAccount() {
  const area = $('settings-delete-area');
  if (!area) return;
  area.innerHTML = `
    <p class="owner-confirm">Tem certeza? Esta ação apaga sua conta, seu progresso e seus certificados.</p>
    <label class="form-label">Por que você está saindo? (obrigatório)
      <textarea id="settings-delete-reason" rows="3" maxlength="500" placeholder="Conte o motivo da sua saída — isso ajuda a escola a melhorar."></textarea>
    </label>
    <label class="form-label">Confirme com sua senha atual
      <input id="settings-delete-password" type="password" inputmode="numeric" maxlength="6" placeholder="Senha atual (até 6 dígitos)" required>
    </label>
    <p>
      <button class="btn danger" type="button" onclick="confirmDeleteAccount(this)">Sim, apagar minha conta</button>
      <button class="btn outline" type="button" onclick="restoreDeleteArea()">Voltar</button>
    </p>`;
  const input = $('settings-delete-reason');
  if (input) input.focus();
}
function restoreDeleteArea() {
  const area = $('settings-delete-area');
  if (!area) return;
  area.innerHTML = '<button class="btn danger" id="settings-delete-btn" type="button" onclick="askDeleteAccount()">Apagar minha conta</button>';
  $('settings-delete-msg').textContent = '';
}
async function confirmDeleteAccount(btn) {
  const password = $('settings-delete-password') ? $('settings-delete-password').value : '';
  const reason = $('settings-delete-reason') ? $('settings-delete-reason').value.trim() : '';
  const msg = $('settings-delete-msg');
  msg.textContent = '';
  if (!reason) { msg.textContent = 'Informe o motivo da sua saída para continuar.'; const r = $('settings-delete-reason'); if (r) r.focus(); return; }
  if (!password) { msg.textContent = 'Informe sua senha atual para confirmar.'; return; }
  if (btn) { btn.disabled = true; btn.textContent = 'Apagando...'; }
  try {
    await api('/api/account', { method: 'DELETE', body: JSON.stringify({ password, reason }) });
    // Conta apagada: sai automaticamente e volta ao início do site.
    closeNavMenu();
    closeAccountMenu();
    token = ''; user = null;
    localStorage.removeItem('lingoup_token'); localStorage.removeItem('lingoup_user');
    refreshUserArea();
    $('account').classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showLogoutNotice('Sua conta foi apagada. Até logo! 👋');
  } catch (err) {
    msg.textContent = err.message;
    if (btn) { btn.disabled = false; btn.textContent = 'Sim, apagar minha conta'; }
  }
}
// Painel de nível dentro da página do curso (aba do curso).
async function updateLevelPanel() {
  const el = document.getElementById('level-panel');
  if (!el || !currentCourse) return;
  if (!token) { el.innerHTML = '<p class="muted">Faça login para acompanhar seu nível neste curso.</p>'; return; }
  try {
    const summaries = await api('/api/progress/summary');
    const s = summaries.find(x => x.courseCode === currentCourse.code);
    if (s) {
      const stats = await loadStudyStats();
      el.innerHTML = '<h3>📊 Seu nível neste curso</h3>' + levelBarHTML(s) + studyStatsHTML(stats);
    }
  } catch { el.innerHTML = ''; }
}

// ---------- Certificado ----------
// O certificado só é emitido quando o aluno conclui TODAS as 30 lições
// do curso (15 módulos) E passa na prova do Avançado. Ele fica salvo no
// banco e pode ser visto, baixado e impresso aqui.
function formatCertDate(iso) {
  try { return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }); }
  catch { return iso; }
}
async function loadCertificates() {
  const list = $('certificate-list');
  if (!token) { list.innerHTML = '<p class="muted">Faça login para ver seus certificados.</p>'; return; }
  try {
    const data = await api('/api/certificates');
    const certs = Array.isArray(data) ? data : (data.certificates || []);
    if (!certs.length) { list.innerHTML = '<p class="muted">Você ainda não tem certificados. Conclua todas as 30 lições de um curso e passe na prova do Avançado para ganhar o seu. 🎓</p>'; return; }
    list.innerHTML = `
      <p class="msg">🎓 Você concluiu ${certs.length} ${certs.length === 1 ? 'curso' : 'cursos'}! Seu certificado único lista todos eles.</p>
      <p><button class="btn primary" onclick="viewAllCertificates()">📜 Ver meu certificado completo (todos os cursos)</button></p>
      ${certs.map(c => `
      <div class="certificate-item">
        <div><span style="font-size:20px">${c.flag || ''}</span> <strong>${c.course || c.course_code.toUpperCase()}</strong> — Avançado, emitido em ${formatCertDate(c.issued_at)}</div>
        <button class="btn outline" onclick="viewCertificate('${c.course_code}')">Ver só este curso</button>
        ${certificatePdfButton(c.course_code)}
      </div>`).join('')}`;
  } catch (err) { list.innerHTML = '<p>' + err.message + '</p>'; }
}
// Certificado único: UM documento que lista TODOS os cursos que o aluno
// concluiu (30 lições + prova do Avançado em cada um). Quando um novo curso
// é concluído, ele aparece aqui automaticamente — basta abrir de novo.
async function viewAllCertificates() {
  const view = $('certificate-view');
  try {
    const data = await api('/api/certificates');
    const certs = Array.isArray(data) ? data : (data.certificates || []);
    const student = data.student || (user ? user.name : '');
    if (!certs.length) { view.innerHTML = '<p class="muted">Você ainda não tem certificados.</p>'; return; }
    const latest = certs[certs.length - 1];
    view.innerHTML = `
      <div class="certificate" id="certificate-card">
        <div class="cert-seal">🎓</div>
        <div class="cert-school">💬 LINGOUP IDIOMAS</div>
        <p class="cert-school-sub">Escola de idiomas • São Paulo, Brasil</p>
        <div class="cert-gold-rule"></div>
        <h3 class="cert-title">CERTIFICADO DE CONCLUSÃO</h3>
        <p class="cert-text">Certificamos que</p>
        <p class="cert-name">${student}</p>
        <p class="cert-text">concluiu com aproveitamento ${certs.length === 1 ? 'o seguinte curso completo' : 'os seguintes cursos completos'} da LINGOUP IDIOMAS — 15 módulos, 30 lições, do Iniciante ao Avançado, com aprovação na prova final do nível Avançado em cada curso:</p>
        <table class="cert-courses">
          <thead><tr><th>Curso concluído</th><th>Nível</th><th>Concluído em</th><th>Código de verificação</th></tr></thead>
          <tbody>
            ${certs.map(c => `<tr><td>${c.flag || ''} <strong>${c.course || c.course_code.toUpperCase()}</strong></td><td>Avançado</td><td>${formatCertDate(c.issued_at)}</td><td class="cert-code">${c.verificationCode || ''}</td></tr>`).join('')}
          </tbody>
        </table>
        <p class="cert-date">Emitido em ${formatCertDate(latest.issued_at)} • Total: ${certs.length} ${certs.length === 1 ? 'curso concluído' : 'cursos concluídos'}</p>
        <div class="cert-signature">
          <div class="cert-sign-script">Lingoup Idiomas</div>
          <div class="cert-sign-line"></div>
          <p><strong>LINGOUP IDIOMAS</strong><br><span class="muted">Direção Pedagógica</span></p>
        </div>
        <p class="cert-foot">Valide este certificado com o código de verificação de cada curso junto à escola. • lingoupidiomas.com.br</p>
      </div>
      <div class="cert-actions">
              ${certificatePdfButtons(certs)}
              <button class="btn primary" onclick="window.print()">🖨️ Imprimir / Baixar em PDF</button>
        <button class="btn outline" onclick="document.getElementById('certificate-view').innerHTML=''">Fechar</button>
      </div>`;
    view.scrollIntoView(); // No modo curso a conta fica oculta: mostra o certificado
  } catch (err) { view.innerHTML = '<p>' + err.message + '</p>'; }
}
async function viewCertificate(courseCode) {
  const view = $('certificate-view');
  try {
    const cert = await api('/api/certificates/' + courseCode);
    view.innerHTML = `
      <div class="certificate" id="certificate-card">
        <div class="cert-seal">🎓</div>
        <div class="cert-school">💬 LINGOUP IDIOMAS</div>
        <p class="cert-school-sub">Escola de idiomas • São Paulo, Brasil</p>
        <div class="cert-gold-rule"></div>
        <h3 class="cert-title">CERTIFICADO DE CONCLUSÃO</h3>
        <p class="cert-text">Certificamos que</p>
        <p class="cert-name">${cert.student}</p>
        <p class="cert-text">concluiu com aproveitamento o curso completo de</p>
        <p class="cert-course">${cert.flag || ''} ${cert.course}</p>
        <p class="cert-text">— 15 módulos, 30 lições, do Iniciante ao Avançado — com aprovação na prova final do nível Avançado.</p>
        <p class="cert-date">Emitido em ${formatCertDate(cert.issuedAt)}</p>
        <p class="cert-code-line">Código de verificação: <span class="cert-code">${cert.verificationCode || ''}</span></p>
        <div class="cert-signature">
          <div class="cert-sign-script">Lingoup Idiomas</div>
          <div class="cert-sign-line"></div>
          <p><strong>LINGOUP IDIOMAS</strong><br><span class="muted">Direção Pedagógica</span></p>
        </div>
        <p class="cert-foot">LINGOUP IDIOMAS • São Paulo, Brasil • lingoupidiomas.com.br</p>
        <p><button class="btn outline" onclick="viewAllCertificates()">📜 Ver o certificado completo, com todos os cursos concluídos</button></p>
      </div>
      <div class="cert-actions">
              ${certificatePdfButton(courseCode)}
              <button class="btn primary" onclick="window.print()">🖨️ Imprimir / Baixar em PDF</button>
        <button class="btn outline" onclick="document.getElementById('certificate-view').innerHTML=''">Fechar</button>
      </div>`;
    view.scrollIntoView(); // No modo curso a conta fica oculta: mostra o certificado
  } catch (err) { view.innerHTML = '<p>' + err.message + '</p>'; }
}
// Progresso rumo ao certificado dentro da página do curso.
async function updateCertProgress() {
  const el = document.getElementById('cert-progress');
  if (!el || !currentCourse) return;
  if (!token) { el.textContent = 'Faça login para acompanhar seu progresso rumo ao certificado (30 lições + prova do Avançado).'; return; }
  try {
    const rows = await api('/api/progress');
    const done = rows.filter(r => r.course_code === currentCourse.code && r.completed).length;
    const total = currentCourse.lessons.length;
    // Mantém os ✅ das seções por nível em dia com o progresso salvo.
    courseDoneIds = new Set(rows.filter(r => r.course_code === currentCourse.code && r.completed).map(r => r.lesson_id));
    updateLessonGroups();
    el.textContent = `Seu progresso: ${done} de ${total} lições concluídas. ${done >= total ? 'Curso concluído! Faça a prova do Avançado para receber o certificado. 🎓' : 'Faltam ' + (total - done) + ' lições para o certificado.'}`;
    refreshExamGate();
    // Se o certificado já existe, mostra o botão para ver o certificado
    // completo, com todos os cursos concluídos.
    try {
      const cert = await api('/api/certificates/' + currentCourse.code);
      document.getElementById('course-cert').innerHTML = `<p class="msg">🎓 Certificado emitido em ${formatCertDate(cert.issuedAt)}!</p><button class="btn primary" onclick="viewAllCertificates();document.getElementById('certificates').scrollIntoView()">Ver meu certificado completo (todos os cursos)</button>`;
    } catch { /* ainda sem certificado — normal */ }
  } catch { el.textContent = 'Não consegui carregar seu progresso agora.'; }
}
// Prova do Avançado: 20 questões, todas diferentes, vindas do servidor
// (GET /api/exam/:code) — 15 de múltipla escolha e 5 DIGITADAS (o aluno
// escreve a resposta no idioma). A prova só aparece liberada depois das
// antes disso o servidor devolve "locked" e a tela mostra a prova trancada
// com quantas lições faltam. Precisa de 14 acertos de 20.
async function refreshExamGate() {
  const gate = document.getElementById('exam-gate');
  if (!gate || !currentCourse) return;
  if (!token) {
    gate.innerHTML = '<p class="muted">🔒 Prova do Avançado: faça login para ver quando ela fica disponível. Ela só abre depois de concluir as 30 lições do curso.</p>';
    return;
  }
  try {
    const data = await api('/api/exam/' + currentCourse.code);
    if (data.locked) {
      gate.innerHTML = `<p class="muted">🔒 <strong>Prova do Avançado bloqueada.</strong> Ela só fica disponível no final de tudo, depois de concluir as 30 lições do curso. Você concluiu ${data.lessonsCompleted} de ${data.lessonsTotal} — faltam ${data.missing} ${data.missing === 1 ? 'lição' : 'lições'}.</p>`;
    } else {
      gate.innerHTML = `<p><button class="btn outline" onclick="takeAdvancedExam()">Fazer a prova do Avançado (20 questões — 15 de múltipla escolha e 5 digitadas — precisa de 14 acertos)</button></p><p class="muted">Você concluiu as 30 lições! 🎓 Boa prova — precisa de 14 acertos de 20 para receber o certificado.</p>`;
    }
  } catch {
    gate.innerHTML = '<p class="muted">Não consegui carregar a prova agora. Tente de novo em alguns minutos.</p>';
  }
}
async function takeAdvancedExam() {
  if (!token) { $('exam-msg').textContent = 'Faça login primeiro para fazer a prova.'; return; }
  if (!currentCourse) return;
  let data;
  try {
    data = await api('/api/exam/' + currentCourse.code);
  } catch (err) { $('exam-msg').textContent = err.message; return; }
  if (data.locked) {
    $('exam-msg').textContent = `A prova do Avançado só fica disponível depois de concluir as 30 lições. Faltam ${data.missing} de ${data.lessonsTotal} lições.`;
    refreshExamGate();
    return;
  }
  const questions = data.questions;
  const area = $('exam-area');
  area.innerHTML = `
    <h4>Prova do Avançado — ${currentCourse.name}</h4>
    <p class="muted">20 questões, todas diferentes: 15 de múltipla escolha e 5 para DIGITAR a resposta no idioma. Precisa de 14 acertos. O certificado só é emitido porque você já concluiu as 30 lições do curso.</p>
    ${questions.map((q, i) => q.type === 'typing' ? `
      <div class="exam-q"><p><strong>${i + 1}.</strong> ${q.question}</p>
      <input class="typing-input" id="exam-a${i}" type="text" placeholder="Digite sua resposta em ${currentCourse.name}..." aria-label="Resposta da pergunta ${i + 1} da prova: digite em ${currentCourse.name}" autocomplete="off" lang="${currentCourse.lang}">
      </div>` : `
      <div class="exam-q"><p><strong>${i + 1}.</strong> ${q.question}</p>
      ${q.options.map((o, j) => `<label class="exam-opt"><input type="radio" name="exam-q${i}" value="${o.replace(/"/g, '&quot;')}"> ${o}</label>`).join('')}
      </div>`).join('')}
    <button class="btn primary" id="exam-submit">Enviar prova</button>`;
  document.getElementById('exam-submit').addEventListener('click', async () => {
    const answers = questions.map((q, i) => {
      if (q.type === 'typing') {
        const inp = area.querySelector('#exam-a' + i);
        return inp ? inp.value : '';
      }
      const sel = area.querySelector(`input[name="exam-q${i}"]:checked`);
      return sel ? sel.value : '';
    });
    if (answers.some(a => !a)) { $('exam-msg').textContent = 'Responda todas as 20 questões antes de enviar.'; return; }
    try {
      const r = await api('/api/exam', { method: 'POST', body: JSON.stringify({ courseCode: currentCourse.code, level: 'avancado', answers }) });
      let msg = `Você acertou ${r.score} de ${r.total}. ` + (r.passed ? 'Aprovado(a)! 🎉 ' : 'Não foi dessa vez — precisa de 14 acertos de 20. Estude as lições e tente de novo. ');
      if (r.certificate) msg += '🎓 Certificado emitido! Veja abaixo.';
      if (r.certificateBlocked) msg += r.certificateBlocked.message;
      $('exam-msg').textContent = msg;
      if (r.certificate) { loadCertificates(); updateCertProgress(); }
    } catch (err) { $('exam-msg').textContent = err.message; }
  });
  area.scrollIntoView();
}

$('register-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const r = await api('/api/register', { method: 'POST', body: JSON.stringify({ name: f.get('name'), email: f.get('email'), password: f.get('password') }) });
    const email = f.get('email');
    e.target.reset();
    // Cadastro some por completo; aparece SÓ o login, com o e-mail
    // já preenchido e a confirmação de conta criada.
    showLogin('Conta criada com sucesso!');
    $('login-form').querySelector('input[name="email"]').value = email;
    $('login-form').querySelector('input[name="password"]').focus();
  } catch (err) { $('register-msg').textContent = err.message; }
});
// Esqueci minha senha: pede o link por e-mail. A resposta é sempre a
// mesma, exista a conta ou não (o servidor não revela o cadastro).
if ($('forgot-form')) $('forgot-form').addEventListener('submit', async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  $('forgot-msg').textContent = 'Enviando...';
  try {
    const data = await api('/api/forgot-password', { method: 'POST', body: JSON.stringify({ email: fd.get('email') }) });
    $('forgot-msg').textContent = data.message;
  } catch (err) { $('forgot-msg').textContent = err.message; }
});
// Nova senha a partir do link do e-mail (máximo 6 dígitos, como no cadastro).
if ($('reset-form')) $('reset-form').addEventListener('submit', async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  $('reset-msg').textContent = 'Salvando...';
  try {
    const data = await api('/api/reset-password', { method: 'POST', body: JSON.stringify({ token: passwordResetToken, newPassword: fd.get('newPassword') }) });
    $('reset-msg').textContent = data.message;
    if ($('reset-panel')) $('reset-panel').classList.add('hidden');
    if ($('forgot-panel')) $('forgot-panel').classList.add('hidden');
    window.history.replaceState({}, '', window.location.pathname);
    showLogin(data.message);
  } catch (err) { $('reset-msg').textContent = err.message; }
});
$('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const r = await api('/api/login', { method: 'POST', body: JSON.stringify({ email: f.get('email'), password: f.get('password') }) });
    token = r.token; user = r.user;
    localStorage.setItem('lingoup_token', token); localStorage.setItem('lingoup_user', JSON.stringify(user));
    e.target.reset();
    // A tela de login some por completo e o aluno entra na conta.
    showAccount();
    // Entrou logado dentro do curso: reconsulta o acesso pago e reexibe
    // a lição (um assinante vê as lições pagas abrirem na hora).
    if (document.body.classList.contains('course-mode')) refreshCourseAccess();
  } catch (err) { $('login-msg').textContent = err.message; }
});

// Formas de pagamento: Pix manual sempre; Asaas Checkout quando o
// servidor estiver configurado. Nenhum dado de cartão/CPF é pedido
// ou guardado neste site.
// QR Codes Pix de verdade (BR Code / EMV), um por plano, gerados a partir
// da chave Borgex.sualoja@gmail.com com o valor certo e CRC16 válido.
// As imagens estão em assets/pix-1990.png e assets/pix-2990.png; o texto
// abaixo é o código "copia e cola" completo de cada QR Code.
const PIX_CODES = {
  single: '00020126460014br.gov.bcb.pix0124Borgex.sualoja@gmail.com520400005303986540519.905802BR5915LINGOUP IDIOMAS6009SAO PAULO62150511LINGOUP1990630494D6',
  all: '00020126460014br.gov.bcb.pix0124Borgex.sualoja@gmail.com520400005303986540529.905802BR5915LINGOUP IDIOMAS6009SAO PAULO62150511LINGOUP299063048902'
};
const PIX_QR = {
  single: { img: 'assets/pix-1990.png', label: 'R$ 19,90', desc: 'um curso', alt: 'QR Code Pix da LINGOUP IDIOMAS — R$ 19,90' },
  all: { img: 'assets/pix-2990.png', label: 'R$ 29,90', desc: 'todos os cursos', alt: 'QR Code Pix da LINGOUP IDIOMAS — R$ 29,90' }
};
// Mostra o QR Code do plano escolhido (o valor do QR muda com o plano).
function updatePixQr() {
  const plan = selectedPlan === 'all' ? 'all' : 'single';
  const qr = PIX_QR[plan];
  const img = $('pix-qr-img');
  if (img) { img.src = qr.img; img.alt = qr.alt; }
  const amt = $('pix-qr-amount');
  if (amt) amt.innerHTML = '<strong>' + qr.label + '</strong> — ' + qr.desc;
}
let paymentMethod = 'pix';
let paymentMethods = [];
let asaasConfigured = false;
// Curso/plano escolhidos pelo aluno ao tocar num curso ou num plano:
// ficam guardados aqui para o pagamento saber o que assinar.
let selectedCourseCode = '';
let selectedCourseName = '';
let selectedPlan = '';
// Pix manual fica sempre visível. O botão do Asaas só aparece quando o
// servidor confirma que ASAAS_API_KEY + ASAAS_WEBHOOK_TOKEN estão ligados.
function selectPaymentMethod(method) {
  paymentMethod = 'pix';
  const notes = paymentMethods.filter(m => m.id !== 'pix').map(m => m.note).filter(Boolean);
  $('payment-note').textContent = notes.join(' ');
  const asaasButton = $('confirm-asaas');
  if (asaasButton) asaasButton.classList.toggle('hidden', !asaasConfigured);
  const payOptions = $('pay-options');
  if (payOptions) payOptions.classList.toggle('hidden', !asaasConfigured);
  updateSelectedPlanBox();
}
async function loadPaymentMethods() {
  try {
    paymentMethods = await api('/api/payment-methods');
    asaasConfigured = paymentMethods.some(m => m.id === 'asaas' && m.status === 'active');
  } catch {
    paymentMethods = [];
    asaasConfigured = false;
  }
  selectPaymentMethod('pix');
  handleAsaasReturn();
}
// Cria o checkout no servidor e manda o aluno para a página segura do
// Asaas. O retorno ao site não confirma nada: quem libera é o webhook.
function readPayForm(prefix) {
  const p = prefix || 'pay';
  const nameEl = $(p + '-name');
  if (!nameEl) return null;
  const methodEl = document.querySelector('input[name="' + p + '-method"]:checked');
  return {
    customerData: {
      name: nameEl.value.trim(),
      email: $(p + '-email').value.trim(),
      cpfCnpj: $(p + '-cpf').value.trim(),
      phone: $(p + '-phone').value.trim(),
    },
    method: methodEl ? methodEl.value : 'pix',
  };
}
async function startAsaasCheckout(plan, courseCode, msgEl, button, useForm, formPrefix) {
  const msg = msgEl || $('selected-plan-msg');
  if (!token) {
    if (msg) msg.textContent = 'Crie uma conta e faça login primeiro para assinar.';
    showLogin();
    return;
  }
  if (plan === 'single' && !courseCode) {
    if (msg) msg.textContent = 'Escolha o idioma no campo do checkout para assinar.';
    return;
  }
  const form = useForm ? readPayForm(formPrefix) : null;
  if (form) {
    const c = form.customerData;
    if (c.name.length < 3 || !c.email.includes('@') || c.cpfCnpj.replace(/\D/g, '').length !== 11 || c.phone.replace(/\D/g, '').length < 10) {
      if (msg) msg.textContent = 'Preencha nome completo, e-mail, CPF e celular com DDD para pagar.';
      return;
    }
  }
  const originalText = button ? button.textContent : '';
  if (button) { button.disabled = true; button.textContent = 'Abrindo o pagamento seguro…'; }
  try {
    const result = await api('/api/asaas/checkout', {
      method: 'POST',
      body: JSON.stringify({
        plan,
        courseCode: courseCode || undefined,
        customerData: form ? form.customerData : undefined,
        method: form ? form.method : undefined,
      }),
    });
    if (!result.checkoutUrl) throw new Error('O Asaas não devolveu o link de pagamento.');
    window.location.href = result.checkoutUrl;
  } catch (err) {
    if (msg) msg.textContent = err.message;
    if (button) { button.disabled = false; button.textContent = originalText; }
  }
}
// Retorno do checkout (?pagamento=asaas-sucesso/cancelado/expirado):
// só avisa na tela. Sucesso no navegador não é confirmação financeira.
function handleAsaasReturn() {
  const result = new URLSearchParams(window.location.search).get('pagamento');
  if (!result || !result.startsWith('asaas-')) return;
  const note = $('payment-note');
  if (!note) return;
  if (result === 'asaas-sucesso') {
    note.textContent = 'Pagamento enviado pelo Asaas. Aguarde a confirmação e toque em “Já paguei — verificar liberação” abaixo.';
  } else if (result === 'asaas-cancelado') {
    note.textContent = 'Pagamento no Asaas cancelado. Você pode tentar de novo no checkout abaixo.';
  } else if (result === 'asaas-expirado') {
    note.textContent = 'O checkout do Asaas expirou. Gere um novo no checkout abaixo.';
  }
  const prices = $('prices');
  if (prices) prices.scrollIntoView({ behavior: 'smooth' });
}

// ---------- Pagamento some para quem já pagou ----------
// O que o aluno logado já tem liberado (GET /api/my-access): plano "all"
// (todos os 10 cursos) e os cursos do plano "single". A página inicial
// usa isso para NÃO mostrar o QR Code Pix de um curso/plano que o aluno
// já pagou: depois de liberado, o pagamento some e as aulas abrem.
let myAccess = { hasAll: false, courses: [] };
async function loadMyAccess() {
  myAccess = { hasAll: false, courses: [] };
  if (token) {
    try {
      const d = await api('/api/my-access');
      myAccess = { hasAll: !!d.hasAll, courses: Array.isArray(d.courses) ? d.courses : [] };
    } catch { /* sem acesso carregado: mostra o pagamento normal */ }
  }
  syncPaymentSection();
}
// O plano/curso escolhido no momento já está liberado para o aluno?
function accessCoversSelected() {
  if (!token) return false;
  if (myAccess.hasAll) return true;
  if (selectedPlan === 'single' && selectedCourseCode) return myAccess.courses.includes(selectedCourseCode);
  return false;
}
// Esconde o pagamento da página inicial para o que já foi pago: com o
// plano "all", some o QR Code e o quadro do plano por completo; com um
// curso só, some quando o curso escolhido é o que já foi pago. Visitante,
// aluno sem login e curso ainda não pago continuam vendo o pagamento.
function syncPaymentSection() {
  const pixBox = $('pix-box');
  const planBox = $('selected-plan-box');
  const note = $('access-note');
  const hideAllPay = !!(token && myAccess.hasAll);
  const covered = accessCoversSelected();
  if (pixBox) pixBox.classList.toggle('hidden', hideAllPay || covered);
  if (planBox) planBox.classList.toggle('hidden', hideAllPay || covered || !selectedPlan);
  if (note) {
    if (hideAllPay) {
      note.textContent = '✅ Você já tem acesso a todos os 10 cursos! É só escolher um curso e começar a estudar — sem pagar de novo.';
      note.classList.remove('hidden');
    } else if (covered) {
      note.textContent = '✅ Você já tem acesso a ' + (selectedCourseName || 'este curso') + '! É só entrar no curso e estudar — sem pagar de novo.';
      note.classList.remove('hidden');
    } else {
      note.textContent = '';
      note.classList.add('hidden');
    }
  }
}

// ---------- Plano escolhido → área de pagamento ----------
// Só os botões explícitos de assinar ("Quero um curso" / "Quero todos
// os cursos") rolam até a área de pagamento, já com o plano escolhido.
// Tocar no card de um curso abre o curso (handleCourseTap), nunca o
// pagamento.
function highlightPaymentArea() {
  const area = $('payment-methods');
  if (!area) return;
  scrollToLessonPart('payment-methods');
  area.classList.add('payment-highlight');
  setTimeout(() => area.classList.remove('payment-highlight'), 2600);
  document.querySelectorAll('[data-plan-card]').forEach(el => el.classList.toggle('selected', !!selectedPlan && el.dataset.planCard === selectedPlan));
}
function updateSelectedPlanBox() {
  const box = $('selected-plan-box');
  if (!box || !selectedPlan) { syncPaymentSection(); return; }
  updatePixQr();
  const methodLabel = 'Pix, cartão de crédito ou débito pelo Asaas';
  if (selectedPlan === 'all') {
    $('selected-plan-title').textContent = 'Você escolheu: Todos os cursos';
    $('selected-plan-text').textContent = 'Acesso completo aos 10 cursos — 8 idiomas, incluindo Inglês Kids e Espanhol Kids — R$ 29,90/mês. Pague por ' + methodLabel + ' abaixo.';
    $('enter-course-free').textContent = 'Ver os cursos';
  } else {
    $('selected-plan-title').textContent = 'Você escolheu: ' + (selectedCourseName || 'um curso');
    $('selected-plan-text').textContent = 'Acesso completo a ' + (selectedCourseName || 'este curso') + ' — R$ 19,90/mês. Pague por ' + methodLabel + ' abaixo.';
    $('enter-course-free').textContent = '▶ Entrar no curso — 1ª lição grátis';
  }
  const subscribeBtn = $('confirm-subscribe');
  if (subscribeBtn) subscribeBtn.textContent = 'Assinar';
  const asaasButton = $('confirm-asaas');
  if (asaasButton) asaasButton.classList.toggle('hidden', !asaasConfigured);
  // Quem já pagou este plano/curso não vê o quadro nem o QR Code.
  syncPaymentSection();
}
function scrollToPayment() {
  updateSelectedPlanBox();
  highlightPaymentArea();
}
function selectCourseAndScroll(code, name) {
  selectedCourseCode = code;
  selectedCourseName = name || '';
  selectedPlan = 'single';
  const radio = document.querySelector('input[name="pay-plan"][value="single"]');
  if (radio) radio.checked = true;
  syncPayCheckout();
  scrollToPayment();
}
function selectPlanAndScroll(plan) {
  selectedPlan = plan;
  const radio = document.querySelector('input[name="pay-plan"][value="' + plan + '"]');
  if (radio) radio.checked = true;
  syncPayCheckout();
  scrollToPayment();
}
function handleCourseTap(code, name) {
  // Tocar no card abre o curso (níveis e lições, 1ª lição grátis) para
  // qualquer pessoa — visitante, aluno sem assinatura ou assinante.
  // Pagamento só aparece na Lição 2 travada ou nos botões de assinar.
  // O curso tocado fica pré-selecionado no checkout, sem rolar até ele.
  selectedCourseCode = code;
  selectedCourseName = name || '';
  selectedPlan = 'single';
  const radio = document.querySelector('input[name="pay-plan"][value="single"]');
  if (radio) radio.checked = true;
  syncPayCheckout();
  openCourseInNewTab(code);
}
// Botões dos planos ("Quero um curso" / "Quero todos os cursos"):
// escolhem o plano e rolam para o pagamento — a assinatura só é feita
// no botão "Assinar" do quadro do plano escolhido, já com curso e
// forma de pagamento certos.
document.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => {
  const note = $('payment-note');
  if (note && note.textContent.startsWith('🎁 Presente:')) note.textContent = '';
  selectPlanAndScroll(b.dataset.plan);
}));
// Checkout estilo Mercado Livre: resumo, meios de pagamento,
// faturamento, total e botão grande de pagar.
function syncPayCheckout() {
  const planEl = document.querySelector('input[name="pay-plan"]:checked');
  const plan = planEl ? planEl.value : 'single';
  const total = $('pay-total');
  if (total) total.textContent = plan === 'all' ? 'R$ 29,90' : 'R$ 19,90';
  const wrap = $('pay-course-wrap');
  if (wrap) wrap.classList.toggle('hidden', plan === 'all');
  if (plan === 'single' && selectedCourseCode) {
    const select = $('pay-course');
    if (select) select.value = selectedCourseCode;
  }
}
document.querySelectorAll('input[name="pay-plan"]').forEach(el => el.addEventListener('change', syncPayCheckout));
const payFinalBtn = $('pay-final');
if (payFinalBtn) payFinalBtn.addEventListener('click', async () => {
  const planEl = document.querySelector('input[name="pay-plan"]:checked');
  const plan = planEl ? planEl.value : 'single';
  const select = $('pay-course');
  const courseCode = plan === 'single' ? (select ? select.value : selectedCourseCode) : null;
  await startAsaasCheckout(plan, courseCode, $('pix-pay-msg'), payFinalBtn, true);
});
syncPayCheckout();
// Pagar pelo Asaas no quadro do plano escolhido.
const confirmAsaasBtn = $('confirm-asaas');
if (confirmAsaasBtn) confirmAsaasBtn.addEventListener('click', async (event) => {
  if (accessCoversSelected()) {
    $('selected-plan-msg').textContent = 'Você já tem acesso a ' + (selectedPlan === 'all' ? 'todos os cursos' : (selectedCourseName || 'este curso')) + ' — é só entrar no curso e estudar.';
    return;
  }
  await startAsaasCheckout(selectedPlan, selectedCourseCode, $('selected-plan-msg'), event.currentTarget);
});
// Confirmar a assinatura no quadro do plano escolhido (Pix manual).
const confirmSubscribeBtn = $('confirm-subscribe');
if (confirmSubscribeBtn) confirmSubscribeBtn.addEventListener('click', async () => {
  const msg = $('selected-plan-msg');
  if (!token) { msg.textContent = 'Crie uma conta e faça login primeiro para assinar.'; showLogin(); return; }
  if (selectedPlan === 'single' && !selectedCourseCode) {
    msg.textContent = 'Escolha o idioma no campo do checkout para assinar.';
    $('courses').scrollIntoView({ behavior: 'smooth' });
    return;
  }
  // Quem já pagou este plano/curso não cria outra assinatura pendente.
  if (accessCoversSelected()) {
    msg.textContent = 'Você já tem acesso a ' + (selectedPlan === 'all' ? 'todos os cursos' : (selectedCourseName || 'este curso')) + ' — é só entrar no curso e estudar.';
    return;
  }
  try {
    const r = await api('/api/subscribe', { method: 'POST', body: JSON.stringify({ plan: selectedPlan, courseCode: selectedCourseCode || 'en', paymentMethod }) });
    msg.textContent = r.message + ' ' + (r.note || '') + (r.pixKey ? ' Chave Pix: ' + r.pixKey : '');
    loadCourses().catch(() => {});
  } catch (err) { msg.textContent = err.message; }
});
// Entrar no curso a partir do pagamento: a 1ª lição é grátis. Se o plano
// escolhido foi "todos os cursos", volta para a lista de cursos.
$('enter-course-free').addEventListener('click', () => {
  if (selectedPlan === 'all' || !selectedCourseCode) { $('courses').scrollIntoView({ behavior: 'smooth' }); return; }
  openCourseInNewTab(selectedCourseCode);
});

const copyPixBtn = $('copy-pix');
if (copyPixBtn) copyPixBtn.addEventListener('click', async () => {
  const key = $('pix-key').textContent.trim();
  try { await navigator.clipboard.writeText(key); } catch { const t = document.createElement('textarea'); t.value = key; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
  $('copy-msg').textContent = 'Chave Pix copiada: ' + key;
});
// Copia o código Pix completo (o mesmo do QR Code) para colar no banco.
const copyPixCodeBtn = $('copy-pix-code');
if (copyPixCodeBtn) copyPixCodeBtn.addEventListener('click', async () => {
  const plan = selectedPlan === 'all' ? 'all' : 'single';
  const code = PIX_CODES[plan];
  try { await navigator.clipboard.writeText(code); } catch { const t = document.createElement('textarea'); t.value = code; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
  $('copy-msg').textContent = 'Código Pix copiado (' + (plan === 'all' ? 'R$ 29,90 — todos os cursos' : 'R$ 19,90 — um curso') + '). Cole no aplicativo do seu banco.';
});
$('cta-start').addEventListener('click', () => { $('courses').scrollIntoView({ behavior: 'smooth' }); }); // visitante escolhe o curso e faz a 1ª lição grátis antes de criar conta
$('cta-prices').addEventListener('click', () => $('prices').scrollIntoView());

// ---------- Dê um idioma de presente ----------
// Honesto: ainda não existe código de presente automático. O botão só
// leva ao checkout que já existe, com o curso/plano pré-selecionado; a
// compra fica na conta de quem compra e a liberação para a pessoa
// presenteada é combinada com a escola pelo Instagram após o pagamento.
function giftReminder(what) {
  const note = $('payment-note');
  if (!note) return;
  if (accessCoversSelected()) {
    note.textContent = '🎁 Presente: você já tem acesso a ' + what + ' nesta conta, por isso o pagamento não aparece aqui. Para presentear outra pessoa, chame a escola no Instagram @lingoupidiomas antes de pagar, que ela orienta o melhor caminho.';
    return;
  }
  note.textContent = '🎁 Presente: ' + what + ' por 30 dias. Pague abaixo e, depois do pagamento, chame a escola no Instagram @lingoupidiomas informando o e-mail da compra e o curso escolhido, para liberar o acesso da pessoa presenteada.';
}
document.querySelectorAll('[data-gift-course]').forEach(b => b.addEventListener('click', () => {
  selectCourseAndScroll(b.dataset.giftCourse, b.dataset.giftName);
  giftReminder(b.dataset.giftName);
}));
document.querySelectorAll('[data-gift-plan]').forEach(b => b.addEventListener('click', () => {
  selectPlanAndScroll(b.dataset.giftPlan);
  giftReminder('todos os 10 cursos');
}));

// ---------- CTA fixo do celular: "Começar grátis" ----------
// Aparece ao rolar a página inicial (só no celular, pelo CSS) e leva
// aos cursos para a 1ª lição grátis. Some dentro do curso
// (course-mode), quando o checkout está na tela, com teclado/formulário
// em uso e com o Lingo Assistente aberto. Enquanto a
// página inicial está rolada, os botões flutuantes sobem
// (body.sticky-cta-space) para o CTA não cobrir nenhum deles.
(function setupStickyStartCta() {
  const cta = $('sticky-start-cta');
  if (!cta) return;
  function panelOpen(id) {
    const el = $(id);
    return !!(el && !el.classList.contains('hidden') && getComputedStyle(el).display !== 'none');
  }
  function formInUse() {
    const el = document.activeElement;
    return !!(el && el !== document.body && el.matches && el.matches('input, textarea, select, [contenteditable="true"]'));
  }
  function checkoutOnScreen() {
    const el = $('pix-box');
    if (!el || getComputedStyle(el).display === 'none') return false;
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight && r.height > 0;
  }
  function sync() {
    const inCourse = document.body.classList.contains('course-mode');
    const y = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const scrolled = y > 120;
    const show = scrolled && !inCourse && !checkoutOnScreen() && !formInUse()
      && !panelOpen('wa-panel');
    document.body.classList.toggle('sticky-cta-space', show);
    cta.classList.toggle('is-visible', show);
    cta.setAttribute('aria-hidden', show ? 'false' : 'true');
    cta.tabIndex = show ? 0 : -1;
  }
  let ticking = false;
  function queueSync() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; sync(); });
  }
  cta.addEventListener('click', () => { $('courses').scrollIntoView({ behavior: 'smooth' }); });
  window.addEventListener('scroll', queueSync, { passive: true });
  document.addEventListener('scroll', queueSync, { passive: true, capture: true });
  window.addEventListener('touchmove', queueSync, { passive: true });
  window.addEventListener('resize', queueSync);
  window.addEventListener('orientationchange', queueSync);
  document.addEventListener('focusin', queueSync);
  document.addEventListener('focusout', () => setTimeout(sync, 60));
  document.addEventListener('click', () => setTimeout(sync, 60), true);
  if ('MutationObserver' in window) {
    const observer = new MutationObserver(queueSync);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    ['wa-panel'].forEach(id => {
      const el = $(id);
      if (el) observer.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
    });
  }
  sync();
  setInterval(sync, 700);
})();
// Menu do topo: Início, Cursos, Nossa História, Depoimentos, Preços e
// Minha Conta. "Minha Conta" leva à conta de quem está logado, ou ao
// login de quem ainda não entrou. Cada toque fecha o menu no celular.
function closeNavMenu() {
  hideLogoutNotice();
  const nav = $('main-nav');
  if (nav) nav.classList.remove('open');
  const toggle = $('nav-toggle');
  if (toggle) toggle.setAttribute('aria-expanded', 'false');
}
$('nav-toggle').addEventListener('click', () => {
  closeAccountMenu();
  const nav = $('main-nav');
  const open = nav.classList.toggle('open');
  $('nav-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
});
$('nav-home').addEventListener('click', () => { closeNavMenu(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
$('nav-courses').addEventListener('click', () => { closeNavMenu(); $('courses').scrollIntoView(); });
$('nav-story').addEventListener('click', () => { closeNavMenu(); $('nossa-historia').scrollIntoView(); });
$('nav-testimonials').addEventListener('click', () => { closeNavMenu(); $('depoimentos').scrollIntoView(); });
$('nav-prices').addEventListener('click', () => { closeNavMenu(); $('prices').scrollIntoView(); });
$('nav-instagram').addEventListener('click', () => { closeNavMenu(); $('instagram').scrollIntoView(); });
$('nav-account').addEventListener('click', () => { closeNavMenu(); if (user) showAccount(); else showLogin(); });
$('nav-owner').addEventListener('click', () => {
  closeNavMenu();
  if (!user) { showLogin(); return; }
  showAccount();
  const panel = $('owner-panel');
  if (panel) panel.scrollIntoView();
});

// Botão "⋮" do topo: abre/fecha o menu da conta. Toque fora do menu
// ou Escape fecha; cada opção mostra só o seu painel e fecha o menu.
$('account-menu-btn').addEventListener('click', () => toggleAccountMenu());
document.querySelectorAll('#account-menu [data-panel]').forEach(b => b.addEventListener('click', () => showAccountPanel(b.dataset.panel)));
document.addEventListener('click', e => {
  const menu = $('account-menu');
  if (!menu || menu.classList.contains('hidden')) return;
  if (!e.target.closest('#account-menu') && !e.target.closest('#account-menu-btn')) closeAccountMenu();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeAccountMenu(); closeNavMenu(); }
});

// ---------- Depoimentos enviados pelos alunos ----------
// Os 6 depoimentos ilustrativos ficam no HTML, marcados "Ilustrativo".
// Os depoimentos de alunos de verdade vêm de GET /api/testimonials e
// aparecem acima deles, com a marca "Depoimento de aluno". O formulário
// só aparece para quem está logado; quem não está vê o convite ao login.
// Texto do aluno é escapado antes de ir para a página (sem HTML dele).
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function starsHTML(n) {
  return '★'.repeat(n) + '<span class="star-off">' + '★'.repeat(5 - n) + '</span>';
}
async function loadStudentTestimonials() {
  const box = $('student-testimonials');
  if (!box) return;
  try {
    const list = await api('/api/testimonials');
    if (!list.length) { box.innerHTML = ''; return; }
    box.innerHTML = list.map(t => `
      <article class="testimonial student-testimonial">
        <span class="testimonial-badge student">Depoimento de aluno</span>
        <div class="stars" aria-label="Avaliação: ${t.stars} de 5 estrelas">${starsHTML(t.stars)}</div>
        <blockquote>“${esc(t.text)}”</blockquote>
        <p class="testimonial-who"><b>${esc(t.name)}</b> · ${esc(t.course)}</p>
      </article>`).join('');
  } catch { box.innerHTML = ''; }
}
async function setupTestimonialForm() {
  const form = $('testimonial-form');
  const box = $('testimonial-form-box');
  const note = $('testimonial-login-note');
  if (!form || !box) return;
  // Cursos do formulário: os 10 cursos, vindos da API (8 idiomas, incluindo Inglês Kids e Espanhol Kids).
  try {
    const courses = await api('/api/courses');
    $('testimonial-course').innerHTML = courses.map(c => `<option value="${c.code}">${esc(c.name)}</option>`).join('');
  } catch {
    $('testimonial-course').innerHTML = [['en', 'Inglês'], ['es', 'Espanhol'], ['pt', 'Português'], ['fr', 'Francês'], ['uk', 'Ucraniano'], ['de', 'Alemão'], ['ar', 'Árabe'], ['ja', 'Japonês'], ['enk', 'Inglês Kids'], ['esk', 'Espanhol Kids']].map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  }
  const syncFormVisibility = () => {
    box.classList.toggle('hidden', !user);
    note.classList.toggle('hidden', !!user);
    if (user && $('testimonial-name') && !$('testimonial-name').value) $('testimonial-name').value = user.name || '';
  };
  syncFormVisibility();
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const msg = $('testimonial-msg');
    msg.textContent = '';
    try {
      const r = await api('/api/testimonials', { method: 'POST', body: JSON.stringify({ name: f.get('name'), courseCode: f.get('courseCode'), stars: Number(f.get('stars')), text: f.get('text') }) });
      msg.textContent = r.message || 'Depoimento enviado! Obrigado! 🙏';
      e.target.reset();
      if (user) $('testimonial-name').value = user.name || '';
      await loadStudentTestimonials();
      $('depoimentos').scrollIntoView();
    } catch (err) { msg.textContent = err.message; }
  });
  // Guarda a sincronização para ser chamada quando o login mudar.
  setupTestimonialForm.sync = syncFormVisibility;
}

// Contador de visitas: conta esta visita uma vez por sessão e mostra
// o total no canto inferior esquerdo — "1 pessoa já entrou no site"
// quando for 1, "N pessoas já entraram no site" nos demais casos.
// Se o contador falhar, a página continua normal — só não mostra o número.
async function recordVisit() {
  try {
    if (!sessionStorage.getItem('lingoup_visit_counted')) {
      await api('/api/visit', { method: 'POST' });
      sessionStorage.setItem('lingoup_visit_counted', '1');
    }
    const d = await api('/api/visits');
    const total = Number(d.visits || 0);
    $('visit-count').textContent = total.toLocaleString('pt-BR');
    $('visit-count-label').textContent = total === 1 ? 'pessoa já entrou no site' : 'pessoas já entraram no site';
    $('visit-counter').classList.remove('hidden');
  } catch (e) { /* contador indisponível: não mostra o número */ }
}
recordVisit();
// Link de recuperação de senha (?reset_token=...): abre direto a tela
// de criar nova senha.
const resetTokenParam = new URLSearchParams(window.location.search).get('reset_token');
if (resetTokenParam) showResetPassword(resetTokenParam);
// Se o aluno já estiver logado quando o dono liberar o acesso, a
// notificação aparece em até 1 minuto, sem precisar recarregar a página.
setInterval(checkAccessNotifications, 60 * 1000);

// Botão voltar ao topo: aparece ao rolar para baixo.
const backBtn = $('back-to-top');
window.addEventListener('scroll', () => backBtn.classList.toggle('visible', window.scrollY > 400), { passive: true });
backBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// Estado inicial: quem já está logado entra direto na conta (sem tela
// de login nem de cadastro); quem não está vê o cadastro primeiro.
refreshUserArea();
if (user && token) showAccount(); else { $('account').classList.add('hidden'); $('auth').classList.remove('hidden'); }
loadPaymentMethods();
loadMyAccess();
loadCertificates();
loadStudentTestimonials();
setupTestimonialForm();
loadCourses().then(() => {
  // Link direto do curso (?course=en): abre o curso na hora, usado pela
  // nova aba que abre quando o aluno escolhe um curso na conta.
  // ?lesson=N (do botão "Continuar" do perfil) já abre direto na lição.
  const params = new URLSearchParams(location.search);
  const code = params.get('course');
  const lesson = Number(params.get('lesson'));
  if (code) openCourse(code).then(() => {
    if (lesson >= 1 && lesson <= 30) {
      if (typeof openLessonGlobal === 'function') openLessonGlobal(lesson);
      const area = document.getElementById('lesson-area');
      if (area) area.scrollIntoView();
    }
  }).catch(err => { $('course-detail').innerHTML = '<p>' + err.message + '</p>'; });
}).catch(err => { $('course-list').innerHTML = '<p>' + err.message + '</p>'; });

// ---------- Lingo Assistente da escola (chat dentro do site) ----------
// Não é WhatsApp: não usa telefone e não fala com uma pessoa real.
// É o chat do Lingo Assistente DENTRO do site, que fala
// com o Lingo Assistente da escola pelo MESMO endpoint do chat com o
// professor (POST /api/chat), já existente no servidor. Se o visitante
// está com um curso aberto (inclusive na nova aba do curso), a conversa
// usa o professor daquele idioma; sem curso aberto, usa o curso de
// português (Ana) como assistente geral da escola, em português.
let waMessages = [];
let waBusy = false;
let waGreeted = false;
let waLang = null; // idioma escolhido para conversar com o Lingo
const WA_LANGS = [
  { code:'en',  flag:'🇺🇸', name:'Inglês',        speech:'en-US', hello:'Hello! 👋 I am Lingo, your friend at LINGOUP IDIOMAS. Let’s talk in English! How are you today?', help:'(Se travar, pode escrever em português que eu te ajudo. Toque em 🔊 para ouvir minha frase.)' },
  { code:'es',  flag:'🇪🇸', name:'Espanhol',      speech:'es-ES', hello:'¡Hola! 👋 Soy Lingo, tu amigo de LINGOUP IDIOMAS. ¡Vamos a hablar en español! ¿Cómo estás hoy?', help:'(Se travar, pode escrever em português que eu te ajudo. Toque em 🔊 para ouvir minha frase.)' },
  { code:'pt',  flag:'🇧🇷', name:'Português',     speech:'pt-BR', hello:'Olá! 👋 Eu sou o Lingo, seu amigo da LINGOUP IDIOMAS. Vamos conversar em português! Como você está hoje?', help:'(Toque em 🔊 para ouvir minha frase.)' },
  { code:'fr',  flag:'🇫🇷', name:'Francês',       speech:'fr-FR', hello:'Bonjour ! 👋 Je suis Lingo, ton ami de LINGOUP IDIOMAS. Parlons en français ! Comment vas-tu aujourd’hui ?', help:'(Se travar, pode escrever em português que eu te ajudo. Toque em 🔊 para ouvir minha frase.)' },
  { code:'uk',  flag:'🇺🇦', name:'Ucraniano',     speech:'uk-UA', hello:'Привіт! 👋 Я Лінго, твій друг із LINGOUP IDIOMAS. Поговорімо українською! Як справи сьогодні?', help:'(Se travar, pode escrever em português que eu te ajudo. Toque em 🔊 para ouvir minha frase.)' },
  { code:'de',  flag:'🇩🇪', name:'Alemão',        speech:'de-DE', hello:'Hallo! 👋 Ich bin Lingo, dein Freund von LINGOUP IDIOMAS. Sprechen wir Deutsch! Wie geht es dir heute?', help:'(Se travar, pode escrever em português que eu te ajudo. Toque em 🔊 para ouvir minha frase.)' },
  { code:'ar',  flag:'🇸🇦', name:'Árabe',         speech:'ar-SA', hello:'مرحبًا! 👋 أنا لينغو، صديقك في LINGOUP IDIOMAS. لنتحدث بالعربية! كيف حالك اليوم؟', help:'(Se travar, pode escrever em português que eu te ajudo. Toque em 🔊 para ouvir minha frase.)' },
  { code:'ja',  flag:'🇯🇵', name:'Japonês',       speech:'ja-JP', hello:'こんにちは！👋 LINGOUP IDIOMASのリンゴだよ。日本語で話そう！今日は元気？', help:'(Se travar, pode escrever em português que eu te ajudo. Toque em 🔊 para ouvir minha frase.)' },
  { code:'enk', flag:'🇺🇸', name:'Inglês Kids',   speech:'en-US', hello:'Hello, friend! 👋 I am Lingo! Let’s play and talk in English! 🎮 What is your name?', help:'(Para crianças de 3 a 10 anos. Se travar, pode escrever em português. Toque em 🔊 para ouvir.)' },
  { code:'esk', flag:'🇪🇸', name:'Espanhol Kids', speech:'es-ES', hello:'¡Hola, amigo! 👋 ¡Soy Lingo! ¡Vamos a jugar y hablar en español! 🎮 ¿Cómo te llamas?', help:'(Para crianças de 3 a 10 anos. Se travar, pode escrever em português. Toque em 🔊 para ouvir.)' },
];
function waLangInfo(){ return WA_LANGS.find(l => l.code === waLang) || null; }
function waShowLangPicker(){
  const box = $('wa-box'); if (!box) return;
  const wrap = document.createElement('div');
  wrap.className = 'wa-lang-picker';
  wrap.innerHTML = '<p class="wa-lang-title">🌍 Em qual idioma você quer conversar comigo?</p>';
  const grid = document.createElement('div'); grid.className = 'wa-lang-grid';
  WA_LANGS.forEach(l => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'wa-lang-btn' + (waLang === l.code ? ' active' : '');
    b.textContent = l.flag + ' ' + l.name;
    b.addEventListener('click', () => waChooseLang(l.code));
    grid.appendChild(b);
  });
  wrap.appendChild(grid);
  box.appendChild(wrap);
  box.scrollTop = box.scrollHeight;
}
function waChooseLang(code){
  waLang = code;
  const info = waLangInfo(); if (!info) return;
  document.querySelectorAll('.wa-lang-picker').forEach(el => el.remove());
  const sub = document.querySelector('.wa-online');
  if (sub) sub.textContent = 'Online • conversando em ' + info.name + ' ' + info.flag;
  const input = $('wa-input');
  if (input) input.placeholder = 'Converse com o Lingo em ' + info.name + '...';
  waMessages.push({ role:'char', text: info.hello });
  waAddMessage('char', info.hello, info.help, null);
  if (input) input.focus();
}
function waCourseCode() { return waLang || ((typeof currentCourse !== 'undefined' && currentCourse) ? currentCourse.code : 'pt'); }
function waAddMessage(role, text, translation, correction) {
  const box = $('wa-box');
  if (!box) return null;
  const msg = document.createElement('div');
  msg.className = 'wa-msg ' + (role === 'user' ? 'wa-user' : 'wa-ai');
  const who = document.createElement('strong');
  who.textContent = role === 'user' ? 'Você' : 'Lingo 🤖';
  const body = document.createElement('div');
  body.textContent = text;
  msg.appendChild(who);
  msg.appendChild(body);
  if (translation) {
    const tr = document.createElement('div');
    tr.className = 'wa-translation';
    tr.textContent = translation;
    msg.appendChild(tr);
  }
  if (correction) {
    const corr = document.createElement('div');
    corr.className = 'chat-correction';
    corr.textContent = '✏️ Correção: ' + correction;
    msg.appendChild(corr);
  }
  if (role !== 'user' && waLangInfo()) {
    const sb = document.createElement('button');
    sb.type = 'button'; sb.className = 'wa-speak-btn'; sb.textContent = '🔊 Ouvir';
    sb.setAttribute('aria-label', 'Ouvir a frase do Lingo');
    const speechLang = waLangInfo().speech;
    sb.addEventListener('click', () => speak(text, speechLang));
    msg.appendChild(sb);
  }
  const time = document.createElement('span');
  time.className = 'wa-time';
  time.textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  msg.appendChild(time);
  box.appendChild(msg);
  box.scrollTop = box.scrollHeight;
  return msg;
}
function waShowTyping() {
  const box = $('wa-box');
  if (!box) return null;
  const el = document.createElement('div');
  el.className = 'wa-msg wa-ai wa-typing';
  el.id = 'wa-typing';
  el.setAttribute('aria-label', 'Lingo Assistente está digitando');
  el.innerHTML = '<span class="wa-dot"></span><span class="wa-dot"></span><span class="wa-dot"></span>';
  box.appendChild(el);
  box.scrollTop = box.scrollHeight;
  return el;
}
function waFaq(text) {
  const t = String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/preco|preço|custa|valor|quanto|19,90|19.90|29,90|29.90|mensal/.test(t)) {
    return 'Os preços são: R$ 19,90/mês para um curso (um idioma à sua escolha) ou R$ 29,90/mês para todos os 10 cursos (8 idiomas, incluindo Inglês Kids e Espanhol Kids). O pagamento é no checkout do site: Pix, cartão de crédito ou cartão de débito pelo Asaas, no botão Pagar e finalizar (o cartão é digitado na página segura do Asaas)' + '. E a 1ª lição de cada curso é grátis, para experimentar antes de assinar. 🙂';
  }
  if (/pix|pagamento|pagar|cartao|debito|credito/.test(t)) {
    return 'O pagamento é feito no checkout do site, na área de pagamento: Pix, cartão de crédito ou cartão de débito pelo Asaas, no botão Pagar e finalizar. Os dados do cartão são digitados só na página segura do Asaas' + '. Crie sua conta ou faça login antes de pagar; depois, toque em “Já paguei — verificar liberação” e guarde o comprovante. No Pix manual, a escola confere e libera o acesso. 🙂';
  }
  if (/certificado/.test(t)) {
    return 'Sim! 🎓 Ao concluir as 30 lições do curso e passar na prova do Avançado (14 de 20 acertos), você recebe o certificado — um certificado único que lista todos os cursos que você já concluiu, com data e código de verificação.';
  }
  if (/gratis|primeira licao|experimentar|teste|comecar|como comeco/.test(t)) {
    return 'A 1ª lição de cada curso é grátis! 🎉 É só escolher o idioma na seção Cursos e começar — sem pagar nada e sem cartão. Para continuar da lição 2, crie sua conta grátis e assine: R$ 19,90/mês um curso ou R$ 29,90/mês todos os cursos, por Pix manual' + (asaasConfigured ? ' ou Pix/cartão pelo Asaas' : '') + '.';
  }
  if (/idioma|curso|quais|lingua/.test(t)) {
    return 'São 8 idiomas em 10 cursos: inglês, espanhol, português, francês, ucraniano, alemão, árabe e japonês, mais Inglês Kids e Espanhol Kids para crianças de 3 a 10 anos. Cada curso vai do zero ao avançado, com 15 módulos e 30 lições, e um professor para conversar em cada idioma. 🌍';
  }
  if (/como funciona|horario|estudar|aula/.test(t)) {
    return 'Você estuda no seu ritmo, 100% online: 30 lições por curso, do Iniciante ao Avançado, com frases, pronúncia, leitura, música do país e conversa com o professor. No final, prova e certificado. 📚';
  }
  return null;
}
async function waReply(studentText) {
  // Perguntas sobre a ESCOLA (preço, Pix, certificado, lição grátis):
  // no modo guiado o endpoint responderia com uma frase da lição, e não
  // com o preço — então o Lingo Assistente responde direto, com os dados reais
  // do site, sem fingir que entendeu texto livre. Perguntas de idioma
  // vão para o endpoint /api/chat, como a conversa com o professor.
  const faq = waFaq(studentText);
  if (faq) {
    waMessages.push({ role: 'char', text: faq });
    waAddMessage('char', faq, '', null);
    return;
  }
  if (!waLang) {
    waAddMessage('char', 'Antes de começarmos, escolha o idioma da nossa conversa 👇 (você pode trocar depois no botão 🌍 do topo)', '', null);
    waShowLangPicker();
    return;
  }
  const typing = waShowTyping();
  try {
    const out = await api('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ courseCode: waCourseCode(), message: studentText, history: waMessages.slice(-10) }),
    });
    if (typing) typing.remove();
    waMessages.push({ role: 'char', text: out.reply });
    // Tradução só aparece quando é diferente da resposta (no curso de
    // português, tradução e resposta são o mesmo texto em português).
    const translation = (out.translation && out.translation !== out.reply) ? out.translation : '';
    waAddMessage('char', out.reply, translation, out.correction || null);
    const note = $('wa-mode-note');
    if (note) {
      if (out.mode === 'guided') {
        note.textContent = '💬 ' + (out.note || 'O Lingo responde com frases das lições do idioma escolhido e te desafia a continuar.');
        note.classList.remove('hidden');
      } else {
        note.textContent = '💬 Conversa aberta ativa: o Lingo responde livremente no idioma escolhido e corrige seus erros com gentileza.';
        note.classList.remove('hidden');
      }
    }
  } catch (err) {
    if (typing) typing.remove();
    waAddMessage('char', '⚠️ Não consegui falar com o servidor agora. Tente de novo em alguns segundos.', '', null);
  }
}
async function waSendText(text) {
  text = (text || '').trim();
  if (!text || waBusy) return;
  waBusy = true;
  waMessages.push({ role: 'user', text });
  waAddMessage('user', text, '', null);
  await waReply(text);
  waBusy = false;
}
function waToggle(open) {
  const panel = $('wa-panel');
  const willOpen = typeof open === 'boolean' ? open : panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !willOpen);
  const fab = $('wa-fab');
  if (fab) fab.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  if (willOpen && !waGreeted) {
    waGreeted = true;
    waAddMessage('char', 'Olá! 👋 Eu sou o Lingo, o mascote da LINGOUP IDIOMAS! Posso conversar com você em vários idiomas, ensinar frases, corrigir com carinho e também falar dos cursos, preços e da 1ª lição grátis.', '', null);
    waShowLangPicker();
  }
  if (willOpen) { const input = $('wa-input'); if (input) input.focus(); }
}
$('wa-fab').addEventListener('click', () => waToggle());
$('wa-close').addEventListener('click', () => waToggle(false));
const waLangBtn = $('wa-lang-change');
if (waLangBtn) waLangBtn.addEventListener('click', () => { waShowLangPicker(); });
document.querySelectorAll('[data-wa-question]').forEach(chip => {
  chip.addEventListener('click', () => waSendText(chip.getAttribute('data-wa-question')));
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('wa-panel').classList.contains('hidden')) waToggle(false);
});
$('wa-form').addEventListener('submit', e => {
  e.preventDefault();
  const input = $('wa-input');
  const text = input.value;
  input.value = '';
  waSendText(text);
});


// ---------- Certificado em PDF (download de verdade) ----------
// Baixa o PDF gerado no servidor (GET /api/certificates/:courseCode/pdf).
// O arquivo é um PDF válido e baixa de verdade no celular e no computador,
// sem depender do "Imprimir" do navegador.
function certificatePdfButton(courseCode, label) {
  return '<button class="btn primary" onclick="downloadCertificatePdf(\'' + courseCode + '\')">' + (label || 'Baixar certificado em PDF') + '</button>';
}

function certificatePdfButtons(certs) {
  return (certs || []).map(function (c) {
    return certificatePdfButton(c.course_code, 'Baixar PDF — ' + (c.course || String(c.course_code).toUpperCase()));
  }).join(' ');
}

async function downloadCertificatePdf(courseCode) {
  try {
    const res = await fetch('/api/certificates/' + encodeURIComponent(courseCode) + '/pdf', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    if (!res.ok) {
      let msg = 'Não foi possível baixar o certificado em PDF.';
      try {
        const data = await res.json();
        if (data && data.error) msg = data.error;
      } catch (e) {}
      alert(msg);
      return;
    }
    const blob = await res.blob();
    if (!blob || blob.type !== 'application/pdf' || blob.size < 100) {
      alert('O arquivo baixado não é um PDF válido. Tente novamente.');
      return;
    }
    const disp = res.headers.get('Content-Disposition') || '';
    const m = /filename="?([^";]+)"?/.exec(disp);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (m && m[1]) || ('certificado-lingoup-' + String(courseCode).toLowerCase() + '.pdf');
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  } catch (err) {
    alert('Não foi possível baixar o certificado em PDF. Tente novamente.');
  }
}

// ---------- Rolar até uma parte da lição ----------
// Ao tocar numa lição, a página rola até a área da lição e o menu da lição leva a cada parte (frases, diálogo, treino, videochamada, leitura e música). A rolagem suave nem sempre se completa no celular, então confere depois de 700 ms e, se a página não chegou, rola de uma vez. O desconto de 76px deixa o título da parte abaixo da barra fixa do topo.
function scrollToLessonPart(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const y = Math.max(0, Math.min(el.getBoundingClientRect().top + window.scrollY - 76, max));
  window.scrollTo({ top: y, behavior: 'smooth' });
  setTimeout(() => { if (Math.abs(window.scrollY - y) > 140) window.scrollTo(0, y); }, 700);
}



// ---------- Jogos Kids (Inglês Kids e Espanhol Kids) ----------
// Três jogos simples para crianças de 3 a 10 anos aprenderem brincando:
// memória de palavras, quiz com emojis e completar a palavra. Feedback
// alegre com estrelas, sem punição: errar só mostra a resposta certa com
// carinho e a criança tenta de novo. A pronúncia usa a voz do navegador
// (speak), no idioma do curso.
const KIDS_WORDS = {
  enk: [
    { emoji: '🍎', word: 'apple', pt: 'maçã' }, { emoji: '🍌', word: 'banana', pt: 'banana' },
    { emoji: '🐶', word: 'dog', pt: 'cachorro' }, { emoji: '🐱', word: 'cat', pt: 'gato' },
    { emoji: '🐦', word: 'bird', pt: 'pássaro' }, { emoji: '🐟', word: 'fish', pt: 'peixe' },
    { emoji: '🔴', word: 'red', pt: 'vermelho' }, { emoji: '🔵', word: 'blue', pt: 'azul' },
    { emoji: '🟢', word: 'green', pt: 'verde' }, { emoji: '☀️', word: 'sun', pt: 'sol' },
    { emoji: '🌙', word: 'moon', pt: 'lua' }, { emoji: '🏠', word: 'house', pt: 'casa' },
    { emoji: '🚗', word: 'car', pt: 'carro' }, { emoji: '⚽', word: 'ball', pt: 'bola' },
    { emoji: '👩', word: 'mom', pt: 'mamãe' }, { emoji: '👨', word: 'dad', pt: 'papai' },
    { emoji: '1️⃣', word: 'one', pt: 'um' }, { emoji: '2️⃣', word: 'two', pt: 'dois' },
    { emoji: '3️⃣', word: 'three', pt: 'três' }, { emoji: '🍓', word: 'strawberry', pt: 'morango' }
  ],
  esk: [
    { emoji: '🍎', word: 'manzana', pt: 'maçã' }, { emoji: '🍌', word: 'plátano', pt: 'banana' },
    { emoji: '🐶', word: 'perro', pt: 'cachorro' }, { emoji: '🐱', word: 'gato', pt: 'gato' },
    { emoji: '🐦', word: 'pájaro', pt: 'pássaro' }, { emoji: '🐟', word: 'pez', pt: 'peixe' },
    { emoji: '🔴', word: 'rojo', pt: 'vermelho' }, { emoji: '🔵', word: 'azul', pt: 'azul' },
    { emoji: '🟢', word: 'verde', pt: 'verde' }, { emoji: '☀️', word: 'sol', pt: 'sol' },
    { emoji: '🌙', word: 'luna', pt: 'lua' }, { emoji: '🏠', word: 'casa', pt: 'casa' },
    { emoji: '🚗', word: 'coche', pt: 'carro' }, { emoji: '⚽', word: 'pelota', pt: 'bola' },
    { emoji: '👩', word: 'mamá', pt: 'mamãe' }, { emoji: '👨', word: 'papá', pt: 'papai' },
    { emoji: '1️⃣', word: 'uno', pt: 'um' }, { emoji: '2️⃣', word: 'dos', pt: 'dois' },
    { emoji: '3️⃣', word: 'tres', pt: 'três' }, { emoji: '🍓', word: 'fresa', pt: 'morango' }
  ]
};
let kidsGame = null; // estado do jogo aberto: { code, type, stars, ... }
function kidsShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function kidsSpeak(word) {
  if (currentCourse) speak(word, currentCourse.lang, currentCourse.characterGender);
}
function renderKidsGames(c) {
  const box = document.getElementById('kids-games');
  if (!box) return;
  const langName = c.code === 'esk' ? 'espanhol' : 'inglês';
  box.innerHTML = `
    <h3>🎮 Jogos para aprender ${langName} brincando</h3>
    <p class="muted">Toque num jogo e divirta-se! Acertando, você ganha estrelas ⭐</p>
    <div class="kids-games-menu">
      <button type="button" class="kids-game-btn" onclick="startKidsMemory()">🃏<span>Memória de palavras</span></button>
      <button type="button" class="kids-game-btn" onclick="startKidsQuiz()">🍎<span>Quiz com desenhos</span></button>
      <button type="button" class="kids-game-btn" onclick="startKidsComplete()">🔤<span>Complete a palavra</span></button>
    </div>
    <div id="kids-game-area"></div>`;
}
function kidsStarsHTML(n) { return `<p class="kids-stars" aria-label="${n} estrelas">${'⭐'.repeat(n) || '☆'}</p>`; }
function kidsWords() { return KIDS_WORDS[currentCourse && currentCourse.code] || KIDS_WORDS.enk; }

// Jogo 1: memória — virar cartas e combinar desenho com palavra.
function startKidsMemory() {
  const pairs = kidsShuffle(kidsWords()).slice(0, 6);
  const cards = kidsShuffle(pairs.flatMap((w, i) => [
    { pair: i, label: w.emoji, word: w.word, kind: 'emoji' },
    { pair: i, label: w.word, word: w.word, kind: 'word' }
  ]));
  kidsGame = { type: 'memory', cards, open: [], matched: new Set(), stars: 0, lock: false };
  drawKidsMemory('Vire duas cartas e ache o par: desenho + palavra! 🃏');
}
function drawKidsMemory(msg) {
  const area = document.getElementById('kids-game-area');
  if (!area || !kidsGame) return;
  const g = kidsGame;
  area.innerHTML = `
    <div class="kids-game-box">
      <h4>🃏 Memória de palavras</h4>
      ${kidsStarsHTML(g.stars)}
      <p class="kids-game-msg">${msg}</p>
      <div class="kids-memory-grid">
        ${g.cards.map((card, i) => {
          const done = g.matched.has(card.pair);
          const open = done || g.open.includes(i);
          return `<button type="button" class="kids-memory-card${open ? ' open' : ''}${done ? ' done' : ''}${card.kind === 'word' ? ' word' : ''}" onclick="flipKidsCard(${i})" ${done ? 'disabled' : ''} aria-label="${open ? card.label : 'Carta virada'}">${open ? card.label : '❓'}</button>`;
        }).join('')}
      </div>
      <p><button type="button" class="btn outline" onclick="startKidsMemory()">🔄 Jogar de novo</button></p>
    </div>`;
}
function flipKidsCard(i) {
  const g = kidsGame;
  if (!g || g.lock || g.open.includes(i) || g.matched.has(g.cards[i].pair)) return;
  g.open.push(i);
  if (g.open.length < 2) { drawKidsMemory('Agora ache o par dessa carta! 👀'); return; }
  const [a, b] = g.open.map(x => g.cards[x]);
  if (a.pair === b.pair) {
    g.matched.add(a.pair); g.open = []; g.stars++;
    kidsSpeak(a.word);
    if (g.matched.size === 6) drawKidsMemory(`🎉 Parabéns! Você achou todos os pares e ganhou ${g.stars} estrelas!`);
    else drawKidsMemory(`🎉 Isso! "${a.word}" — muito bem! Continue!`);
  } else {
    g.lock = true;
    drawKidsMemory('Quase! Olhe bem e tente de novo 💪');
    setTimeout(() => { g.open = []; g.lock = false; drawKidsMemory('Vire duas cartas e ache o par! 🃏'); }, 1100);
  }
}

// Jogo 2: quiz com desenhos — "Como se diz 🍎?"
function startKidsQuiz() {
  kidsGame = { type: 'quiz', round: 0, stars: 0, total: 5, answered: false };
  nextKidsQuiz();
}
function nextKidsQuiz() {
  const g = kidsGame;
  const words = kidsWords();
  const answer = words[Math.floor(Math.random() * words.length)];
  const options = kidsShuffle([answer, ...kidsShuffle(words.filter(w => w.word !== answer.word)).slice(0, 2)]);
  g.answer = answer; g.options = options; g.answered = false;
  drawKidsQuiz(`Como se diz ${answer.emoji} (${answer.pt})?`);
}
function drawKidsQuiz(msg) {
  const area = document.getElementById('kids-game-area');
  if (!area || !kidsGame) return;
  const g = kidsGame;
  area.innerHTML = `
    <div class="kids-game-box">
      <h4>🍎 Quiz com desenhos <span class="muted">(${g.round + 1} de ${g.total})</span></h4>
      ${kidsStarsHTML(g.stars)}
      <p class="kids-quiz-emoji">${g.answer.emoji}</p>
      <p class="kids-game-msg">${msg}</p>
      <div class="kids-options">
        ${g.options.map(o => `<button type="button" class="kids-option" onclick="answerKidsQuiz('${o.word}')" ${g.answered ? 'disabled' : ''}>${o.word}</button>`).join('')}
      </div>
      ${g.answered ? `<p><button type="button" class="btn primary" onclick="advanceKidsQuiz()">${g.round + 1 >= g.total ? 'Ver minhas estrelas ⭐' : 'Próxima ➡️'}</button></p>` : ''}
    </div>`;
}
function answerKidsQuiz(word) {
  const g = kidsGame;
  if (!g || g.answered) return;
  g.answered = true;
  kidsSpeak(g.answer.word);
  if (word === g.answer.word) { g.stars++; drawKidsQuiz(`🎉 Acertou! ${g.answer.emoji} é "${g.answer.word}"!`); }
  else drawKidsQuiz(`Boa tentativa! ${g.answer.emoji} é "${g.answer.word}". Você consegue na próxima! 💪`);
}
function advanceKidsQuiz() {
  const g = kidsGame;
  if (!g) return;
  g.round++;
  if (g.round >= g.total) {
    const area = document.getElementById('kids-game-area');
    if (area) area.innerHTML = `
      <div class="kids-game-box">
        <h4>🍎 Quiz com desenhos</h4>
        ${kidsStarsHTML(g.stars)}
        <p class="kids-game-msg">🎉 Fim do jogo! Você ganhou ${g.stars} de ${g.total} estrelas. Muito bem!</p>
        <p><button type="button" class="btn primary" onclick="startKidsQuiz()">🔄 Jogar de novo</button></p>
      </div>`;
  } else nextKidsQuiz();
}

// Jogo 3: complete a palavra — falta uma letra.
function startKidsComplete() {
  kidsGame = { type: 'complete', round: 0, stars: 0, total: 5, answered: false };
  nextKidsComplete();
}
function nextKidsComplete() {
  const g = kidsGame;
  const words = kidsWords().filter(w => w.word.replace(/[^a-záéíóúñ]/gi, '').length >= 3);
  const answer = words[Math.floor(Math.random() * words.length)];
  const plain = answer.word;
  const pos = 1 + Math.floor(Math.random() * (plain.length - 1));
  const missing = plain[pos];
  const alphabet = 'abcdefghijklmnopqrstuvwxyzáéíóúñ';
  const wrong = kidsShuffle(alphabet.split('').filter(ch => ch !== missing.toLowerCase())).slice(0, 2);
  g.answer = answer; g.pos = pos; g.missing = missing;
  g.options = kidsShuffle([missing, ...wrong]); g.answered = false;
  drawKidsComplete(`Qual letra falta? ${answer.emoji} (${answer.pt})`);
}
function drawKidsComplete(msg) {
  const area = document.getElementById('kids-game-area');
  if (!area || !kidsGame) return;
  const g = kidsGame;
  const shown = g.answer.word.split('').map((ch, i) => i === g.pos ? (g.answered ? `<span class="kids-letter right">${ch}</span>` : '<span class="kids-letter blank">_</span>') : `<span class="kids-letter">${ch}</span>`).join('');
  area.innerHTML = `
    <div class="kids-game-box">
      <h4>🔤 Complete a palavra <span class="muted">(${g.round + 1} de ${g.total})</span></h4>
      ${kidsStarsHTML(g.stars)}
      <p class="kids-quiz-emoji">${g.answer.emoji}</p>
      <p class="kids-word-slots">${shown}</p>
      <p class="kids-game-msg">${msg}</p>
      <div class="kids-options">
        ${g.options.map(o => `<button type="button" class="kids-option letter" onclick="answerKidsComplete('${o}')" ${g.answered ? 'disabled' : ''}>${o}</button>`).join('')}
      </div>
      <p><button type="button" class="btn outline" onclick="kidsSpeak('${g.answer.word}')">🔊 Ouvir a palavra</button></p>
      ${g.answered ? `<p><button type="button" class="btn primary" onclick="advanceKidsComplete()">${g.round + 1 >= g.total ? 'Ver minhas estrelas ⭐' : 'Próxima ➡️'}</button></p>` : ''}
    </div>`;
}
function answerKidsComplete(letter) {
  const g = kidsGame;
  if (!g || g.answered) return;
  g.answered = true;
  kidsSpeak(g.answer.word);
  if (letter.toLowerCase() === g.missing.toLowerCase()) { g.stars++; drawKidsComplete(`🎉 Acertou! A palavra é "${g.answer.word}"!`); }
  else drawKidsComplete(`Boa tentativa! A letra era "${g.missing}" — palavra "${g.answer.word}". 💪`);
}
function advanceKidsComplete() {
  const g = kidsGame;
  if (!g) return;
  g.round++;
  if (g.round >= g.total) {
    const area = document.getElementById('kids-game-area');
    if (area) area.innerHTML = `
      <div class="kids-game-box">
        <h4>🔤 Complete a palavra</h4>
        ${kidsStarsHTML(g.stars)}
        <p class="kids-game-msg">🎉 Fim do jogo! Você ganhou ${g.stars} de ${g.total} estrelas. Muito bem!</p>
        <p><button type="button" class="btn primary" onclick="startKidsComplete()">🔄 Jogar de novo</button></p>
      </div>`;
  } else nextKidsComplete();
}

// ---------- Treino rápido (lições curtas, adultos e Kids) ----------
// Exercícios curtos de tocar/ouvir/montar, com barra de progresso e XP.
// Sem assinatura: 1 treino grátis de amostra por curso; depois, o botão
// leva ao checkout existente. Com assinatura: treino liberado.
const QT_DATA = {
  en: [['👋','hello','olá','Hello, I am learning English','Olá, estou aprendendo inglês'],['🙏','thank you','obrigado','Thank you very much','Muito obrigado'],['💧','water','água','I drink water','Eu bebo água'],['🏠','house','casa','This is my house','Esta é minha casa'],['🤝','friend','amigo','You are my friend','Você é meu amigo'],['🌅','good morning','bom dia','Good morning, friend','Bom dia, amigo'],['📚','book','livro','I read a book','Eu leio um livro'],['😊','happy','feliz','I am happy today','Estou feliz hoje']],
  es: [['👋','hola','olá','Hola, aprendo español','Olá, aprendo espanhol'],['🙏','gracias','obrigado','Muchas gracias','Muito obrigado'],['💧','agua','água','Bebo agua','Bebo água'],['🏠','casa','casa','Esta es mi casa','Esta é minha casa'],['🤝','amigo','amigo','Eres mi amigo','Você é meu amigo'],['🌅','buenos días','bom dia','Buenos días, amigo','Bom dia, amigo'],['📚','libro','livro','Leo un libro','Leio um livro'],['😊','feliz','feliz','Estoy feliz hoy','Estou feliz hoje']],
  enk: [['🍎','apple','maçã','I like an apple','Eu gosto de maçãs'],['🐶','dog','cachorro','The dog is happy','O cachorro está feliz'],['🐱','cat','gato','The cat is small','O gato é pequeno'],['🔴','red','vermelho','The ball is red','A bola é vermelha'],['🔵','blue','azul','The sky is blue','O céu é azul'],['☀️','sun','sol','The sun is big','O sol é grande'],['🏠','house','casa','This is my house','Esta é minha casa'],['⚽','ball','bola','I play with the ball','Eu brinco com a bola']],
  esk: [['🍎','manzana','maçã','Me gusta la manzana','Eu gosto da maçã'],['🐶','perro','cachorro','El perro está feliz','O cachorro está feliz'],['🐱','gato','gato','El gato es pequeño','O gato é pequeno'],['🔴','rojo','vermelho','La pelota es roja','A bola é vermelha'],['🔵','azul','azul','El cielo es azul','O céu é azul'],['☀️','sol','sol','El sol es grande','O sol é grande'],['🏠','casa','casa','Esta es mi casa','Esta é minha casa'],['⚽','pelota','bola','Juego con la pelota','Eu brinco com a bola']],
  pt: [['👋','olá','olá','Olá, estou aprendendo português','Olá, estou aprendendo português'],['🙏','obrigado','obrigado','Muito obrigado','Muito obrigado'],['💧','água','água','Eu bebo água','Eu bebo água'],['🏠','casa','casa','Esta é minha casa','Esta é minha casa'],['🤝','amigo','amigo','Você é meu amigo','Você é meu amigo'],['🌅','bom dia','bom dia','Bom dia, amigo','Bom dia, amigo'],['📚','livro','livro','Eu leio um livro','Eu leio um livro'],['😊','feliz','feliz','Estou feliz hoje','Estou feliz hoje']],
  fr: [['👋','bonjour','olá','Bonjour, j\u2019apprends le français','Olá, aprendo francês'],['🙏','merci','obrigado','Merci beaucoup','Muito obrigado'],['💧','eau','água','Je bois de l\u2019eau','Eu bebo água'],['🏠','maison','casa','C\u2019est ma maison','Esta é minha casa'],['🤝','ami','amigo','Tu es mon ami','Você é meu amigo'],['🌅','matin','manhã','Bonjour ce matin','Bom dia esta manhã'],['📚','livre','livro','Je lis un livre','Eu leio um livro'],['😊','heureux','feliz','Je suis heureux','Estou feliz']],
  uk: [['👋','привіт','olá','Привіт, я вчу українську','Olá, aprendo ucraniano'],['🙏','дякую','obrigado','Дуже дякую','Muito obrigado'],['💧','вода','água','Я п\u2019ю воду','Eu bebo água'],['🏠','дім','casa','Це мій дім','Esta é minha casa'],['🤝','друг','amigo','Ти мій друг','Você é meu amigo'],['🌅','доброго ранку','bom dia','Доброго ранку, друже','Bom dia, amigo'],['📚','книга','livro','Я читаю книгу','Eu leio um livro'],['😊','щасливий','feliz','Я щасливий сьогодні','Estou feliz hoje']],
  de: [['👋','Hallo','olá','Hallo, ich lerne Deutsch','Olá, aprendo alemão'],['🙏','danke','obrigado','Vielen Dank','Muito obrigado'],['💧','Wasser','água','Ich trinke Wasser','Eu bebo água'],['🏠','Haus','casa','Das ist mein Haus','Esta é minha casa'],['🤝','Freund','amigo','Du bist mein Freund','Você é meu amigo'],['🌅','Guten Morgen','bom dia','Guten Morgen, Freund','Bom dia, amigo'],['📚','Buch','livro','Ich lese ein Buch','Eu leio um livro'],['😊','glücklich','feliz','Ich bin heute glücklich','Estou feliz hoje']],
  ar: [['👋','مرحبا','olá','مرحبا، أنا أتعلم العربية','Olá, aprendo árabe'],['🙏','شكرا','obrigado','شكرا جزيلا','Muito obrigado'],['💧','ماء','água','أشرب الماء','Eu bebo água'],['🏠','بيت','casa','هذا بيتي','Esta é minha casa'],['🤝','صديق','amigo','أنت صديقي','Você é meu amigo'],['🌅','صباح الخير','bom dia','صباح الخير يا صديقي','Bom dia, amigo'],['📚','كتاب','livro','أقرأ كتابا','Eu leio um livro'],['😊','سعيد','feliz','أنا سعيد اليوم','Estou feliz hoje']],
  ja: [['👋','こんにちは','olá','私は 日本語を 勉強します','Aprendo japonês'],['🙏','ありがとう','obrigado','ありがとう ございます','Muito obrigado'],['💧','水','água','水を 飲みます','Eu bebo água'],['🏠','家','casa','これは 私の 家です','Esta é minha casa'],['🤝','友だち','amigo','あなたは 私の 友だちです','Você é meu amigo'],['🌅','おはよう','bom dia','おはよう、友だち','Bom dia, amigo'],['📚','本','livro','本を 読みます','Eu leio um livro'],['😊','うれしい','feliz','今日は うれしいです','Estou feliz hoje']]
};
let qt = null;
function qtItems() { return (QT_DATA[currentCourse && currentCourse.code] || QT_DATA.en).map(a => ({ emoji: a[0], word: a[1], pt: a[2], phrase: a[3], phrasePt: a[4] })); }
function qtShuffle(a) { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }
function qtSpeak(t) { if (currentCourse) speak(t, currentCourse.lang, currentCourse.characterGender); }
function qtFreeUsed() { try { return localStorage.getItem('lingoup_qt_free_' + currentCourse.code) === '1'; } catch { return false; } }
function renderQuickTrain(c) {
  const box = document.getElementById('quick-train');
  if (!box) return;
  const kids = isKidsCourse(c);
  box.innerHTML = `<section class="qt-section${kids ? ' qt-kids' : ''}">
    <h3>⚡ Treino rápido</h3>
    <p class="muted">${kids ? 'Exercícios curtinhos e divertidos para aprender brincando, com XP ⭐' : 'Exercícios curtos de poucos minutos: traduzir, ouvir, montar frases e combinar pares — com XP a cada acerto.'}</p>
    <div id="qt-area"><button type="button" class="btn primary qt-start" onclick="startQuickTrain()">⚡ Começar o treino rápido${courseAccess ? '' : ' grátis'}</button>
    ${courseAccess ? '' : '<p class="muted">Amostra grátis depois da 1ª lição. Para treinar sempre e liberar as Lições 2 a 30, assine.</p>'}</div>
  </section>`;
}
function startQuickTrain() {
  if (!currentCourse) return;
  if (!courseAccess && qtFreeUsed()) {
    document.getElementById('qt-area').innerHTML = `<div class="qt-box"><p class="qt-msg">⭐ Você já fez o treino rápido grátis de ${esc(currentCourse.name)}!</p><p>Assine para treinar sempre e continuar da Lição 2 em diante: <strong>R$ 19,90/mês</strong> só este curso ou <strong>R$ 29,90/mês</strong> todos os 10 cursos.</p><p><button type="button" class="btn primary" onclick="openLesson2Checkout()">Assinar para continuar →</button></p></div>`;
    return;
  }
  const items = qtShuffle(qtItems());
  const types = ['choose', 'listen', 'build', 'gap', 'match', 'choose', 'listen', 'build'];
  qt = { step: 0, xp: 0, total: types.length, types, items, answered: false, built: [], matchSel: null, matched: new Set() };
  drawQuickTrain();
}
function qtProgressHTML() {
  const pct = Math.round(qt.step / qt.total * 100);
  return `<div class="qt-top"><span>⚡ ${qt.xp} XP</span><div class="qt-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div><span>${qt.step + 1}/${qt.total}</span></div>`;
}
function qtOptions(item) { return qtShuffle([item, ...qtShuffle(qtItems().filter(x => x.word !== item.word)).slice(0, 2)]); }
function drawQuickTrain(msg) {
  const area = document.getElementById('qt-area');
  if (!area || !qt) return;
  const kids = isKidsCourse(currentCourse);
  if (qt.step >= qt.total) {
    if (!courseAccess) { try { localStorage.setItem('lingoup_qt_free_' + currentCourse.code, '1'); } catch {} }
    area.innerHTML = `<div class="qt-box qt-final"><p class="qt-big">🎉</p><h4>Treino concluído!</h4><p class="qt-msg">Você ganhou <strong>${qt.xp} XP</strong> ⭐ Muito bem!</p>
      ${courseAccess ? '<p><button type="button" class="btn primary" onclick="startQuickTrain()">🔄 Treinar de novo</button></p>' : `<p>Continue aprendendo ${esc(currentCourse.name)} da Lição 2 em diante: <strong>R$ 19,90/mês</strong> só este curso ou <strong>R$ 29,90/mês</strong> todos os 10 cursos.</p><p><button type="button" class="btn primary" onclick="openLesson2Checkout()">Assinar para continuar →</button></p>`}</div>`;
    return;
  }
  const type = qt.types[qt.step];
  const item = qt.items[qt.step % qt.items.length];
  qt.item = item; qt.answered = false; qt.built = []; qt.matchSel = null;
  let body = '';
  if (type === 'choose') {
    qt.options = qtOptions(item);
    body = `<p class="qt-question">${kids ? item.emoji + ' ' : ''}Como se diz “${esc(item.pt)}” em ${esc(currentCourse.name)}?</p>
      <div class="qt-options">${qt.options.map(o => `<button type="button" class="qt-option" onclick="answerQuickTrain('${o.word.replace(/'/g, "\\'")}')">${esc(o.word)}</button>`).join('')}</div>`;
  } else if (type === 'listen') {
    qt.options = qtOptions(item);
    body = `<p class="qt-question">🎧 Ouça e toque na palavra certa</p>
      <p><button type="button" class="btn outline qt-listen" onclick="qtSpeak('${item.word.replace(/'/g, "\\'")}')">🔊 Ouvir</button></p>
      <div class="qt-options">${qt.options.map(o => `<button type="button" class="qt-option" onclick="answerQuickTrain('${o.word.replace(/'/g, "\\'")}')">${kids ? o.emoji + ' ' : ''}${esc(o.word)}</button>`).join('')}</div>`;
    setTimeout(() => qtSpeak(item.word), 350);
  } else if (type === 'build') {
    qt.blocks = qtShuffle(item.phrase.split(' '));
    body = `<p class="qt-question">🧩 Monte a frase: “${esc(item.phrasePt)}”</p>
      <p class="qt-built" id="qt-built">Toque nas palavras na ordem certa</p>
      <div class="qt-blocks">${qt.blocks.map((b, i) => `<button type="button" class="qt-block" id="qt-block-${i}" onclick="tapQuickBlock(${i})">${esc(b)}</button>`).join('')}</div>
      <p><button type="button" class="btn outline" onclick="drawQuickTrain()">↩️ Recomeçar a frase</button></p>`;
  } else if (type === 'gap') {
    qt.options = qtOptions(item);
    const gapPhrase = item.phrase.replace(new RegExp(item.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '_____');
    body = `<p class="qt-question">✏️ Complete: <strong dir="auto">${esc(gapPhrase === item.phrase ? item.phrase + ' — _____ (' + item.pt + ')' : gapPhrase)}</strong></p>
      <div class="qt-options">${qt.options.map(o => `<button type="button" class="qt-option" onclick="answerQuickTrain('${o.word.replace(/'/g, "\\'")}')">${esc(o.word)}</button>`).join('')}</div>`;
  } else if (type === 'match') {
    qt.pairs = qtShuffle(qtItems()).slice(0, 3);
    qt.matched = new Set();
    const left = qtShuffle(qt.pairs), right = qtShuffle(qt.pairs);
    body = `<p class="qt-question">🔗 Combine os pares</p><div class="qt-match">
      <div>${left.map(o => `<button type="button" class="qt-option" data-qt-left="${esc(o.word)}" onclick="tapQuickMatch('left','${o.word.replace(/'/g, "\\'")}')">${kids ? o.emoji + ' ' : ''}${esc(o.word)}</button>`).join('')}</div>
      <div>${right.map(o => `<button type="button" class="qt-option" data-qt-right="${esc(o.word)}" onclick="tapQuickMatch('right','${o.word.replace(/'/g, "\\'")}')">${esc(o.pt)}</button>`).join('')}</div></div>`;
  }
  area.innerHTML = `<div class="qt-box">${qtProgressHTML()}${body}<p class="qt-msg" id="qt-msg">${msg || ''}</p></div>`;
}
function qtFeedback(ok, rightText) {
  qt.answered = true;
  if (ok) qt.xp += 10;
  const area = document.getElementById('qt-area');
  const msg = document.getElementById('qt-msg');
  if (msg) msg.innerHTML = ok ? '🎉 Correto! +10 XP' : `Boa tentativa! A resposta certa é: <strong dir="auto">${esc(rightText)}</strong> 💪`;
  if (area) area.querySelectorAll('.qt-option,.qt-block').forEach(b => { b.disabled = true; });
  const box = area && area.querySelector('.qt-box');
  if (box) box.insertAdjacentHTML('beforeend', `<p><button type="button" class="btn primary" onclick="nextQuickTrain()">${qt.step + 1 >= qt.total ? 'Ver meu XP ⭐' : 'Continuar →'}</button></p>`);
  const top = area && area.querySelector('.qt-top span');
  if (top) top.textContent = '⚡ ' + qt.xp + ' XP';
}
function answerQuickTrain(word) {
  if (!qt || qt.answered) return;
  const ok = word === qt.item.word;
  qtSpeak(qt.item.word);
  qtFeedback(ok, qt.item.word);
}
function tapQuickBlock(i) {
  if (!qt || qt.answered) return;
  const btn = document.getElementById('qt-block-' + i);
  if (!btn || btn.disabled) return;
  btn.disabled = true; btn.classList.add('used');
  qt.built.push(qt.blocks[i]);
  const built = document.getElementById('qt-built');
  if (built) built.textContent = qt.built.join(' ');
  if (qt.built.length === qt.blocks.length) {
    const ok = qt.built.join(' ') === qt.item.phrase;
    qtSpeak(qt.item.phrase);
    qtFeedback(ok, qt.item.phrase);
  }
}
function tapQuickMatch(side, word) {
  if (!qt || qt.answered || qt.matched.has(word)) return;
  if (!qt.matchSel || qt.matchSel.side === side) { qt.matchSel = { side, word }; return; }
  if (qt.matchSel.word === word) {
    qt.matched.add(word); qt.xp += 10; qtSpeak(word);
    document.querySelectorAll(`[data-qt-left="${CSS.escape(word)}"],[data-qt-right="${CSS.escape(word)}"]`).forEach(b => { b.disabled = true; b.classList.add('done'); });
    const msg = document.getElementById('qt-msg');
    if (msg) msg.textContent = '🎉 Par certo! +10 XP';
    const top = document.querySelector('#qt-area .qt-top span');
    if (top) top.textContent = '⚡ ' + qt.xp + ' XP';
    if (qt.matched.size === qt.pairs.length) { qt.answered = true; const box = document.querySelector('#qt-area .qt-box'); if (box) box.insertAdjacentHTML('beforeend', `<p><button type="button" class="btn primary" onclick="nextQuickTrain()">${qt.step + 1 >= qt.total ? 'Ver meu XP ⭐' : 'Continuar →'}</button></p>`); }
  } else {
    const msg = document.getElementById('qt-msg');
    if (msg) msg.textContent = 'Quase! Tente outro par 💪';
  }
  qt.matchSel = null;
}
function nextQuickTrain() { if (!qt) return; qt.step++; drawQuickTrain(); }
