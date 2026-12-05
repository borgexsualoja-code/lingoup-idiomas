// LINGOUP IDIOMAS — frontend que consome a API do servidor.
const api = async (path, opts = {}) => {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Erro ao falar com o servidor.');
  return data;
};
let token = localStorage.getItem('lingoup_token') || '';
let user = JSON.parse(localStorage.getItem('lingoup_user') || 'null');
const $ = id => document.getElementById(id);

function refreshUserArea() {
  $('user-area').innerHTML = user
    ? `Olá, ${user.name} — <button onclick="logout()">Sair</button>`
    : '<button onclick="document.getElementById(\'auth\').scrollIntoView()">Entrar / Criar conta</button>';
}
function logout() { token = ''; user = null; localStorage.removeItem('lingoup_token'); localStorage.removeItem('lingoup_user'); refreshUserArea(); }

async function loadCourses() {
  const courses = await api('/api/courses');
  $('course-list').innerHTML = courses.map(c => `
    <div class="course" onclick="openCourse('${c.code}')">
      <div style="font-size:36px">${c.flag}</div>
      <h3>${c.name}</h3>
      <p class="muted">${c.city} • Personagem: ${c.character}</p>
      <p>${c.modules} módulos • ${c.lessonCount} lições de 50 min • Iniciante, Intermediário e Avançado</p>
      <p><strong>Certificado ao concluir o Avançado</strong></p>
    </div>`).join('');
}

async function openCourse(code) {
  const c = await api('/api/courses/' + code);
  const first = c.lessons[0];
  $('course-detail').classList.remove('hidden');
  $('course-detail').innerHTML = `
    <h2>${c.flag} ${c.name} — com ${c.character}</h2>
    <p class="muted">${c.city} • ${c.modules} módulos • ${c.lessons.length} lições • 3 níveis</p>
    <h3>${first.title} (50 minutos)</h3>
    ${first.phrases.map(p => `<div class="phrase"><div><strong>${p.text}</strong><br><span class="muted">${p.translation}</span></div><button onclick="speak('${p.text.replace(/'/g, '')}', '${c.lang}')">🔊 Ouvir</button></div>`).join('')}
    <p><button class="btn primary" onclick="completeLesson('${c.code}', '${first.id}')">Concluir lição e salvar progresso</button></p>
    <p id="lesson-msg" class="msg"></p>
    <p class="muted">Para ver as outras ${c.lessons.length - 1} lições, faça login e assine um plano. A prova de nível tem 10 questões e precisa de 7 acertos.</p>`;
  $('course-detail').scrollIntoView();
}
function speak(text, lang) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang; speechSynthesis.speak(u);
}
async function completeLesson(courseCode, lessonId) {
  if (!token) { $('lesson-msg').textContent = 'Faça login primeiro para salvar o progresso.'; return; }
  await api('/api/progress', { method: 'POST', body: JSON.stringify({ courseCode, lessonId, completed: true }) });
  $('lesson-msg').textContent = 'Progresso salvo no servidor! ✓';
}

$('register-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const r = await api('/api/register', { method: 'POST', body: JSON.stringify({ name: f.get('name'), email: f.get('email'), password: f.get('password') }) });
    $('register-msg').textContent = r.message + ' Faça login abaixo.';
    $('login-form').email.value = f.get('email');
  } catch (err) { $('register-msg').textContent = err.message; }
});
$('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const r = await api('/api/login', { method: 'POST', body: JSON.stringify({ email: f.get('email'), password: f.get('password') }) });
    token = r.token; user = r.user;
    localStorage.setItem('lingoup_token', token); localStorage.setItem('lingoup_user', JSON.stringify(user));
    $('login-msg').textContent = 'Login feito com sucesso! Bem-vindo(a), ' + user.name + '.';
    refreshUserArea();
  } catch (err) { $('login-msg').textContent = err.message; }
});

document.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', async () => {
  if (!token) { alert('Crie uma conta e faça login primeiro.'); $('auth').scrollIntoView(); return; }
  try {
    const r = await api('/api/subscribe', { method: 'POST', body: JSON.stringify({ plan: b.dataset.plan, courseCode: 'en' }) });
    alert(r.message + ' Chave Pix: ' + r.pixKey);
  } catch (err) { alert(err.message); }
}));

$('copy-pix').addEventListener('click', async () => {
  const key = $('pix-key').textContent.trim();
  try { await navigator.clipboard.writeText(key); } catch { const t = document.createElement('textarea'); t.value = key; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
  $('copy-msg').textContent = 'Chave Pix copiada: ' + key;
});
$('cta-start').addEventListener('click', () => $('auth').scrollIntoView());
$('cta-prices').addEventListener('click', () => $('prices').scrollIntoView());
$('nav-courses').addEventListener('click', () => $('courses').scrollIntoView());
$('nav-prices').addEventListener('click', () => $('prices').scrollIntoView());

// Botão voltar ao topo: aparece ao rolar para baixo.
const backBtn = $('back-to-top');
window.addEventListener('scroll', () => backBtn.classList.toggle('visible', window.scrollY > 400), { passive: true });
backBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

refreshUserArea();
loadCourses().catch(err => { $('course-list').innerHTML = '<p>' + err.message + '</p>'; });
