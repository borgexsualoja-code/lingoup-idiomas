/* LINGOUP — Videochamada premium com o professor IA.
  O professor ocupa a tela principal, grande, como numa chamada de video
  de verdade; o aluno fica em picture-in-picture no canto; legenda ao vivo
  com traducao em portugues; barra de controles (microfone, camera, voz e
  encerrar a chamada); animacao ampliada (respira, pisca, boca sincronizada
  com a fala, aceno ao ouvir, sorriso ao cumprimentar). Usa so o retrato
  atual do professor e as funcoes que o app.js ja expoe (speak, setSpeaking
  e o botao de voz #mic-btn). A camera do aluno continua so local: nada e
  gravado nem enviado. Sem servico pago novo. O CSS abaixo e injetado por
  este arquivo para nao mexer no styles.css. */
(function () {
  'use strict';
  var TL = { lang: 'en-US', mouthTimer: null, recog: null, listening: false, wrappedSpeak: false, wrappedSetSpeaking: false, wrappedFetch: false, lastTeacherText: '', callEnded: false, greeted: false, chatBoxEl: null, micEl: null, camVideoEl: null, lastCaption: null };
  var TL_CSS = [
    '.vc-screen{position:relative;min-height:460px;aspect-ratio:16/9;background:radial-gradient(120% 120% at 50% 0%,#1e293b 0%,#0f172a 55%,#020617 100%);border-radius:20px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:64px 16px 112px;box-shadow:0 18px 50px rgba(2,6,23,.45)}',
    '.vc-screen .vc-avatar{position:relative;z-index:1;width:auto;height:auto;margin:0;animation:tl-breathe 4.4s ease-in-out infinite;transform-origin:50% 82%}',
    '.vc-screen .vc-avatar img{width:min(300px,58vw);height:auto;max-height:52vh;object-fit:contain;border-radius:24px;border:4px solid rgba(255,255,255,.92);box-shadow:0 14px 40px rgba(0,0,0,.55);background:#334155}',
    '@keyframes tl-breathe{0%,100%{transform:scale(1) translateY(0)}50%{transform:scale(1.045) translateY(-6px)}}',
    '.vc-screen .vc-avatar.tl-blink img{animation:tl-blink-anim .3s ease-in-out;transform-origin:50% 38%}',
    '@keyframes tl-blink-anim{0%,100%{transform:scaleY(1)}45%{transform:scaleY(.78)}}',
    '.vc-avatar .tl-mouth{position:absolute;left:50%;top:66%;width:22px;height:3px;transform:translateX(-50%);background:rgba(70,25,25,.6);border-radius:0 0 14px 14px;z-index:2;transition:height .09s,width .09s}',
    '.vc-screen.talking .vc-avatar img,.vc-avatar.tl-speaking img{box-shadow:0 0 0 4px #25d366,0 0 46px rgba(37,211,102,.55)}',
    '.vc-avatar.tl-speaking{animation:tl-speak-bob 1s ease-in-out infinite}',
    '@keyframes tl-speak-bob{0%,100%{transform:scale(1.01) translateY(0)}50%{transform:scale(1.05) translateY(-3px)}}',
    '.vc-avatar.tl-listening{animation:tl-nod 1.7s ease-in-out infinite}',
    '@keyframes tl-nod{0%,100%{transform:rotate(0)}30%{transform:rotate(-2.5deg)}65%{transform:rotate(2deg)}}',
    '.vc-avatar.tl-wave{animation:tl-wave 1.5s ease-in-out}',
    '@keyframes tl-wave{0%,100%{transform:rotate(0)}25%{transform:rotate(-4deg) translateY(-4px)}60%{transform:rotate(3deg) translateY(-2px)}}',
    '.vc-avatar.tl-smile{animation:tl-smile-pop 2.4s ease-in-out}',
    '@keyframes tl-smile-pop{0%,100%{transform:scale(1)}40%{transform:scale(1.06)}}',
    '.vc-avatar.tl-smile img{filter:brightness(1.09) saturate(1.08)}',
    '.vc-avatar.tl-nod{animation:tl-nod2 .8s ease-in-out 2}',
    '@keyframes tl-nod2{0%,100%{transform:rotate(0)}35%{transform:rotate(3deg) translateY(2px)}70%{transform:rotate(-1deg)}}',
    '.vc-avatar.tl-thinking{animation:tl-tilt-r 2.4s ease-in-out infinite}',
    '@keyframes tl-tilt-r{0%,100%{transform:rotate(0)}50%{transform:rotate(2.5deg)}}',
    '.vc-live-badge{position:absolute;top:12px;left:12px;z-index:7;display:flex;align-items:center;gap:6px;background:#dc2626;color:#fff;font-weight:800;font-size:12px;letter-spacing:.1em;padding:6px 11px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.4)}',
    '.vc-live-badge::before{content:"";width:8px;height:8px;border-radius:50%;background:#fff;animation:tl-dot 1.2s ease-in-out infinite}',
    '@keyframes tl-dot{0%,100%{opacity:1}50%{opacity:.25}}',
    '.vc-screen .vc-teacher-name{position:absolute;top:12px;right:12px;z-index:7;margin:0;background:rgba(2,6,23,.72);color:#fff;font-size:15px;font-weight:800;padding:7px 13px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.35)}',
    '.vc-screen .vc-teacher-sub{position:absolute;top:52px;right:12px;z-index:7;margin:0;background:rgba(2,6,23,.55);color:#e2e8f0;font-size:12px;font-weight:600;padding:5px 10px;border-radius:999px}',
    '.vc-screen .vc-flag{position:absolute;top:52px;left:12px;z-index:7;margin:0;background:rgba(2,6,23,.55);padding:5px 9px;border-radius:999px}',
    '.vc-screen #chat-speaking{position:absolute;top:92px;left:50%;transform:translateX(-50%);z-index:7;margin:0;background:rgba(37,211,102,.94);color:#052e16;font-weight:700;font-size:13px;padding:6px 12px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.3)}',
    '.vc-screen .vc-selfview{position:absolute;right:14px;bottom:96px;z-index:8;width:172px;height:122px;margin:0;border:3px solid #fff;border-radius:16px;overflow:hidden;box-shadow:0 10px 26px rgba(0,0,0,.5);background:linear-gradient(135deg,#334155,#0f172a)}',
    '.vc-screen .vc-selfview video{width:100%;height:100%;object-fit:cover}',
    '.vc-screen .vc-selfview .vc-self-placeholder{font-size:15px;font-weight:700;color:#e2e8f0;text-align:center;padding:10px;line-height:1.35}',
    '.vc-screen .vc-selfview::after{content:"Você";position:absolute;left:8px;bottom:6px;z-index:2;background:rgba(2,6,23,.7);color:#fff;font-size:11px;font-weight:700;padding:3px 8px;border-radius:999px}',
    '.vc-caption{position:absolute;left:14px;right:200px;bottom:14px;z-index:7;background:rgba(2,6,23,.78);color:#fff;border-radius:14px;padding:11px 15px;font-size:17px;line-height:1.4;box-shadow:0 8px 22px rgba(0,0,0,.35)}',
    '.vc-caption.tl-caption-speaking{border-left:5px solid #25d366}',
    '.vc-caption-tr{font-size:14px;color:#cbd5e1;margin-top:5px;line-height:1.35}',
    '.vc-caption.tl-hidden{display:none}',
    '.vc-screen.tl-ended .vc-avatar{filter:grayscale(1);opacity:.5}',
    '.vc-screen.tl-ended .vc-live-badge{background:#475569}',
    '.videocall .vc-controls{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;margin-top:12px}',
    '.vc-controls .vc-control-btn,#tl-mic,#tl-end-call{min-height:50px;padding:11px 18px;border-radius:999px;font-weight:800;font-size:15px;cursor:pointer}',
    '#tl-mic{background:#16a34a;color:#fff;border:2px solid transparent}',
    '#tl-mic.listening{background:#b3261e;color:#fff;animation:tl-pulse 1.4s ease-in-out infinite}',
    '@keyframes tl-pulse{0%,100%{box-shadow:0 0 0 0 rgba(179,38,30,.45)}50%{box-shadow:0 0 0 9px rgba(179,38,30,0)}}',
    '#tl-end-call{background:#dc2626;color:#fff;border:2px solid transparent}',
    '#tl-end-call.tl-resume{background:#16a34a}',
    '.vc-controls .vc-control-btn.off{background:#fee2e2!important;color:#991b1b;border-color:#fecaca}',
    '.vc-controls .vc-control-btn.on{background:#dcfce7;color:#166534;border-color:#bbf7d0}',
    '@media(max-width:640px){.vc-screen{min-height:400px;padding:56px 10px 120px}.vc-screen .vc-avatar img{width:min(210px,56vw);max-height:44vh}.vc-screen .vc-selfview{width:104px;height:78px;right:10px;bottom:122px}.vc-caption{right:12px;left:10px;font-size:15px;bottom:10px}.vc-screen .vc-teacher-sub{display:none}.vc-screen #chat-speaking{display:none}}'
  ].join('\n');
  if (!document.getElementById('tl-style')) { var tlStyle = document.createElement('style'); tlStyle.id = 'tl-style'; tlStyle.textContent = TL_CSS; document.head.appendChild(tlStyle); }
  function $(s, r) { return (r || document).querySelector(s); }
  function avatar() { return $('.vc-avatar') || $('.chat-avatar'); }
  function screen() { return $('.vc-screen'); }
  function chatBox() { return $('#chat-box'); }
  function micBtn() { return $('#mic-btn'); }
  function camBtn() { return $('#vc-camera-toggle'); }
  function selfVideo() { return $('#vc-self-video'); }
  function selfPlaceholder() { return $('#vc-self-placeholder'); }
  function currentLang() {
    try {
      if (typeof currentCourse !== 'undefined' && currentCourse && currentCourse.lang) {
        var m = { en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', ja: 'ja-JP', pt: 'pt-BR', uk: 'uk-UA', ar: 'ar-SA' };
        return m[currentCourse.lang] || currentCourse.lang;
      }
    } catch (e) {}
    return TL.lang || 'en-US';
  }
  function userInitials() {
    try {
      var u = JSON.parse(localStorage.getItem('lingoup_user') || 'null');
      var name = (u && u.name) ? String(u.name).trim() : '';
      if (!name) return 'Você';
      var parts = name.split(/\s+/);
      var ini = parts[0].charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '');
      return ini.toUpperCase();
    } catch (e) { return 'Você'; }
  }
  function setSelfPlaceholder() {
    var p = selfPlaceholder();
    if (p) p.textContent = '👤 ' + userInitials() + ' • Você';
  }
  function captionEls() {
    var sc = screen(); if (!sc) return null;
    var cap = $('#vc-caption', sc);
    if (!cap) return null;
    return { cap: cap, text: $('#vc-caption-text', sc), tr: $('#vc-caption-tr', sc) };
  }
  function setCaption(text, tr) {
    var els = captionEls();
    if (!els) return;
    TL.lastCaption = { text: text || '', tr: tr || '' };
    if (!text) { els.cap.classList.add('tl-hidden'); return; }
    els.cap.classList.remove('tl-hidden');
    els.text.textContent = text;
    els.tr.textContent = tr || '';
    els.tr.style.display = tr ? '' : 'none';
  }
  function ensureCaption() {
    var sc = screen();
    if (!sc || $('#vc-caption', sc)) return;
    var cap = document.createElement('div');
    cap.id = 'vc-caption'; cap.className = 'vc-caption tl-hidden'; cap.setAttribute('aria-live', 'polite');
    var t = document.createElement('div'); t.id = 'vc-caption-text'; t.className = 'vc-caption-text';
    var tr = document.createElement('div'); tr.id = 'vc-caption-tr'; tr.className = 'vc-caption-tr';
    cap.appendChild(t); cap.appendChild(tr);
    sc.appendChild(cap);
  }
  function ensureLiveBadge() {
    var sc = screen();
    if (!sc || $('.vc-live-badge', sc)) return;
    var b = document.createElement('span');
    b.className = 'vc-live-badge'; b.textContent = '● AO VIVO';
    sc.appendChild(b);
  }
  function endCall() {
    var sc = screen(); TL.callEnded = true;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    try { if (typeof window.setSpeaking === 'function') window.setSpeaking(false); } catch (e) {}
    var mic = micBtn();
    if (mic && mic.classList.contains('listening')) { try { mic.click(); } catch (e) {} }
    var v = selfVideo(); var cam = camBtn();
    if (v && cam && !v.classList.contains('hidden') && v.srcObject) { try { cam.click(); } catch (e) {} }
    if (sc) sc.classList.add('tl-ended');
    var btn = $('#tl-end-call');
    if (btn) { btn.textContent = '▶ Retomar chamada'; btn.classList.add('tl-resume'); }
    setCaption('Chamada encerrada.', 'Toque em “Retomar chamada” para voltar a falar com o professor.');
  }
  function resumeCall() {
    var sc = screen(); TL.callEnded = false;
    if (sc) sc.classList.remove('tl-ended');
    var btn = $('#tl-end-call');
    if (btn) { btn.textContent = '📞 Encerrar chamada'; btn.classList.remove('tl-resume'); }
    var last = TL.lastCaption;
    if (last && last.text && last.text !== 'Chamada encerrada.') setCaption(last.text, last.tr);
    else setCaption('Olá! Toque em “Falar com o professor” para conversar.', '');
    setExpr('tl-smile', 2500);
  }
  window.endVideoCall = endCall;
  window.startVideoCall = resumeCall;
  function ensureEndCall() {
    var controls = $('.vc-controls');
    if (!controls || $('#tl-end-call')) return;
    var b = document.createElement('button');
    b.id = 'tl-end-call'; b.type = 'button'; b.className = 'vc-control-btn';
    b.textContent = '📞 Encerrar chamada';
    b.title = 'Encerra a chamada: para a voz, o microfone e a câmera.';
    b.addEventListener('click', function () { if (TL.callEnded) resumeCall(); else endCall(); });
    controls.appendChild(b);
  }
  function ensureMouth() {
    var av = avatar();
    if (!av || $('.tl-mouth', av)) return;
    var m = document.createElement('div');
    m.className = 'tl-mouth'; m.setAttribute('aria-hidden', 'true');
    av.appendChild(m);
  }
  function mouth(open) {
    var m = $('.tl-mouth'); if (!m) return;
    if (open) { m.style.height = (5 + Math.random() * 12) + 'px'; m.style.width = (22 + Math.random() * 14) + 'px'; }
    else { m.style.height = '3px'; m.style.width = '22px'; }
  }
  function startMouth() {
    if (TL.mouthTimer) return;
    TL.mouthTimer = setInterval(function () {
      if (window.speechSynthesis && window.speechSynthesis.speaking) mouth(true); else stopMouth();
    }, 110);
  }
  function stopMouth() { if (TL.mouthTimer) { clearInterval(TL.mouthTimer); TL.mouthTimer = null; } mouth(false); }
  function setExpr(cls, ms) { var av = avatar(); if (!av) return; av.classList.add(cls); if (ms) setTimeout(function () { var a2 = avatar(); if (a2) a2.classList.remove(cls); }, ms); }
  function wrapGlobals() {
    if (typeof window.speak === 'function' && !TL.wrappedSpeak) {
      TL.wrappedSpeak = true;
      var origSpeak = window.speak;
      window.speak = function (text, lang, gender) {
        try {
          if (lang) TL.lang = lang;
          ensureMouth();
          var av = avatar();
          if (av) { av.classList.add('tl-speaking'); av.classList.remove('tl-listening', 'tl-thinking'); }
          if (!TL.lastCaption || TL.lastCaption.text !== String(text || '')) setCaption(String(text || ''), '');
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
    }
    if (typeof window.setSpeaking === 'function' && !TL.wrappedSetSpeaking) {
      TL.wrappedSetSpeaking = true;
      var origSetSpeaking = window.setSpeaking;
      window.setSpeaking = function (on) {
        var r = origSetSpeaking.apply(this, arguments);
        try {
          var av = avatar(); if (av) av.classList.toggle('tl-speaking', !!on);
          var els = captionEls(); if (els) els.cap.classList.toggle('tl-caption-speaking', !!on);
          if (!on) stopMouth();
        } catch (e) {}
        return r;
      };
    }
    if (typeof window.fetch === 'function' && !TL.wrappedFetch) {
      TL.wrappedFetch = true;
      var origFetch = window.fetch;
      window.fetch = function (input, init) {
        var url = typeof input === 'string' ? input : (input && input.url) || '';
        var method = (init && init.method) || (input && input.method) || 'GET';
        var isChat = url.indexOf('/api/chat') !== -1 && String(method).toUpperCase() === 'POST';
        if (!isChat) return origFetch.apply(this, arguments);
        var self = this, args = arguments;
        var attempt = function () { return origFetch.apply(self, args); };
        var retryOnce = function () { return new Promise(function (resolve) { setTimeout(function () { resolve(attempt()); }, 900); }); };
        return attempt().then(function (res) {
          if (res && (res.status === 503 || res.status === 502 || res.status === 504)) return retryOnce();
          return res;
        }).catch(function () { return retryOnce(); });
      };
    }
  }
  function ensureMic() {
    var controls = $('.vc-controls');
    if (!controls || $('#tl-mic')) return;
    var b = document.createElement('button');
    b.id = 'tl-mic'; b.type = 'button'; b.className = 'vc-control-btn';
    b.textContent = '🎙️ Falar com o professor';
    b.title = 'Fale no idioma estudado: o professor escuta e responde por voz e texto.';
    b.addEventListener('click', toggleListen);
    controls.insertBefore(b, controls.firstChild);
  }
  function syncMicBtn() {
    var btn = $('#tl-mic'); var mic = micBtn();
    if (!btn || !mic) return;
    var on = mic.classList.contains('listening');
    btn.classList.toggle('listening', on);
    btn.textContent = on ? '⏹️ Parar de ouvir' : '🎙️ Falar com o professor';
    var av = avatar(); if (av) av.classList.toggle('tl-listening', on);
  }
  function syncCamBtn() {
    var cam = camBtn(); var v = selfVideo();
    if (!cam || !v) return;
    var on = !v.classList.contains('hidden') && !!v.srcObject;
    cam.classList.toggle('off', !on);
    cam.classList.toggle('on', on);
    if (!on) setSelfPlaceholder();
  }
  function toggleListen() {
    var mic = micBtn();
    if (mic) { mic.click(); return; }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var btn = $('#tl-mic'); var note = $('#vc-mic-status');
    if (!SR) { if (note) note.textContent = 'Reconhecimento de voz indisponível neste navegador. Digite sua resposta.'; return; }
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
      if (btn) { btn.textContent = '🎙️ Falar com o professor'; btn.classList.remove('listening'); }
      if (note) note.textContent = 'Não consegui ouvir. Tente de novo ou digite sua resposta.';
    };
    rec.onend = function () {
      TL.listening = false;
      if (btn) { btn.textContent = '🎙️ Falar com o professor'; btn.classList.remove('listening'); }
    };
    try {
      rec.start(); TL.listening = true;
      if (btn) { btn.textContent = '⏹️ Parar de ouvir'; btn.classList.add('listening'); }
    } catch (e) { TL.listening = false; }
  }
  function observeChat() {
    var box = chatBox();
    if (!box || TL.chatBoxEl === box) return;
    if (TL.chatObs) { try { TL.chatObs.disconnect(); } catch (e) {} }
    TL.chatBoxEl = box;
    TL.chatObs = new MutationObserver(function (mutations) {
      mutations.forEach(function (mu) {
        mu.addedNodes.forEach(function (node) {
          if (!node || !node.classList) return;
          if (node.classList.contains('chat-char')) {
            var body = node.children && node.children[1];
            var text = body ? body.textContent.trim() : '';
            var trEl = node.querySelector('.chat-translation');
            var tr = trEl ? trEl.textContent.trim() : '';
            if (text) setCaption(text, tr);
            if (!TL.greeted) { TL.greeted = true; setExpr('tl-wave', 1500); setExpr('tl-smile', 2600); }
            praiseCheck();
          } else if (node.classList.contains('chat-user')) {
            setExpr('tl-listening', 1800);
          } else if (node.classList.contains('chat-typing')) {
            setExpr('tl-thinking', 2000);
          }
        });
      });
    });
    TL.chatObs.observe(box, { childList: true });
  }
  function observeMic() {
    var mic = micBtn();
    if (!mic || TL.micEl === mic) return;
    if (TL.micObs) { try { TL.micObs.disconnect(); } catch (e) {} }
    TL.micEl = mic;
    TL.micObs = new MutationObserver(function () { syncMicBtn(); });
    TL.micObs.observe(mic, { attributes: true, attributeFilter: ['class'] });
  }
  function observeCam() {
    var v = selfVideo();
    if (!v || TL.camVideoEl === v) return;
    if (TL.camObs) { try { TL.camObs.disconnect(); } catch (e) {} }
    TL.camVideoEl = v;
    TL.camObs = new MutationObserver(function () { syncCamBtn(); });
    TL.camObs.observe(v, { attributes: true, attributeFilter: ['class'] });
    var cam = camBtn();
    if (cam && !cam.dataset.tlCam) { cam.dataset.tlCam = '1'; cam.addEventListener('click', function () { setTimeout(syncCamBtn, 500); }); }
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
  function initScreen() {
    var sc = screen();
    if (!sc) return;
    ensureCaption(); ensureLiveBadge(); ensureEndCall(); ensureMic(); setSelfPlaceholder();
    observeChat(); observeMic(); observeCam();
    if (!TL.greeted) {
      var first = $('.chat-msg.chat-char');
      if (first) {
        var body = first.children && first.children[1];
        var text = body ? body.textContent.trim() : '';
        var trEl = first.querySelector('.chat-translation');
        if (text) { setCaption(text, trEl ? trEl.textContent.trim() : ''); TL.greeted = true; setExpr('tl-wave', 1500); setExpr('tl-smile', 2600); }
      }
    }
  }
  setInterval(function () {
    try { wrapGlobals(); ensureMouth(); initScreen(); syncMicBtn(); syncCamBtn(); praiseCheck(); } catch (e) {}
  }, 800);
  setInterval(function () {
    var av = avatar(); if (!av || TL.callEnded) return;
    av.classList.add('tl-blink');
    setTimeout(function () { var a2 = avatar(); if (a2) a2.classList.remove('tl-blink'); }, 320);
  }, 3800);
})();

/* Correcao: o retrato do professor nao pode continuar oval/circulo. O
   container antigo (.vc-avatar) tem border-radius de 50% e borda dourada
   no styles.css; este bloco final remove o circulo, tira o selo "Você"
   duplicado do PiP e alinha a legenda a esquerda. */
(function () {
  'use strict';
  var css = [
    '.vc-screen .vc-avatar{border:none!important;border-radius:24px!important;overflow:visible!important;background:transparent!important;box-shadow:none!important;outline:none!important}',
    '.vc-screen .vc-avatar img{border-radius:24px!important}',
    '.vc-screen .vc-selfview::after{content:none!important}',
    '.vc-caption{text-align:left}'
  ].join('\n');
  var s = document.createElement('style');
  s.id = 'tl-style-fix';
  s.textContent = css;
  document.head.appendChild(s);
})();

/* Correcao 2: centralizar as iniciais do aluno no PiP (a legenda do
   placeholder ficava escondida atras do elemento de video) e subir a
   boca animada para a altura da boca do retrato. */
(function () {
  'use strict';
  var css = [
    '.vc-screen .vc-selfview video.hidden{display:none!important}',
    '.vc-screen .vc-selfview .vc-self-placeholder{position:absolute!important;inset:0!important;display:flex!important;align-items:center!important;justify-content:center!important;z-index:3!important;font-size:22px!important;font-weight:800!important;color:#fff!important;text-align:center!important;padding:6px!important}',
    '.vc-avatar .tl-mouth{top:54%!important}'
  ].join('\n');
  var s = document.createElement('style');
  s.id = 'tl-style-fix2';
  s.textContent = css;
  document.head.appendChild(s);
})();
