/* LINGOUP — Professor IA ao vivo na videochamada.
   Respiracao, piscar, boca sincronizada com a fala, inclinacao da
   cabeca ao ouvir/pensar, sorriso e aceno, layout frente a frente
   quando a camera do aluno liga e microfone (reconhecimento de fala)
   para conversar com o professor. Usa so o retrato atual do
   professor e as funcoes que o app.js ja expoe (speak, setTeacherState,
   startVideoCall). A camera do aluno continua so local: nada e gravado
   nem enviado. Sem servico pago novo. */
(function () {
  'use strict';
  var TL = { lang: 'en-US', mouthTimer: null, recog: null, listening: false, wrapped: false, lastTeacherText: '' };
  function $(s, r) { return (r || document).querySelector(s); }
  function avatar() { return $('.vc-avatar') || $('.chat-avatar'); }
  function screen() { return $('.vc-screen'); }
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
    if (typeof window.setTeacherState === 'function') {
      var origState = window.setTeacherState;
      window.setTeacherState = function (state) {
        try {
          var av = avatar();
          if (av) {
            av.classList.toggle('tl-listening', state === 'listening');
            av.classList.toggle('tl-thinking', state === 'thinking' || state === 'typing');
            if (state === 'speaking') { av.classList.add('tl-speaking'); startMouth(); }
            if (state === 'online') { av.classList.remove('tl-speaking'); stopMouth(); }
          }
        } catch (e) {}
        return origState.apply(this, arguments);
      };
    }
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
  function toggleListen() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var btn = $('#tl-mic'); var note = $('#vc-mic-status');
    if (!SR) { if (note) note.textContent = 'Reconhecimento de voz indisponivel neste navegador. Digite sua resposta abaixo.'; return; }
    if (TL.listening && TL.recog) { try { TL.recog.stop(); } catch (e) {} return; }
    var rec = new SR(); TL.recog = rec;
    rec.lang = TL.lang || 'en-US'; rec.interimResults = false; rec.maxAlternatives = 1;
    rec.onresult = function (ev) {
      var t = (ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
      var input = $('#chat-input');
      if (input && t) { input.value = t; input.dispatchEvent(new Event('input', { bubbles: true })); }
      if (window.setTeacherState) window.setTeacherState('thinking');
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
      if (window.setTeacherState) window.setTeacherState('listening');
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
    try { wrapGlobals(); ensureMouth(); ensureMic(); checkFace(); praiseCheck(); } catch (e) {}
  }, 800);
})();
