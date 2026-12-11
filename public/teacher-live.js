/* LINGOUP — Professor IA ao vivo na videochamada.
   Respiracao, piscar, boca sincronizada com a fala, inclinacao da
   cabeca ao ouvir/pensar, sorriso e aceno, layout frente a frente
   quando a camera do aluno liga e microfone na videochamada (usa o
   reconhecimento de voz que o curso ja tem, no idioma estudado) para
   o professor escutar e responder por voz e texto. Usa so o retrato
   atual do professor e as funcoes que o app.js ja expoe (speak,
   startVideoCall e o botao de voz #mic-btn). A camera do aluno
   continua so local: nada e gravado nem enviado. Sem servico pago
   novo. O CSS abaixo e injetado por este arquivo para nao mexer
   no styles.css. */
(function () {
  'use strict';
  var TL = { lang: 'en-US', mouthTimer: null, recog: null, listening: false, wrapped: false, lastTeacherText: '' };
  var TL_CSS = [
    '.vc-avatar{position:relative;animation:tl-breathe 5s ease-in-out infinite}',
    '.vc-avatar img{animation:tl-blink 4.8s ease-in-out infinite;transform-origin:50% 38%}',
    '@keyframes tl-breathe{0%,100%{transform:scale(1) translateY(0)}50%{transform:scale(1.02) translateY(-2px)}}',
    '@keyframes tl-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.93)}}',
    '.vc-avatar .tl-mouth{position:absolute;left:50%;top:67%;width:20px;height:3px;transform:translateX(-50%);background:rgba(70,25,25,.55);border-radius:50%;transition:height .09s ease,width .09s ease;pointer-events:none;z-index:3}',
    '.vc-avatar.tl-speaking{animation:tl-breathe 5s ease-in-out infinite,tl-ring 1s ease-in-out infinite}',
    '@keyframes tl-ring{0%,100%{box-shadow:0 0 0 8px rgba(245,166,35,.15)}50%{box-shadow:0 0 0 12px rgba(245,166,35,.28)}}',
    '.vc-avatar.tl-listening{animation:tl-breathe 5s ease-in-out infinite,tl-tilt-l 2.4s ease-in-out infinite}',
    '.vc-avatar.tl-thinking{animation:tl-breathe 5s ease-in-out infinite,tl-tilt-r 2.4s ease-in-out infinite}',
    '@keyframes tl-tilt-l{0%,100%{transform:rotate(0)}50%{transform:rotate(-2.5deg)}}',
    '@keyframes tl-tilt-r{0%,100%{transform:rotate(0)}50%{transform:rotate(2.5deg)}}',
    '.vc-avatar.tl-nod{animation:tl-breathe 5s ease-in-out infinite,tl-nod .8s ease-in-out 2}',
    '@keyframes tl-nod{0%,100%{transform:rotate(0)}35%{transform:rotate(3deg) translateY(2px)}70%{transform:rotate(-1deg)}}',
    '.vc-avatar.tl-smile{border-color:var(--amber);box-shadow:0 0 0 10px rgba(245,166,35,.3)}',
    '.vc-avatar.tl-looking{border-color:var(--teal)}',
    '.vc-screen.tl-face-to-face{min-height:430px}',
    '.vc-screen.tl-face-to-face .vc-avatar{width:250px;height:250px}',
    '.vc-screen.tl-face-to-face .vc-selfview{width:170px;height:128px;right:16px;bottom:16px}',
    '#tl-mic.listening{background:#b3261e;color:#fff;border-color:transparent}',
    '@media(max-width:640px){.vc-screen.tl-face-to-face{min-height:380px}.vc-screen.tl-face-to-face .vc-avatar{width:190px;height:190px}.vc-screen.tl-face-to-face .vc-selfview{width:118px;height:88px}}'
  ].join('\n');
  if (!document.getElementById('tl-style')) { var tlStyle = document.createElement('style'); tlStyle.id = 'tl-style'; tlStyle.textContent = TL_CSS; document.head.appendChild(tlStyle); }
  function $(s, r) { return (r || document).querySelector(s); }
  function avatar() { return $('.vc-avatar') || $('.chat-avatar'); }
  function screen() { return $('.vc-screen'); }
  function currentLang() {
    try {
      if (typeof currentCourse !== 'undefined' && currentCourse && currentCourse.lang) {
        var m = { en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', ja: 'ja-JP', pt: 'pt-BR', uk: 'uk-UA' };
        return m[currentCourse.lang] || currentCourse.lang;
      }
    } catch (e) {}
    return TL.lang || 'en-US';
  }
  function ensureMouth() {
    var av = avatar();
    if (!av || $('.tl-mouth', av)) return;
    var m = document.createElement('div');
    m.className = 'tl-mouth'; m.setAttribute('aria-hidden', 'true');
    av.appendChild(m);
    av.classList.add('tl-alive');
  }
  function mouth(open) {
    var m = $('.tl-mouth'); if (!m) return;
    if (open) { m.style.height = (4 + Math.random() * 11) + 'px'; m.style.width = (20 + Math.random() * 14) + 'px'; }
    else { m.style.height = '3px'; m.style.width = '20px'; }
  }
  function startMouth() {
    if (TL.mouthTimer) return;
    TL.mouthTimer = setInterval(function () {
      if (window.speechSynthesis && window.speechSynthesis.speaking) mouth(true); else stopMouth();
    }, 110);
  }
  function stopMouth() { if (TL.mouthTimer) { clearInterval(TL.mouthTimer); TL.mouthTimer = null; } mouth(false); }
  function setExpr(cls, ms) { var av = avatar(); if (!av) return; av.classList.add(cls); if (ms) setTimeout(function () { av.classList.remove(cls); }, ms); }
  function wrapGlobals() {
    if (TL.wrapped || typeof window.speak !== 'function') return;
    TL.wrapped = true;
    var origSpeak = window.speak;
    window.speak = function (text, lang, gender) {
      try {
        if (lang) TL.lang = lang;
        ensureMouth();
        var av = avatar();
        if (av) { av.classList.add('tl-speaking'); av.classList.remove('tl-listening', 'tl-thinking'); }
        startMouth(); setExpr('tl-smile', 2500);
      } catch (e) {}
      var r = origSpeak.apply(this, arguments);
      var words = String(text || '').split(/\s+/).length;
      setTimeout(function () {
        if (!window.speechSynthesis || !window.speechSynthesis.speaking) {
          stopMouth(); var a2 = avatar(); if (a2) a2.classList.remove('tl-speaking');
        }
      }, Math.max(1500, words * 420) + 600);
      return r;
    };
    if (typeof window.startVideoCall === 'function') {
      var origStart = window.startVideoCall;
      window.startVideoCall = function () {
        var r = origStart.apply(this, arguments);
        setTimeout(function () { ensureMouth(); ensureMic(); setExpr('tl-smile', 3000); }, 600);
        return r;
      };
    }
  }
  function ensureMic() {
    var controls = $('.vc-controls');
    if (!controls || $('#tl-mic')) return;
    var b = document.createElement('button');
    b.id = 'tl-mic'; b.type = 'button'; b.className = 'btn ghost';
    b.textContent = 'Falar com o professor';
    b.title = 'Fale no idioma estudado: o professor escuta e responde por voz e texto.';
    b.addEventListener('click', toggleListen);
    controls.appendChild(b);
  }
  function syncMicBtn() {
    var btn = $('#tl-mic'); var mic = $('#mic-btn');
    if (!btn || !mic) return;
    var on = mic.classList.contains('listening');
    btn.classList.toggle('listening', on);
    btn.textContent = on ? 'Ouvindo... toque para parar' : 'Falar com o professor';
  }
  function toggleListen() {
    var mic = $('#mic-btn');
    if (mic) { mic.click(); return; }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var btn = $('#tl-mic'); var note = $('#vc-mic-status');
    if (!SR) { if (note) note.textContent = 'Reconhecimento de voz indisponivel neste navegador. Digite sua resposta abaixo.'; return; }
    if (TL.listening && TL.recog) { try { TL.recog.stop(); } catch (e) {} return; }
    var rec = new SR(); TL.recog = rec;
    rec.lang = currentLang(); rec.interimResults = false; rec.maxAlternatives = 1;
    rec.onresult = function (ev) {
      var t = (ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
      var input = $('#chat-input');
      if (input && t) { input.value = t; input.dispatchEvent(new Event('input', { bubbles: true })); }
      var send = $('#chat-send'); if (send) send.click();
    };
    rec.onerror = function () {
      TL.listening = false;
      if (btn) { btn.textContent = 'Falar com o professor'; btn.classList.remove('listening'); }
      if (note) note.textContent = 'Nao consegui ouvir. Tente de novo ou digite sua resposta.';
    };
    rec.onend = function () {
      TL.listening = false;
      if (btn) { btn.textContent = 'Falar com o professor'; btn.classList.remove('listening'); }
    };
    try {
      rec.start(); TL.listening = true;
      if (btn) { btn.textContent = 'Ouvindo... toque para parar'; btn.classList.add('listening'); }
    } catch (e) { TL.listening = false; }
  }
  function checkFace() {
    var sc = screen(); if (!sc) return;
    var v = $('.vc-selfview video');
    var on = !!(v && v.srcObject);
    sc.classList.toggle('tl-face-to-face', on);
    document.body.classList.toggle('tl-face-to-face', on);
    var av = avatar(); if (av) av.classList.toggle('tl-looking', on);
  }
  function praiseCheck() {
    var msgs = document.querySelectorAll('.chat-msg.teacher, .vc-msg.teacher');
    if (!msgs.length) return;
    var last = msgs[msgs.length - 1].textContent || '';
    if (last === TL.lastTeacherText) return;
    TL.lastTeacherText = last;
    if (/muito bem|very good|great job|muy bien|excelente|parabens|perfect|well done|bravo|otimo trabalho/i.test(last)) {
      setExpr('tl-nod', 1600); setExpr('tl-smile', 2500);
    }
  }
  setInterval(function () {
    try { wrapGlobals(); ensureMouth(); ensureMic(); syncMicBtn(); checkFace(); praiseCheck(); } catch (e) {}
  }, 800);
})();
