// ============================================================
// Monster Show (MT1) – ein Bildschirm statt fünf Menüschritte: 1 oder 2 Spieler, Truck und Fahrer wählen, los. Ersetzt R.Menue-Methoden zur Laufzeit.
//   Tasten: 1/2 Spielerzahl · Spieler 1 ←→ Truck, ↑↓ Name · Spieler 2 A/D Truck, W/S Name · Enter los
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (window.MONSTER !== true || !R || !R.Menue || !R.Monster) return;
  const M = R.Monster, P = R.Menue.prototype, T = M.trucks;
  const css = `#menue.mm{display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:1.2vh;padding:2.2vh 3vw;box-sizing:border-box;background:linear-gradient(rgba(16,18,34,.72),rgba(16,18,34,.35) 45%,rgba(16,18,34,.8));color:#fff;font:800 clamp(13px,2.3vh,24px)/1.2 Arial,sans-serif;overflow:auto}
.mm h1{margin:0;font-size:clamp(30px,8.4vh,86px);line-height:.95;font-weight:900;font-style:italic;color:#ffc21a;text-shadow:0 .05em 0 #a5220f,0 .1em 0 #16182a;transform:skewX(-6deg)}
.mm-zahl{display:flex;gap:.8em}.mm button,#mo-karte button{font:inherit;font-weight:900;color:#fff;background:#2a3152;border:.13em solid #59659a;border-radius:.6em;padding:.45em 1.1em;cursor:pointer}.mm button.an{background:#e0411f;border-color:#ffd23a}.mm button:focus-visible{outline:.15em solid #fff}
.mm-wahl{display:flex;gap:2vw;width:100%;justify-content:center}.mm-seite{flex:0 1 46vw;background:rgba(27,32,54,.9);border-radius:1em;padding:.7em 1em}.mm-kopf{display:flex;align-items:center;justify-content:space-between;margin-bottom:.5em}.mm-kopf span{font-size:1.3em}
.mm-kopf button{padding:.15em .6em}.mm-kopf kbd,.mm-hilfe kbd{font:inherit;font-size:.85em;color:#ffd23a;text-shadow:none;background:#111527;border:.08em solid #59659a;border-radius:.3em;padding:.05em .4em}
.mm-trucks{display:grid;grid-template-columns:repeat(4,1fr);gap:.5em}.mm-truck{padding:.3em!important;display:flex;flex-direction:column;align-items:center;min-width:0}.mm-truck img{width:100%;aspect-ratio:16/11;object-fit:contain}.mm-warte{width:100%;aspect-ratio:16/11;display:flex;align-items:center;justify-content:center;font-size:2.4em}.mm-truck.an{background:var(--f)!important;border-color:#fff!important}
.mm .mm-los{font-size:clamp(22px,5vh,52px);padding:.22em 1.4em;background:#2fa84a;border-color:#fff}.mm-unten{display:flex;align-items:center;justify-content:center;gap:1.6em;flex-wrap:wrap}.mm-grafik{display:flex;align-items:center;gap:.35em;background:rgba(27,32,54,.9);border-radius:.8em;padding:.4em .7em}.mm-grafik kbd{font:inherit;font-size:.85em;color:#ffd23a;background:#111527;border:.08em solid #59659a;border-radius:.3em;padding:.05em .4em}.mm-grafik button{padding:.3em .7em}
.mm-auto{color:#fff;text-decoration:none;background:#2a3152;border:.13em solid #59659a;border-radius:.6em;padding:.45em .9em}.mm-auto:hover,.mm-auto:focus-visible{background:#3a4478;border-color:#fff}
.mm-orte{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.35em;max-width:92vw}.mm-orte button{padding:.3em .6em}.mm-orte kbd{font:inherit;font-size:.85em;color:#ffd23a;background:#111527;border:.08em solid #59659a;border-radius:.3em;padding:.05em .4em}
.mm-unten kbd{font:inherit;font-size:.8em;color:#ffd23a;background:#111527;border:.08em solid #59659a;border-radius:.3em;padding:.05em .35em}.mm-hilfe{font-weight:700;text-align:center;font-size:.92em}
.mo-knoepfe{display:flex;gap:.8em;justify-content:center}#mo-karte button:first-child{background:#2fa84a;border-color:#fff}@media (orientation:portrait){.mm-wahl{flex-direction:column}.mm-seite{flex:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // Truck-Bilder einmal mit eigenem kleinen Renderer
  let bilder = null;
  /** Beim allerersten Menü erst zeichnen, die Bilder gleich danach (sonst wartet der Start darauf). */
  function bilderSpaeter(m) { if (bilder) return bilder; setTimeout(() => { bilderBauen(); if (m.sichtbar) m.zeichnen(); }, 60); return {}; }
  function bilderBauen() {
    if (bilder) return bilder; bilder = {};
    try {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(384, 264, false);
      const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(30, 384 / 264, 0.1, 60); s.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.5)); const d = new THREE.DirectionalLight(0xffffff, 1.8); d.position.set(-6, 9, -8); s.add(d);
      k.position.set(-7.6, 4.7, -10.6); k.lookAt(0.1, 2.05, 0);
      T.forEach((t) => { const m = R.sonderbauten.monster(R.carCatalog.find((a) => a.id === t.id)); s.add(m); r.render(s, k); bilder[t.id] = r.domElement.toDataURL('image/png'); s.remove(m); });
      r.dispose(); if (r.forceContextLoss) r.forceContextLoss();
    } catch (e) { console.error('Monster-Menü (Bilder):', e); }
    return bilder;
  }
  function pruefen(e) { if (!e) return; if (!Array.isArray(e.autoIds)) e.autoIds = []; [0, 1].forEach((i) => { if (!T.some((t) => t.id === e.autoIds[i])) e.autoIds[i] = T[i].id; }); }

  P.zeigen = function () {
    this.sichtbar = true; this.wurzel.style.display = ''; pruefen(this.e); Object.assign(this.e, M.EINST, M.wetterEinst()); hinten(this); this.zeichnen();
  };
  // ---------- Strecke wählen: Arena oder eine der Rennstrecken ----------
  const EMO = { wiese: '🌼', wald: '🌲', wueste: '🌵', fantasie: '🎁', dino: '🦕', alpen: '⛄', formel1: '🏁', mond: '🌙', unterwasser: '🐋', regenbogenland: '🌈' };
  const orte = () => R.trackCatalog.filter((d) => d.id === M.arena.id || R.themes[d.thema]);
  M.wahl = M.arena.id; try { const w = localStorage.getItem('monster.strecke'); if (R.trackCatalog.some((d) => d.id === w)) M.wahl = w; } catch (e) { /* egal */ }
  function hinten(m) { if (!orte().some((d) => d.id === M.wahl)) M.wahl = M.arena.id; Object.assign(m.e, M.einst(M.wahl)); m.spiel.menueHintergrund(M.wahl); if (R.Grafik) R.Grafik.setzen(R.Grafik.stufe); }
  function ort(m, id) { if (id === M.wahl) return; M.wahl = id; try { localStorage.setItem('monster.strecke', id); } catch (e) { /* egal */ } hinten(m); }
  const ortWahl = () => `<div class="mm-orte" role="group" aria-label="Strecke">${orte().map((d) => `<button data-a="ort:${d.id}" class="${M.wahl === d.id ? 'an' : ''}">${d.id === M.arena.id ? '🏟️ Jonas Stadion' : (EMO[d.id] || d.emoji || '') + ' ' + d.name}</button>`).join('')}<kbd>T</kbd></div>`;

  P.verstecken = function () { this.sichtbar = false; this.wurzel.style.display = 'none'; };
  P.zeichnen = function () {
    pruefen(this.e); const e = this.e, zwei = e.modus === 'zwei', b = bilderSpaeter(this), TASTE = [['←', '→', '↑'], ['A', 'D', 'W']];
    const seite = (i) => `<div class="mm-seite"><div class="mm-kopf"><span>${e.fahrer[i]}</span><button data-a="name:${i}" title="Anderer Name">Name ändern <kbd>${TASTE[i][2]}</kbd></button></div><div class="mm-trucks">` +
      T.map((t) => `<button class="mm-truck${e.autoIds[i] === t.id ? ' an' : ''}" style="--f:#${t.farbe.toString(16).padStart(6, '0')}" data-a="truck:${i}:${t.id}">${b[t.id] ? `<img alt="" src="${b[t.id]}">` : `<span class="mm-warte">${t.emoji}</span>`}${t.name}</button>`).join('') + `</div></div>`;
    this.wurzel.className = 'overlay menue mm';
    this.wurzel.innerHTML = `<h1>Jonas Monster Show</h1><div class="mm-zahl"><button data-a="zahl:solo" class="${zwei ? '' : 'an'}">1 Spieler</button><button data-a="zahl:zwei" class="${zwei ? 'an' : ''}">2 Spieler</button></div>` + ortWahl() +
      `<div class="mm-wahl">${zwei ? (R.config.tasten.zweiLinks === 1 ? seite(1) + seite(0) : seite(0) + seite(1)) : seite(0)}</div><div class="mm-unten"><button class="mm-los" data-a="los">Los geht’s!</button><button data-a="werkstatt">🔧 Werkstatt <kbd>P</kbd></button>${grafik()}${wetterKnoepfe()}<a class="mm-auto" href="Autorennen.html">🏎️ Zum Autorennen</a><a class="mm-auto" href="Spiele.html">🏠 Alle Spiele</a></div>` +
      `<div class="mm-hilfe">${M.wahl === M.arena.id ? 'Spring über Lava, Wasser und Stacheln! Ramm die anderen und den Robo-Dino. Kraft leer = ein Leben weg, 🩺 Arztkoffer hilft. 🎯 Schaff die Aufgaben für Extrapunkte. 🚛 Autotransporter NICHT plattmachen: −1000!' : 'Rennen: Alles darf kaputtgehen! Plattfahren und Tricks geben Turbo.'} In der Luft: ${zwei ? 'links <kbd>⇧ links</kbd>, rechts <kbd>⇧ rechts</kbd>' : '<kbd>⇧ Umschalt</kbd>'} = Backflip, mit Lenken = Fassrolle.</div>`;
  };
  const wetterKnoepfe = () => `<div class="mm-grafik" role="group" aria-label="Wetter"><span>Wetter <kbd>R</kbd></span>${M.WETTER.map((w) => `<button data-a="wetter:${w[0]}" title="${w[2]}" class="${M.wetterWahl === w[0] ? 'an' : ''}">${w[1]}</button>`).join('')}</div>`;
  function wetter(m, w) { M.wetterWahl = w; try { localStorage.setItem('monster.wetter', w); } catch (e) { /* egal */ } hinten(m); }
  /** Drei Grafik-Stufen nebeneinander (src/grafik/, Taste G schaltet weiter). */
  function grafik() { const G = R.Grafik; return G ? `<div class="mm-grafik" role="group" aria-label="Grafik"><span>Grafik <kbd>G</kbd></span>${G.auto ? `<button data-a="grafik:auto" class="${G.auto.an ? 'an' : ''}" title="Das Spiel sucht selbst die schönste Stufe, die auf diesem Rechner flüssig läuft">Auto</button>` : ''}${G.STUFEN.map((s) => `<button data-a="grafik:${s}" class="${G.stufe === s && !(G.auto && G.auto.an) ? 'an' : ''}">${G.NAMEN[s]}</button>`).join('')}</div>` : ''; }
  const blaettern = (l, x, d) => l[(l.indexOf(x) + d + l.length) % l.length];
  P.aktion = function (a) {
    const [was, i, id] = a.split(':'), e = this.e;
    if (was === 'los') { this.spiel.rennenStarten(); return; }
    if (was === 'werkstatt') { if (this.garageOeffnen) this.garageOeffnen(); return; }
    if (was === 'ort') ort(this, i); else if (was === 'wetter') wetter(this, i); else if (was === 'grafik') (R.Grafik.waehlen || R.Grafik.setzen)(i); else if (was === 'zahl') e.modus = i; else if (was === 'truck') e.autoIds[+i] = id; else if (was === 'name') name(e, +i, 1);
    this.zeichnen();
  };
  function name(e, i, d) { const l = R.config.fahrer.map((f) => f.name); let n = blaettern(l, e.fahrer[i], d); if (n === e.fahrer[1 - i]) n = blaettern(l, n, d); e.fahrer[i] = n; }
  P.taste = function (c) {
    const e = this.e, S = R.config.tasten.spieler;
    if (R.config.tasten.bestaetigen.includes(c)) { this.aktion('los'); return; }
    if (c === 'KeyG' && R.Grafik) { R.Grafik.weiter(); this.zeichnen(); return; }
    if (c === 'KeyP') { this.aktion('werkstatt'); return; }
    if (c === 'KeyR') { wetter(this, blaettern(M.WETTER.map((x) => x[0]), M.wetterWahl, 1)); this.zeichnen(); return; }
    if (c === 'KeyT') { const l = orte().map((d) => d.id); ort(this, blaettern(l, M.wahl, 1)); this.zeichnen(); return; }
    if (c === 'Digit1' || c === 'Digit2') { this.aktion('zahl:' + (c === 'Digit1' ? 'solo' : 'zwei')); return; }
    for (let i = 0; i < 2; i++) { const t = S[i], sp = e.modus === 'zwei' ? i : 0; if (c === t.links || c === t.rechts) { e.autoIds[sp] = blaettern(T.map((x) => x.id), e.autoIds[sp], c === t.links ? -1 : 1); this.zeichnen(); } else if (c === t.gas || c === t.bremse) { name(e, sp, c === t.gas ? 1 : -1); this.zeichnen(); } }
  };
})();
