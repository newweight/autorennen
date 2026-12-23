// ============================================================
// „Klang & Film“ (23.12.2026): Fenster mit vier Reglern (Motor, Effekte, Umgebung, Musik), Musik an/aus und Wiederholung an/aus; dazu die Musik-Steuerung.
//   Knopf „🔊 Klang“ in der Fußleiste jedes Menüs und in der Pause. Gilt für alle vier Spiele zusammen (localStorage 'spiel.klang.v1'), je Rechner.
//   Musik: eigenes Stück je Spiel im Menü, Siegerstück bei Ergebnis und Siegerehrung; im Rennen und während des Zeitlupen-Films ist sie still.
// ============================================================
(function () {
  const R = window.Rennspiel, K = R && R.Klang; if (!K || !K.reglerSetzen || typeof document === 'undefined') return;
  const KEY = 'spiel.klang.v1', GR = [['motor', '🏎️', 'Motor'], ['effekte', '💥', 'Effekte'], ['umgebung', '🌳', 'Umgebung'], ['musik', '🎵', 'Musik']], M = { an: true }; K.musik = M;
  try { const w = JSON.parse(localStorage.getItem(KEY) || 'null'); if (w) { GR.forEach(([n]) => { if (typeof w[n] === 'number' && w[n] >= 0 && w[n] <= 1) K.regler[n] = w[n]; }); if (w.musikAn === false) M.an = false; } } catch (e) { /* egal */ }
  const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign({ musikAn: M.an }, K.regler))); } catch (e) { /* egal */ } };

  // ---------- Musik ----------
  const SPIEL = window.MONSTER ? 'monster' : window.LKW ? 'lkw' : window.MOTORRAD ? 'motorrad' : 'autorennen'; let stueck = null, seit = 0;
  const zeigt = (s) => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; };
  /** Welches Stück gehört zum Bildschirm? null = still. */
  M.soll = (sp) => { if (!M.an || document.hidden || (R.Zeitlupe && R.Zeitlupe.stand().V)) return null; const z = sp.zustand; if (z === 'menue') return 'musik_' + SPIEL; if (z === 'ergebnis' || z === 'pokal') return 'musik_sieg'; if ((window.MONSTER || window.LKW) && M.ende) return 'musik_sieg'; return null; };
  let takt = 0;
  K.musikBild = (sp) => {
    const j = performance.now(); if (j - takt < 200) return; takt = j; M.ende = zeigt('#mo-karte .mo-knoepfe') || zeigt('.jd-karte > div'); const s = M.soll(sp); if (s !== stueck) { if (stueck && K.loops.musik) K.schleife(stueck, 'musik', { laut: 0, weich: s ? 0.12 : 0.3 }); if (!stueck || !s || j - seit > 500) { stueck = s; seit = j; } if (s !== stueck) return; }
    if (stueck && j - seit > (stueck === 'musik_sieg' ? 3200 : 250)) K.schleife(stueck, 'musik', { laut: stueck === 'musik_sieg' ? 0.5 : 0.55, weich: 0.35, vorn: true });      // Siegerstück erst nach der Fanfare
    else if (!stueck && K.loops.musik) K.schleife(K.loops.musik.n, 'musik', { laut: 0, weich: 0.3 });
  };

  // ---------- Fenster ----------
  const CSS = '#kl-fenster{position:fixed;inset:0;z-index:600;display:flex;align-items:center;justify-content:center;background:rgba(6,9,24,.72);font:800 clamp(16px,2.3vh,22px) "Arial Rounded MT Bold",Arial,sans-serif;color:#fff}#kl-fenster .kl{width:min(34em,94vw);max-height:94vh;overflow:auto;box-sizing:border-box;padding:1.1em 1.3em 1.2em;border-radius:1.2em;background:#1b2450;border:.18em solid #fff;box-shadow:0 1em 3em rgba(0,0,0,.6)}#kl-fenster h2{margin:0 0 .5em;font-size:1.5em}#kl-fenster label{display:grid;grid-template-columns:8.4em 1fr 3.2em;align-items:center;gap:.7em;min-height:2.9em}#kl-fenster output{text-align:right;font-variant-numeric:tabular-nums}#kl-fenster input{width:100%;height:2.2em;margin:0;accent-color:#ffd23a;cursor:pointer;touch-action:none}#kl-fenster .kl-zeile{display:flex;flex-wrap:wrap;gap:.6em;margin-top:.8em}#kl-fenster button{font:inherit;color:#fff;background:#33407e;border:.13em solid #7d8bd0;border-radius:.8em;padding:.55em .9em;cursor:pointer;min-height:2.7em}#kl-fenster button[aria-pressed=true]{background:#1f9d55;border-color:#fff}#kl-fenster button.kl-zu{margin-left:auto;background:#ffd23a;border-color:#fff;color:#1a2550}#kl-fenster :focus-visible{outline:.18em solid #ffd23a;outline-offset:.12em}button.kl-knopf{font:inherit}@media (max-width:520px){#kl-fenster label{grid-template-columns:7em 1fr 2.8em}}';
  let el = null, probe = 0; const schalter = (id, t, an) => `<button data-kl="${id}" aria-pressed="${an}">${t}: ${an ? 'an' : 'aus'}</button>`;
  function zeichnen() { const Z = R.Zeitlupe; el.querySelector('.kl-zeile').innerHTML = schalter('ton', R.Audio.an ? '🔊 Ton' : '🔇 Ton', R.Audio.an) + schalter('musik', '🎵 Musik', M.an) + (Z ? schalter('film', '🎬 Wiederholung nach dem Rennen', Z.auto) : '') + '<button class="kl-zu" data-kl="zu">Fertig</button>'; }
  const HOERPROBE = { motor: () => K.spiel('knall0', { laut: 0.01 }), effekte: () => K.spiel('hupeKurz', { laut: 0.5 }), umgebung: () => K.spiel('jubelstoss', { laut: 0.4 }), musik() {} };
  function hoeren(n) { const j = performance.now(); if (j - probe < 350) return; probe = j; if (n === 'motor') { const l = Object.keys(K.motoren), m = l.length && K.motoren[l[0]], A = R.Audio; if (m && A._bereit()) { const C = A._ctx, q = C.createBufferSource(), g = C.createGain(), t = C.currentTime; q.buffer = m.last[2].b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.4, t + 0.05); g.gain.setTargetAtTime(0, t + 0.3, 0.08); q.playbackRate.setValueAtTime(0.9, t); q.playbackRate.linearRampToValueAtTime(1.35, t + 0.4); q.connect(g); g.connect(K.weg.motor); q.start(t); q.stop(t + 0.75); } } else HOERPROBE[n](); }
  K.fensterZu = () => { if (!el) return; el.remove(); el = null; };
  K.fenster = function () {
    if (el) return; try { R.Audio.start(); } catch (e) { /* egal */ } if (!document.getElementById('kl-stil')) { const s = document.createElement('style'); s.id = 'kl-stil'; s.textContent = CSS; document.head.appendChild(s); }
    el = document.createElement('div'); el.id = 'kl-fenster'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Klang und Film'); el.innerHTML = '<div class="kl"><h2>🔊 Klang & Film</h2>' + GR.map(([n, b, t]) => `<label><span>${b} ${t}</span><input type="range" min="0" max="100" step="5" value="${Math.round(K.regler[n] * 100)}" data-r="${n}" aria-label="Lautstärke ${t}"><output>${Math.round(K.regler[n] * 100)}</output></label>`).join('') + '<div class="kl-zeile"></div></div>'; document.body.appendChild(el); zeichnen();
    el.addEventListener('input', (e) => { const n = e.target.dataset.r; if (!n) return; K.reglerSetzen(n, e.target.value / 100); e.target.nextElementSibling.textContent = e.target.value; if (n === 'musik' && !M.an && +e.target.value > 0) { M.an = true; zeichnen(); } sichern(); hoeren(n); });
    el.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('[data-kl]'); if (!b) { if (e.target === el) K.fensterZu(); return; } const w = b.dataset.kl; if (w === 'zu') return K.fensterZu(); if (w === 'ton') R.Audio.schalten(); else if (w === 'musik') { M.an = !M.an; sichern(); } else if (w === 'film') R.Zeitlupe.autoSetzen(!R.Zeitlupe.auto); zeichnen(); const q = el.querySelector(`[data-kl="${w}"]`); if (q) q.focus(); return undefined; });
    el.querySelector('input').focus();
  };
  // Tasten gehören dem Fenster, solange es offen ist (das Menü darunter darf nicht mitblättern)
  ['keydown', 'keyup'].forEach((t) => window.addEventListener(t, (e) => { if (!el) return; e.stopImmediatePropagation(); if (t === 'keydown' && (e.code === 'Escape' || (e.code === 'Enter' && !(document.activeElement && document.activeElement.dataset.kl)))) { e.preventDefault(); K.fensterZu(); } }, true));

  // ---------- Knöpfe ----------
  function knopf(klasse, tag) { const b = document.createElement(tag || 'div'); b.className = klasse; b.dataset.klang = '1'; b.textContent = '🔊 Klang'; b.title = 'Lautstärke von Motor, Effekten, Umgebung und Musik · Wiederholung an/aus'; b.setAttribute('role', 'button'); b.addEventListener('click', (e) => { e.stopPropagation(); K.fenster(); }); return b; }
  const an = (Kl, fn) => { if (!Kl) return; const P = Kl.prototype, z = P.zeichnen; P.zeichnen = function () { const r = z.apply(this, arguments); try { fn(this.wurzel); } catch (e) { /* nur Knopf */ } return r; }; };
  an(R.Menue, (w) => { if (!w || w.querySelector('[data-klang]')) return; const mm = w.querySelector('.mm-unten'), f = w.querySelector('.m-fuss'); if (mm) mm.appendChild(knopf('kl-knopf', 'button')); else if (f) { const g = f.querySelector('[data-g1]'), k = knopf('knopf g1-gross'); if (g) g.after(k); else f.insertBefore(k, f.firstChild); } });
  an(R.PauseAnzeige, (w) => { const k = w && w.querySelector('.pause-karte'); if (k && !k.querySelector('[data-klang]')) k.appendChild(knopf('knopf blau')); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && K.loops.musik) K.schleife(K.loops.musik.n, 'musik', { laut: 0, weich: 0.1 }); });
})();
