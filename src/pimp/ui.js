// ============================================================
// Jonas Werkstatt – Bildschirm und Verdrahtung (läuft NACH main.js). Ein Bildschirm für Auto, Motorrad und Monstertruck.
//   Zwei Welten: 🎈 Freies Spielen (alles sofort da) und 🏆 Verdienen (Teile kosten Goldstücke). Welche im Rennen gilt, sagt P.modusFuer(spiel):
//     verdienen = Pokal, Letzter fliegt raus, K.-o.-Rallye, Kurz-Level, Monster-Rennen · frei = alles andere
//   Rennen: Look und Tuning kommen beim Aufstellen dran (R.SpassTuning.fuerTeilnehmer umhüllt), weg vor szeneAbbauen. Ohne gespeicherten Look ändert sich nichts.
//   Die alte Garage (Hupe, Stimme, Farben) bleibt über den Knopf „Hupe & mehr“ erreichbar.
// ============================================================
(function () {
  const R = window.Rennspiel, P = R && R.Pimp; if (!P || !P.Halle || !R.Spiel || !R.Menue || !R.carBuilder) return;
  const MONSTER = window.MONSTER === true, MOTO = window.MOTORRAD === true, ST = () => R.SpassTuning, G3 = () => (R.Moto && R.Moto.m3garage) || null, SP = R.Spiel.prototype, MP = R.Menue.prototype;
  const T_ART = { motor: ['🔧', 'Motor', 'schneller'], reifen: ['🛞', 'Reifen', 'mehr Halt'], bremsen: ['🛑', 'Bremsen', 'kürzer bremsen'] }, SCHAU = { lack: 'vorn', muster: 'seite', farbe2: 'seite', finish: 'vorn', felge: 'rad', licht: 'unten', dach: 'oben', heck: 'hinten', spur: 'hinten', schild: 'seite', tuning: 'ganz', mensch: 'vorn' }; if (P.SCHAU) Object.assign(SCHAU, P.SCHAU);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
  const klang = (n) => { try { if (R.Audio && R.Audio[n]) R.Audio[n](); } catch (e) { /* nur Ton */ } };

  P.modusFuer = function (sp) {
    if (MONSTER) return R.Monster && R.Monster.wahl !== R.Monster.arena.id ? 'verdient' : 'frei';
    const e = (sp && sp.einstellungen) || {}, s4 = sp && sp._s4Modus; return e.spielart === 'pokal' || e.spielart === 'elimination' || (sp && sp.pokal) || (s4 && (s4.art === 'ko' || s4.art === 'kurz')) ? 'verdient' : 'frei';
  };

  // ---------- Bildschirm ----------
  const CSS = `#werk{position:fixed;inset:0;z-index:400;background:#10131c;color:#fff;font:800 clamp(12px,2.05vh,20px)/1.2 Arial,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none}#werk canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}#werk button{font:inherit;color:#fff;background:#2a3152;border:.13em solid #4b568a;border-radius:.65em;padding:.42em .8em;cursor:pointer}#werk button:hover{background:#39427a}#werk button.an{background:#e0411f;border-color:#ffd23a}#werk button:focus-visible{outline:.16em solid #fff}#werk button[disabled]{opacity:.35;cursor:default}
.wk-oben{position:absolute;left:1.2vw;right:1.2vw;top:1.4vh;display:flex;align-items:flex-start;justify-content:space-between;gap:1vw;pointer-events:none}.wk-oben>*{pointer-events:auto}.wk-modus{display:flex;gap:.4em;background:rgba(18,22,42,.86);padding:.4em;border-radius:1em}.wk-gold{background:#ffc21a;color:#3a2200;border-radius:.8em;padding:.4em .8em;font-size:1.3em;white-space:nowrap}
.wk-wer{display:flex;align-items:center;gap:.35em;background:rgba(18,22,42,.86);padding:.4em .6em;border-radius:1em}.wk-wer b{min-width:4.6em;text-align:center;font-size:1.15em}
.wk-recht{position:absolute;right:1.2vw;top:10.5vh;bottom:12.5vh;width:min(37vw,31em);display:flex;gap:.6em;pointer-events:none}.wk-recht>*{pointer-events:auto}.wk-gruppen{display:flex;flex-direction:column;gap:.32em;overflow-y:auto;scrollbar-width:none}.wk-gruppen button{padding:.2em .45em;display:flex;align-items:center;gap:.4em;font-size:.86em;text-align:left;flex:1 0 auto;min-height:2.3em}.wk-gruppen span{font-size:1.45em;width:1.3em;text-align:center}
.wk-feld{flex:1;min-width:0;background:rgba(18,22,42,.9);border-radius:1em;padding:.7em;display:flex;flex-direction:column;gap:.5em}.wk-feld h2{margin:0;font-size:1.3em;color:#ffd23a}.wk-raster{display:grid;grid-template-columns:repeat(auto-fill,minmax(5.6em,1fr));gap:.45em;overflow-y:auto;align-content:start;flex:1;scrollbar-width:thin;touch-action:pan-y}
#werk .wk-t{position:relative;padding:.3em .2em .4em;display:flex;flex-direction:column;align-items:center;gap:.2em;font-size:.8em;min-height:5.7em;justify-content:flex-start}.wk-t i{display:block;width:2.9em;height:2.9em;border-radius:50%;border:.14em solid rgba(255,255,255,.5);font-style:normal;font-size:1.05em;line-height:2.75em;text-align:center;box-shadow:inset -.35em -.4em .6em rgba(0,0,0,.35),inset .3em .3em .5em rgba(255,255,255,.35)}.wk-t i.bild{border:0;border-radius:.4em;box-shadow:none;font-size:1.05em;background-size:contain}.wk-t i.emo{border:0;box-shadow:none;font-size:2em;width:auto;height:1.45em;line-height:1.45em}
.wk-t u{position:absolute;right:.25em;top:.25em;text-decoration:none;background:#ffc21a;color:#3a2200;border-radius:.5em;padding:.05em .35em;font-size:.95em}.wk-t u.ok{background:#2fa84a;color:#fff}#werk .wk-t.probe{border-color:#ffc21a;border-style:dashed}
#werk .wk-kauf{font-size:1.25em;background:#ffc21a;color:#3a2200;border-color:#fff}#werk .wk-kauf[disabled]{background:#5b6070;color:#dfe3ee;opacity:1}
.wk-unten{position:absolute;left:1.2vw;right:1.2vw;bottom:1.6vh;display:flex;align-items:center;justify-content:space-between;gap:.5em}.wk-unten>div{display:flex;gap:.4em;align-items:center}#werk .wk-fertig{background:#2fa84a;border-color:#fff;font-size:1.45em}
.wk-wagen{position:absolute;left:1.2vw;bottom:12.5vh;display:flex;align-items:center;gap:.4em;background:rgba(18,22,42,.86);padding:.4em .6em;border-radius:1em}.wk-wagen b{min-width:8em;text-align:center;font-size:1.2em}
.wk-looks{position:absolute;left:1.2vw;top:10.5vh;display:flex;flex-direction:column;gap:.32em;max-height:62vh;overflow-y:auto;scrollbar-width:none;touch-action:pan-y}.wk-looks button{text-align:left;padding:.25em .65em;font-size:.88em;background:rgba(30,36,66,.88)}.wk-looks span{font-size:1.3em;margin-right:.3em}
.wk-meld{position:absolute;left:31%;top:17%;transform:translateX(-50%);font-size:2em;text-shadow:0 .06em 0 #000,0 0 .4em #000;opacity:0;transition:opacity .25s;pointer-events:none;white-space:nowrap}.wk-meld.an{opacity:1}
.wk-tune{display:flex;flex-direction:column;gap:.7em}.wk-tune>div{background:#1f2646;border-radius:.8em;padding:.55em .7em}.wk-tune small{color:#aab4dc;font-weight:700;margin-left:.5em}.wk-st{display:flex;gap:.3em;margin-top:.4em;align-items:center}.wk-st s{flex:1;height:1.5em;border-radius:.35em;background:#39415f;text-decoration:none;cursor:pointer}.wk-st s.an{background:linear-gradient(#ffd23a,#ff7a1a)}
#werk.blind .wk-oben,#werk.blind .wk-recht,#werk.blind .wk-unten,#werk.blind .wk-wagen,#werk.blind .wk-looks{display:none}
@media (max-width:900px){.wk-gruppen button em{display:none}.wk-looks button em{display:none}.wk-recht{width:46vw}}.wk-gruppen em,.wk-looks em{font-style:normal}@media (orientation:portrait){.wk-recht{top:auto;height:38vh;width:auto;left:1.2vw;bottom:18vh}.wk-wagen{bottom:57vh}.wk-looks{max-height:26vh}.wk-unten{flex-wrap:wrap;justify-content:center}.wk-meld{left:50%}}`;
  let cssDa = false;
  const MUSTER_BILD = {};
  /** Kleines Bild eines Musters (Zeichnung, nicht der Shader). */
  function musterBild(t) {
    if (MUSTER_BILD[t.id]) return MUSTER_BILD[t.id]; const c = document.createElement('canvas'); c.width = c.height = 72; const g = c.getContext('2d'), A = '#e3202b', B = '#ffd23a'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, 72, 72, 12) : g.rect(0, 0, 72, 72); g.clip(); g.fillStyle = A; g.fillRect(0, 0, 72, 72); g.fillStyle = B;
    const stern = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }, herz = (x, y, r) => { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r); g.fill(); };
    const M = { streifen() { g.fillRect(22, 0, 11, 72); g.fillRect(39, 0, 11, 72); }, flammen() { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ff9a1e' : B; g.beginPath(); g.moveTo(0, i * 18); g.quadraticCurveTo(66 - i % 2 * 18, i * 18 + 9, 0, i * 18 + 18); g.fill(); } }, blitz() { g.beginPath(); [[40, 4], [18, 40], [34, 40], [26, 68], [54, 28], [38, 28]].forEach((p) => g.lineTo(p[0], p[1])); g.fill(); }, karo() { g.fillStyle = '#fff'; g.fillRect(0, 0, 72, 72); g.fillStyle = '#15171c'; for (let i = 0; i < 16; i++) if ((i + (i >> 2)) % 2) g.fillRect(i % 4 * 18, (i >> 2) * 18, 18, 18); }, zebra() { g.strokeStyle = '#15171c'; g.fillStyle = '#fff'; g.fillRect(0, 0, 72, 72); g.lineWidth = 7; for (let i = -1; i < 6; i++) { g.beginPath(); g.moveTo(i * 15, 0); g.quadraticCurveTo(i * 15 + 22, 36, i * 15 + 4, 72); g.stroke(); } }, tarn() { g.fillStyle = '#5d7a3a'; g.fillRect(0, 0, 72, 72); [['#3a4d26', 20, 18, 16], ['#a08a54', 52, 24, 14], ['#2a331c', 36, 52, 17], ['#a08a54', 10, 56, 11]].forEach((q) => { g.fillStyle = q[0]; g.beginPath(); g.ellipse(q[1], q[2], q[3], q[3] * 0.7, 0.5, 0, 7); g.fill(); }); }, punkte() { for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(10 + i % 4 * 18 + (i >> 2) % 2 * 9, 14 + (i >> 2) * 22, 6, 0, 7); g.fill(); } }, sterne() { stern(20, 22, 13); stern(52, 30, 13); stern(28, 54, 13); }, herzen() { herz(20, 22, 11); herz(52, 34, 11); herz(24, 54, 11); },
      verlauf() { const v = g.createLinearGradient(0, 0, 72, 0); v.addColorStop(0, A); v.addColorStop(1, B); g.fillStyle = v; g.fillRect(0, 0, 72, 72); }, schuppen() { g.strokeStyle = B; g.lineWidth = 3; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { g.beginPath(); g.arc(x * 16 + y % 2 * 8 - 4, y * 14, 9, 0, 3.15); g.stroke(); } }, regenbogen() { const v = g.createLinearGradient(0, 0, 72, 0); for (let i = 0; i <= 6; i++) v.addColorStop(i / 6, 'hsl(' + i * 55 + ',95%,55%)'); g.fillStyle = v; g.fillRect(0, 0, 72, 72); }, galaxie() { g.fillStyle = '#120a35'; g.fillRect(0, 0, 72, 72); const v = g.createRadialGradient(40, 34, 2, 40, 34, 36); v.addColorStop(0, '#c86bff'); v.addColorStop(1, 'rgba(40,20,120,0)'); g.fillStyle = v; g.fillRect(0, 0, 72, 72); g.fillStyle = '#fff'; for (let i = 0; i < 22; i++) g.fillRect((i * 37) % 71, (i * 53) % 69, 2, 2); }, lava() { g.fillStyle = '#1a0d0a'; g.fillRect(0, 0, 72, 72); g.strokeStyle = '#ff7a1a'; g.lineWidth = 5; [[0, 20, 30, 36, 72, 14], [10, 72, 30, 36, 50, 72], [30, 36, 44, 20, 40, 0]].forEach((q) => { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.lineTo(q[4], q[5]); g.stroke(); }); } };
    (M[t.id] || (() => { g.font = '900 40px Arial'; g.textAlign = 'center'; g.fillText('★', 36, 50); }))(); return (MUSTER_BILD[t.id] = c.toDataURL());
  }
  const EMO = { dach: { krone: '👑', muetze: '🎅', hasenohren: '🐰', hoerner: '😈', partyhut: '🥳', haiflosse: '🦈', propeller: '🚁', ente: '🦆', blaulicht: '🚨', donut: '🍩', fahne: '🚩', pizza: '🍕' }, heck: { spoiler: '🏎️', fluegel: '✈️', duese: '🚀', schluessel: '🗝️', engel: '🪽', fuchs: '🦊' }, spur: { feuer: '🔥', eis: '❄️', gift: '☣️', herzen: '💖', sterne: '⭐', blasen: '🫧', konfetti: '🎊', regenbogen: '🌈' }, finish: { matt: '🌫️', metallic: '🔩', perl: '🔮', glitzer: '✨', chrom: '🪞', neon: '💚' }, schild: { name: '🏷️', nummer: '🔢', beides: '📛' } };

  P.Bildschirm = class {
    constructor(menue) { this.m = menue; this.sichtbar = false; this.gruppe = 'lack'; this.modus = 'frei'; this.slot = 0; this.fokus = 0; try { if (localStorage.getItem('werkstatt.modus') === 'verdient') this.modus = 'verdient'; } catch (e) { /* egal */ } }
    get e() { return this.m.e; }
    get name() { return this.e.fahrer[this.slot]; }
    wagen() { const l = MONSTER ? R.carCatalog.filter((a) => a.karosserie === 'monster') : R.carCatalog.waehlbare(); return l; }
    oeffnen() {
      if (!cssDa) { cssDa = true; const s = document.createElement('style'); s.textContent = CSS + (P.W ? P.W.CSS : '') + (P.SERIOES ? '.wk-gruppen{gap:.1em}#werk .wk-gruppen button{padding:0 .45em;font-size:.76em;flex:1 1 0;min-height:1.55em;max-height:2.5em;line-height:1}' : ''); document.head.appendChild(s); }
      const w = this.el = document.createElement('div'); w.id = 'werk'; w.innerHTML = '<canvas></canvas><div class="wk-ui"></div><div class="wk-meld"></div>'; document.body.appendChild(w); this.ui = w.querySelector('.wk-ui'); this.sichtbar = true; P.offen = this; this.slot = 0;
      try { this.h = new P.Halle(w.querySelector('canvas')); } catch (e) { console.error('Werkstatt:', e); this.zu(); return false; }
      const l = this.wagen(); this.id = (l.find((a) => a.id === this.e.autoIds[0]) || l[0]).id; this.licht = 'tag'; this.laden(); this.h.name(this.name); this.h.blick('ganz', true); this.bauen(false); this.zeichnen(); if (this.modus === 'verdient') this.startgeld(); if (P.alteTeileErstatten) { const n = P.alteTeileErstatten(this.name); if (n) this.meld('🪙 ' + n + ' zurück für alte Teile'); }
      this.ev = [['pointerdown', (ev) => { if (ev.target.tagName === 'CANVAS') { this.zieh = [ev.clientX, ev.clientY]; w.classList.remove('blind'); } }], ['pointermove', (ev) => { if (this.zieh) { this.h.ziehen(ev.clientX - this.zieh[0], ev.clientY - this.zieh[1]); this.zieh = [ev.clientX, ev.clientY]; } }], ['pointerup', () => { this.zieh = null; }], ['pointercancel', () => { this.zieh = null; }], ['click', (ev) => { const b = ev.target.closest('[data-w]'); if (b && !b.disabled) this.tu(b.dataset.w); }]]; this.ev.forEach(([n, f]) => w.addEventListener(n, f));
      this.rad = (ev) => { if (ev.target.tagName === 'CANVAS') { ev.preventDefault(); this.h.zoomen(ev.deltaY); } }; w.addEventListener('wheel', this.rad, { passive: false }); this.gr = () => this.platz(); window.addEventListener('resize', this.gr); this.platz();
      let vor = performance.now(); const lauf = (t) => { if (!this.sichtbar) return; this._raf = requestAnimationFrame(lauf); const dt = Math.min(0.05, Math.max(0, (t - vor) / 1000)); vor = t; try { this.h.bild(dt); } catch (e) { if (!this._f) { this._f = true; console.error('Werkstatt (Bild):', e); } } }; this._raf = requestAnimationFrame(lauf); return true;
    }
    platz() { const hoch = window.innerHeight > window.innerWidth; this.h.groesse(hoch ? [0, window.innerHeight * 0.36] : [Math.min(window.innerWidth * 0.37, 620) - window.innerWidth * 0.08, 0]); }
    laden() { this.look = P.look(this.name, this.id, this.modus); this.probe = null; }
    tuning() { const t = this.modus === 'frei' ? (this.look.t || {}) : ST() ? ST().stufen(this.name, this.id) : {}; return { motor: t.motor || 0, reifen: t.reifen || 0, bremsen: t.bremsen || 0 }; }
    /** Fahrzeug mit aktuellem Look (oder Anprobe) in die Halle stellen. */
    bauen(spruehen) {
      const auto = this.wagen().find((a) => a.id === this.id), g = R.Garage ? R.Garage.fahrzeugWerte(this.name, this.id) : null, G = G3(); let a = auto; if (MOTO && G) a = G.stilAuto(auto, G.stilHolen(this.name, this.id));
      const l = Object.assign({}, this.look, this.probe ? { [this.probe[0]]: this.probe[1] } : {}), t = this.tuning(); this.h.fahrzeug(auto, l, { auto: a, farbe: g && g.farbe, tuning: ST() && !MONSTER ? t : null, fahrer: this.name, spruehen: !!spruehen });
    }
    meld(t) { const m = this.el && this.el.querySelector('.wk-meld'); if (!m) return; m.textContent = t; m.classList.add('an'); clearTimeout(this._mt); this._mt = setTimeout(() => m.classList.remove('an'), 1600); }
    startgeld() { const n = P.startgeld(this.name); if (n) { this.meld('🪙 ' + n + ' Goldstücke zum Start!'); this.zeichnen(); } }
    gruppen() { const formel = P.W && (this.wagen().find((a) => a.id === this.id) || {}).karosserie === 'formel', gr = formel ? P.GRUPPEN.filter((q) => !P.W.FORMEL_AUS.includes(q[0])) : P.GRUPPEN; if (P.SERIOES && ST()) return [['tuning', '🐎', 'Motor & PS']].concat(gr, MOTO && G3() ? [['mensch', '🪖', 'Fahrer']] : []); return P.GRUPPEN.concat(MOTO && G3() ? [['mensch', '🪖', 'Fahrer']] : [], ST() ? [['tuning', '⚙️', 'Tuning']] : []); }
    sichern() { P.setzen(this.name, this.id, this.modus, this.look); }
    tu(a) {
      const [was, x, y] = a.split(':'), V = this.modus === 'verdient', h = this.h;
      if (was === 'zu') return this.zu(); if (was === 'gruppe') { this.gruppe = x; this.fokus = 0; if (this.probe) { this.probe = null; this.bauen(false); } h.blick(SCHAU[x] || 'ganz'); klang('menueKlick'); }
      else if (was === 'modus') { this.modus = x; try { localStorage.setItem('werkstatt.modus', x); } catch (e) { /* egal */ } this.laden(); this.bauen(true); if (x === 'verdient') this.startgeld(); klang('menueKlick'); }
      else if (was === 'teil') { this.waehlen(x, y || null); return; }
      else if (was === 'kauf' && this.probe) { const [g, id] = this.probe, r = P.kaufen(this.name, g, id); if (!r.ok) { this.meld('Noch ' + r.fehlt + ' 🪙 sammeln!'); return; } this.look[g] = id; this.probe = null; this.sichern(); this.bauen(true); h.funkeln = 1.2; this.meld('🎉 Gekauft!'); klang('runde'); }
      else if (was === 'look') { const L = P.LOOKS[+x], l = {}; let fehlt = 0; Object.keys(L.l).forEach((g) => { const id = L.l[g]; if (!id) return; if (V && !P.besitzt(this.name, g, id)) fehlt++; else l[g] = id; }); if (V && fehlt === Object.keys(L.l).filter((g) => L.l[g]).length) { this.meld('Dafür fehlen dir noch die Teile'); return; } this.look = Object.assign({}, this.look.t ? { t: this.look.t } : {}, this.look.nr ? { nr: this.look.nr } : {}, l); this.probe = null; this.sichern(); h.blick('vorn'); this.bauen(true); h.spurZeigen = 1.4; this.meld(L.emoji + ' ' + L.name + (V && fehlt ? ' – ' + fehlt + ' Teile fehlen noch' : '!')); klang('runde'); }
      else if (was === 'zufall') { const l = P.zufall(Math.random, V ? (g, id) => P.besitzt(this.name, g, id) : null); if (this.look.t) l.t = this.look.t; if (this.look.nr) l.nr = this.look.nr; if (this.look.schild) l.schild = this.look.schild; this.look = l; this.probe = null; this.sichern(); h.blick('ganz'); this.bauen(true); h.funkeln = 0.8; klang('menueKlick'); }
      else if (was === 'leer') { this.look = this.look.t ? { t: this.look.t } : {}; this.probe = null; this.sichern(); this.bauen(true); this.meld('🧽 Alles wieder wie neu'); }
      else if (was === 'wagen') { const l = this.wagen(), i = l.findIndex((q) => q.id === this.id); this.id = l[(i + +x + l.length) % l.length].id; this.laden(); this.bauen(false); h.blick(SCHAU[this.gruppe]); klang('menueKlick'); }
      else if (was === 'fahrer') { const l = R.config.fahrer.map((f) => f.name), z = this.e.modus === 'zwei', andere = z ? this.e.fahrer[1 - this.slot] : null; let i = l.indexOf(this.name); do { i = (i + +x + l.length) % l.length; } while (l[i] === andere); this.e.fahrer[this.slot] = l[i]; this.laden(); h.name(this.name); this.bauen(false); if (V) this.startgeld(); }
      else if (was === 'slot') { this.e.autoIds[this.slot] = this.id; this.slot = +x; const l = this.wagen(); this.id = (l.find((q) => q.id === this.e.autoIds[this.slot]) || l[0]).id; this.laden(); h.name(this.name); this.bauen(false); if (V) this.startgeld(); }
      else if (was === 'heben') { h.heben(); if (h.hochZ) h.blick('unten'); else h.blick('ganz'); klang('menueKlick'); }
      else if (was === 'licht') { this.licht = { tag: 'nacht', nacht: 'disco', disco: 'tag' }[this.licht]; h.licht(this.licht); }
      else if (was === 'dreh') h.drehen = !h.drehen;
      else if (was === 'foto') { const u = h.foto(), k = document.createElement('a'); k.href = u; k.download = 'Werkstatt ' + this.name + '.png'; k.click(); this.meld('📸 Foto gespeichert!'); }
      else if (was === 'schau') { this.el.classList.add('blind'); h.drehen = true; h.blick('ganz'); return; }
      else if (was === 'nr') { this.look.nr = Math.max(1, Math.min(99, (this.look.nr || 7) + +x)); if (!this.look.schild || this.look.schild === 'name') { if (!V || P.besitzt(this.name, 'schild', 'nummer')) this.look.schild = 'nummer'; } this.sichern(); this.bauen(false); }
      else if (was === 'tune') { const s = ST(); if (!V) { const t = this.tuning(); t[x] = t[x] === +y ? +y - 1 : +y; this.look.t = t; this.sichern(); } else { const alt = s.stufen(this.name, this.id)[x]; if (+y <= alt) { if (+y === alt) { s.rueckgaengig(this.name, this.id, x); this.meld('Goldstücke zurück'); } } else { const r = s.kaufen(this.name, this.id, x); if (!r.ok) { this.meld('Noch ' + Math.max(1, (r.kosten || 0) - (r.konto || 0)) + ' 🪙 sammeln!'); return; } klang('runde'); } } h.funkeln = 0.6; this.bauen(false); }
      else if (was === 'mensch') { const G = G3(); G.stilSetzen(this.name, this.id, { [x]: y === '' ? null : +y }); this.bauen(false); }
      else if (was === 'alt') { this.zu(true); this.m._garageAlt(); return; }
      this.zeichnen();
    }
    waehlen(g, id) {
      const V = this.modus === 'verdient', h = this.h; klang('menueKlick'); h.blick(SCHAU[g]);
      if (V && id && !P.besitzt(this.name, g, id)) { this.probe = this.probe && this.probe[0] === g && this.probe[1] === id ? null : [g, id]; this.bauen(true); }
      else { if (this.look[g] === id && !this.probe) id = null; this.probe = null; if (id) this.look[g] = id; else delete this.look[g]; if (g === 'farbe2' && id && !this.look.muster) this.meld('Erst ein Muster aussuchen 😉'); this.sichern(); this.bauen(/lack|muster|farbe2|finish/.test(g)); }
      if (g === 'spur' && (id || this.probe)) h.spurZeigen = 2.2; if (g === 'auspuff') this.hoeren(); this.zeichnen();
    }
    /** Auspuff anhören: Motor kurz im Stand hochdrehen lassen (Anprobe zählt mit). */
    hoeren() {
      const A = R.Audio; clearInterval(this._rev); if (!A || !A.motorAnlegen || !P.auspuffKlang) return; const auto = this.wagen().find((a) => a.id === this.id), l = Object.assign({}, this.look, this.probe ? { [this.probe[0]]: this.probe[1] } : {}), ap = P.auspuffKlang(l);
      try {
        A.motorAnlegen('werkstatt', { auto, spieler: true }); const v = A._stimmen.get('werkstatt'), p = v.profil, da = performance.now(); let t0 = da, los = false; v.auspuff = ap; A.motorStumm(false); let knall = false;
        this._rev = setInterval(() => { if (!los) { los = !!(v.slot && v.slot.k.probe) || performance.now() - da > 4000; t0 = performance.now(); }      // erst im Leerlauf warten, bis der echte Motorklang fertig ist
          const t = (performance.now() - t0) / 1000, g = t < 0.35 ? 0 : t < 1.0 ? 1 : t < 1.45 ? 0 : t < 2.0 ? 1 : 0, z = t < 0.35 ? 0 : t < 1.0 ? (t - 0.35) / 0.65 * 0.62 : t < 1.45 ? 0.62 - (t - 1) / 0.45 * 0.4 : t < 2.0 ? 0.22 + (t - 1.45) / 0.55 * 0.62 : Math.max(0, 0.84 * (1 - (t - 2) / 0.8));
          if (t > 2.05 && !knall) { knall = true; if (A._gasWeg && ap) A._gasWeg(p, v, 0.8, A._jetzt()); } if (t > 3.1 || !this.sichtbar) { clearInterval(this._rev); A.motorEntfernen('werkstatt'); return; }
          A.motorUpdate('werkstatt', { tempo: 0, vMax: 60, gas: g, untergrund: 'strasse', abstand: 0, dt: 0.033, pan: 0, doppler: 1, drehzahl: p.leerlauf + (p.rpmMax - p.leerlauf) * z }); }, 33);
      } catch (e) { clearInterval(this._rev); /* nur Ton */ }
    }
    kachel(g, t) {
      const V = this.modus === 'verdient', hat = !V || P.besitzt(this.name, g, t.id), an = !this.probe || this.probe[0] !== g ? this.look[g] === t.id : false, pr = this.probe && this.probe[0] === g && this.probe[1] === t.id; let b;
      if (g === 'muster') b = `<i class="bild" style="background-image:url(${musterBild(t)})"></i>`; else if (t.bunt || t.nr === 20 || t.nr === 21) b = '<i style="background:conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)"></i>'; else if (t.hex !== undefined) b = `<i style="background:${hex(t.hex)}"></i>`; else b = `<i class="emo">${t.emo || (EMO[g] || {})[t.id] || '⭐'}</i>`;
      return `<button class="wk-t${an ? ' an' : ''}${pr ? ' probe' : ''}" data-w="teil:${g}:${t.id}">${b}${esc(t.name)}${P.W && P.W.TAB[g] ? P.W.zeile(P.W.teil(g, t.id)) : ''}${V ? (hat ? (t.preis ? '<u class="ok">✓</u>' : '') : `<u>🪙${t.preis}</u>`) : ''}</button>`;
    }
    feld() {
      const g = this.gruppe, V = this.modus === 'verdient', titel = (this.gruppen().find((q) => q[0] === g) || [])[2]; let k = '';
      if (g === 'tuning') { const t = this.tuning(), s = ST(); return `<h2>${P.SERIOES ? 'Motor & PS' : 'Tuning'}</h2><div class="wk-tune">${P.ps ? `<div>🐎 <b style="font-size:1.5em">${P.ps(this.wagen().find((q) => q.id === this.id), t.motor)} PS</b><small>${t.motor ? 'Serie ' + P.ps(this.wagen().find((q) => q.id === this.id), 0) + ' PS' : 'Serie'}</small></div>` : ''}${Object.keys(T_ART).map((a) => `<div>${T_ART[a][0]} ${T_ART[a][1]}<small>${T_ART[a][2]}</small><div class="wk-st">${[1, 2, 3, 4, 5].map((n) => `<s class="${t[a] >= n ? 'an' : ''}" data-w="tune:${a}:${n}"></s>`).join('')}</div>${V && t[a] < 5 ? `<button data-w="tune:${a}:${t[a] + 1}" style="margin-top:.45em">Stufe ${t[a] + 1} kaufen 🪙 ${s.preis(t[a])}</button>` : ''}</div>`).join('')}</div>${P.W ? P.W.tafel(this.wagen().find((q) => q.id === this.id), this.look, t) : ''}`; }
      if (g === 'mensch') { const G = G3(), s = G.stilHolen(this.name, this.id), reihe = (a, n) => `<h2>${n}</h2><div class="wk-raster" style="flex:0 1 auto">${G.FARBEN.map((f) => `<button class="wk-t${s[a] === f.hex ? ' an' : ''}" style="min-height:4em" data-w="mensch:${a}:${s[a] === f.hex ? '' : f.hex}"><i style="background:${hex(f.hex)}"></i></button>`).join('')}</div>`; return reihe('helm', 'Helm') + reihe('kombi', 'Anzug'); }
      k = P.TEILE[g].map((t) => this.kachel(g, t)).join('');
      const nr = g === 'schild' ? `<div class="wk-wer" style="justify-content:center"><button data-w="nr:-1">−</button><b>Nummer ${this.look.nr || 7}</b><button data-w="nr:1">+</button></div>` : '';
      let kauf = ''; if (V && this.probe && this.probe[0] === g) { const t = P.teil(g, this.probe[1]), geld = R.Garage.konto(this.name); kauf = `<button class="wk-kauf" data-w="kauf" ${geld < t.preis ? 'disabled' : ''}>${geld < t.preis ? 'Noch ' + (t.preis - geld) + ' 🪙 sammeln' : 'Kaufen für 🪙 ' + t.preis}</button>`; }
      const jetzt = Object.assign({}, this.look, this.probe ? { [this.probe[0]]: this.probe[1] } : {}), info = P.W ? (jetzt[g] && P.W.TAB[g] ? `<div class="wk-satz">${P.W.satz(g, jetzt[g])}</div>` : '') + P.W.tafel(this.wagen().find((q) => q.id === this.id), jetzt, this.tuning()) : '';
      return `<h2>${titel}</h2><div class="wk-raster">${k}</div>${nr}${info}${kauf}`;
    }
    zeichnen() {
      if (!this.sichtbar) return; const V = this.modus === 'verdient', e = this.e, zwei = e.modus === 'zwei', auto = this.wagen().find((a) => a.id === this.id), scr = this.ui.querySelector('.wk-raster'), sy = scr && this._sg === this.gruppe ? scr.scrollTop : 0; this._sg = this.gruppe;
      this.ui.innerHTML = `<div class="wk-oben"><div class="wk-modus"><button data-w="modus:frei" class="${V ? '' : 'an'}">🎈 Alles frei</button><button data-w="modus:verdient" class="${V ? 'an' : ''}">🏆 Verdienen</button></div>
<div class="wk-wer">${zwei ? `<button data-w="slot:0" class="${this.slot ? '' : 'an'}">Spieler 1</button><button data-w="slot:1" class="${this.slot ? 'an' : ''}">Spieler 2</button>` : ''}<button data-w="fahrer:-1" aria-label="Vorheriger Name">◀</button><b>${R.fahrerEmoji ? R.fahrerEmoji(this.name) : ''} ${esc(this.name)}</b><button data-w="fahrer:1" aria-label="Nächster Name">▶</button></div>
${V && R.Garage ? `<div class="wk-gold">🪙 ${R.Garage.konto(this.name)}</div>` : '<div></div>'}</div>
<div class="wk-looks">${P.LOOKS.map((l, i) => `<button data-w="look:${i}"><span>${l.emoji}</span><em>${l.name}</em></button>`).join('')}</div>
<div class="wk-wagen"><button data-w="wagen:-1" aria-label="Voriges Fahrzeug">◀</button><b>${auto.emoji && MONSTER ? auto.emoji + ' ' : ''}${esc(auto.generischerName || auto.name)}</b><button data-w="wagen:1" aria-label="Nächstes Fahrzeug">▶</button></div>
<div class="wk-recht"><div class="wk-gruppen">${this.gruppen().map(([g, m, n]) => `<button data-w="gruppe:${g}" class="${this.gruppe === g ? 'an' : ''}"><span>${m}</span><em>${n}</em></button>`).join('')}</div><div class="wk-feld">${this.feld()}</div></div>
<div class="wk-unten"><div><button data-w="zufall">🎲 Zufall</button><button data-w="leer">🧽 Zurück auf neu</button></div><div><button data-w="heben">🛠️ Hebebühne</button><button data-w="licht">${{ tag: '☀️ Tag', nacht: '🌙 Nacht', disco: '🪩 Disco' }[this.licht]}</button><button data-w="dreh" class="${this.h.drehen ? 'an' : ''}">🔄 Drehen</button><button data-w="schau">👀 Nur schauen</button><button data-w="foto">📸 Foto</button>${this.m._garageAlt ? '<button data-w="alt">🎤 Hupe & mehr</button>' : ''}</div><button class="wk-fertig" data-w="zu">✅ Fertig</button></div>`;
      const n = this.ui.querySelector('.wk-raster'); if (n && sy) n.scrollTop = sy;
    }
    /** Tasten: ← → ↑ ↓ Teil, Enter nehmen, Q/E Gruppe, A/D Fahrzeug, Z Zufall, H heben, L Licht, F Foto, M Welt, Esc fertig. */
    taste(c) {
      if (this.el.classList.contains('blind')) { this.el.classList.remove('blind'); this.h.drehen = false; this.zeichnen(); return true; }
      const K = { Escape: 'zu', KeyZ: 'zufall', KeyY: 'zufall', KeyH: 'heben', KeyL: 'licht', KeyF: 'foto', KeyA: 'wagen:-1', KeyD: 'wagen:1', KeyM: 'modus:' + (this.modus === 'frei' ? 'verdient' : 'frei') }; if (K[c]) { this.tu(K[c]); return true; }
      if (c === 'KeyQ' || c === 'KeyE') { const l = this.gruppen().map((g) => g[0]); this.tu('gruppe:' + l[(l.indexOf(this.gruppe) + (c === 'KeyQ' ? -1 : 1) + l.length) % l.length]); this.zeigFokus(); return true; }
      const b = [...this.ui.querySelectorAll('.wk-feld button')]; if (!b.length) return true; const sp = this.ui.querySelector('.wk-raster'), n = sp ? getComputedStyle(sp).gridTemplateColumns.split(' ').length : 1, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[c];
      if (d) { this.fokus = Math.max(0, Math.min(b.length - 1, this.fokus + d)); this.zeigFokus(); } else if (c === 'Enter' || c === 'Space' || c === 'NumpadEnter') { const k = b[Math.min(this.fokus, b.length - 1)], kauf = this.ui.querySelector('.wk-kauf'); this.tu(kauf && this.probe && k.dataset.w === 'teil:' + this.probe.join(':') && !kauf.disabled ? 'kauf' : k.dataset.w); this.zeigFokus(); } return true;
    }
    zeigFokus() { const b = [...this.ui.querySelectorAll('.wk-feld button')][this.fokus]; if (b) { b.focus({ preventScroll: true }); if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); } }
    zu(still) {
      this.sichtbar = false; P.offen = null; cancelAnimationFrame(this._raf); window.removeEventListener('resize', this.gr); if (this.id) this.e.autoIds[this.slot] = this.id; if (this.h) { try { this.h.zu(); } catch (e) { /* egal */ } } this.h = null; if (this.el) this.el.remove(); this.el = null; const m = this.m;
      if (m.spiel && m.spiel.einstellungenSpeichern) try { m.spiel.einstellungenSpeichern(); } catch (e) { /* egal */ } if (!still) { m.sichtbar = true; m.wurzel.style.display = ''; m.zeichnen(); }
    }
  };

  // ---------- Menü: Garage-Knopf öffnet die Werkstatt ----------
  const alteGarage = MP.garageOeffnen;
  if (!MONSTER && R.Garage && R.Garage.Bildschirm && alteGarage) MP._garageAlt = function () { this.garageUi = this._gUi || null; alteGarage.call(this); this._gUi = this.garageUi; };
  MP.garageOeffnen = function () {
    if (R.AutoVorschau) R.AutoVorschau.stoppen(); klang('menueKlick'); const w = this._werk || (this._werk = new P.Bildschirm(this)); this.garageUi = w; this.sichtbar = false; this.wurzel.style.display = 'none';
    if (!w.oeffnen() && this._garageAlt) { this.sichtbar = false; this.wurzel.style.display = 'none'; this._garageAlt(); }
  };
  if (MONSTER) window.addEventListener('keydown', (ev) => { if (!P.offen || !P.offen.sichtbar) return; ev.stopImmediatePropagation(); ev.preventDefault(); if (!ev.repeat || /^Arrow/.test(ev.code)) P.offen.taste(ev.code); }, true);

  // ---------- Rennen ----------
  const leer = (l) => !l || !P.GRUPPEN.some(([g]) => l[g]);
  function anmalen(sp, f, name, auto) { const l = MONSTER ? P.look(name, auto.id, P.modusFuer(sp)) : P.renn(name, auto.id).l; if (leer(l) || !f.mesh) return; try { f.pimp = P.anbauen(f.mesh, auto, l, { renderer: sp.renderer, fahrer: name }); (sp._pimp || (sp._pimp = [])).push(f); } catch (e) { console.error('Werkstatt (Rennen):', e); } }
  /** Online: Aussehen, das der Server für einen Teilnehmer geschickt hat, anbauen (anbauen() säubert die Angaben selbst). */
  P.onlineAnbauen = function (sp, f, look, name, auto) { if (!look || typeof look !== 'object' || leer(look)) return; try { f.pimp = P.anbauen(f.mesh, auto, look, { renderer: sp.renderer, fahrer: String(name || '').slice(0, 16) }); (sp._pimp || (sp._pimp = [])).push(f); } catch (e) { console.error('Werkstatt (online):', e); } };
  if (R.SpassTuning) { const alt = R.SpassTuning.fuerTeilnehmer; R.SpassTuning.fuerTeilnehmer = function (sp, f, i, ist, opt, namen, auto) {
    const ohne = () => { const t = P.SERIOES && f.mesh && f.mesh.getObjectByName('tuningTeile'); if (t) { t.parent.remove(t); t.geometry.dispose(); } };      // die angemalten Zusatzteile der alten Garage
    // Anbauteile wirken auch beim Fahren (pimp/wirkung.js): Menschen voll, Computer-Gegner mit einem Anteil des Mittels
    const teile = () => { if (!P.W || opt.tuning === false) return; const m = P.modusFuer(sp), W = P.W, sum = (n, id) => { const q = P.renn(n, id), l = Object.assign({}, q.l); if (m === 'verdient') Object.keys(l).forEach((g) => { if (g !== 't' && g !== 'nr' && !P.besitzt(q.name, g, l[g])) delete l[g]; }); return W.summe(l, R.carCatalog.find((a) => a.id === id)); };
      if (ist) { W.anwenden(f.vehicle, sum(namen[i], auto.id)); return; } const n = opt.spieler || 0; if (!n) return; if (!opt._teilePlan) { const s = { t: 0, z: 0, h: 0, b: 0, k: 0 }; for (let j = 0; j < n; j++) { const q = sum(namen[j], opt.autoIds && opt.autoIds[j]); Object.keys(s).forEach((k) => { s[k] += Math.max(0, q[k]) / n; }); } opt._teilePlan = s; }
      const an = ((R.config.spass.tuning || {}).kiAnteil || {})[opt.schwierigkeit]; W.anwenden(f.vehicle, opt._teilePlan, (an === undefined ? 0.6 : an) * 0.8); };
    try { teile(); } catch (e) { console.error('Werkstatt (Teile):', e); }
    if (!ist) { if (!MONSTER) { alt.apply(this, arguments); ohne(); } return; }
    try { const m = P.modusFuer(sp), S = R.SpassTuning, a = S.stufen(namen[i], auto.id), t = m === 'frei' ? (MONSTER ? P.look(namen[i], auto.id, 'frei') : P.renn(namen[i], auto.id).l).t : null;
      if (MONSTER || t) { const s = {}; ['motor', 'reifen', 'bremsen'].forEach((k) => { s[k] = Math.max((MONSTER || S.an()) ? a[k] || 0 : 0, (t && t[k]) || 0); }); if (s.motor + s.reifen + s.bremsen > 0 && S.anwenden(f.vehicle, s)) { f.tuning = s; if (!MONSTER && !P.SERIOES && f.mesh) S.teileAnbauen(f.mesh, auto, s); } } else alt.apply(this, arguments);
      ohne(); anmalen(sp, f, namen[i], auto); } catch (e) { console.error('Werkstatt (Tuning):', e); }
  }; }
  const abbauen = SP.szeneAbbauen; SP.szeneAbbauen = function () { if (R.Audio && R.Audio._stimmen) R.Audio._stimmen.forEach((v) => { v.auspuff = null; }); (this._pimp || []).forEach((f) => { try { f.pimp.weg(); } catch (e) { /* schon weg */ } f.pimp = null; }); this._pimp = null; if (this._pSpur) { if (this._pSpur.o.parent) this._pSpur.o.parent.remove(this._pSpur.o); this._pSpur.o.geometry.dispose(); this._pSpur.o.material.dispose(); this._pSpur = null; } return abbauen.apply(this, arguments); };
  let letzt = 0; const _v = typeof THREE !== 'undefined' ? new THREE.Vector3() : null, zeichnen = SP.zeichnen;
  SP.zeichnen = function () {
    if (P.offen) return undefined; const l = this._pimp, j = performance.now(), dt = this.pausiert ? 0 : Math.min(0.05, Math.max(0, (j - letzt) / 1000)); letzt = j;
    if (l && l.length && this.szene) {
      for (const f of l) { if (!f.pimp) continue; f.pimp.update(j / 1000); if (f.pimp.auspuffKlang && R.Audio && R.Audio._stimmen) { const st = R.Audio._stimmen.get(this.fahrzeuge.indexOf(f)); if (st) st.auspuff = f.pimp.auspuffKlang; } const v = f.vehicle, G = f.pimp;
        if (G.spur && dt > 0 && this.zustand === 'rennen' && v && v.letzteSteuerung && v.letzteSteuerung.gas > 0 && v.vLaengs > 6) { if (!this._pSpur) { this._pSpur = new P.Spur(420); this._pSpur.o.layers.disable(0); this._pSpur.o.layers.enable(10); this._pSpur.o.layers.enable(11);      /* nur die Fahrkameras, nicht der Rückspiegel */ this.szene.add(this._pSpur.o); } f._sp = Math.min(3, (f._sp || 0) + dt * 60); f.mesh.updateMatrixWorld(true);
          while (f._sp >= 1) { f._sp -= 1; _v.set(G.auspuff[0] + (Math.random() - 0.5) * 0.7, G.auspuff[1] + (Math.random() - 0.5) * 0.2, G.auspuff[2]).applyMatrix4(f.mesh.matrixWorld); const q = v.weltGeschwindigkeit(); this._pSpur.los(G.spur, _v.x, _v.y, _v.z, q.x * 0.35 + (Math.random() - 0.5), 0.4 + Math.random() * 0.9, q.z * 0.35 + (Math.random() - 0.5), window.MONSTER ? 2.4 : 1.1); } } }
      if (this._pSpur) this._pSpur.schritt(dt, this.renderer.domElement.height);
    }
    return zeichnen.apply(this, arguments);
  };
})();
