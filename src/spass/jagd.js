// ============================================================
// Zwei neue Spielarten als Add-on (lädt nach allen Spaß-Modulen):
//   Autorennen „Räuber und Polizei“: allein bist du die Polizei und fängst in 3 Minuten so viele Räuber wie möglich; zu zweit flieht einer, der andere jagt, dann wird getauscht.
//     Fangen: dicht dranbleiben (unter 9 m) oder rammen füllt den Fang-Balken.
//   Motorrad „Trick-Duell“: zu zweit 2 Minuten lang Tricks, wer mehr Stuntpunkte hat, gewinnt.
//   Nur offline. J.kern ist ohne Browser testbar.
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R) return; const J = (R.Jagd = {});
  J.W = { nah: 9, weit: 26, fuellen: 0.3, leeren: 0.16, ramme: 0.22, zeit: 180, flucht: 90, vorsprung: 45 };
  J.kern = { neu: () => ({ balken: 0 }), schritt(k, d, stoss, dt) { const W = J.W; if (d < W.nah) k.balken += W.fuellen * (1 - 0.5 * d / W.nah) * dt; else if (d > W.weit) k.balken -= W.leeren * dt; k.balken += stoss * W.ramme; k.balken = Math.max(0, Math.min(1, k.balken)); return k.balken >= 1; } };
  /** Fairness: Der Räuber ist etwas langsamer als die Polizei; ist er weit weg, wartet er ein bisschen. Mit jedem Fang wird der nächste schneller. */
  J.tempo = (d, gefangen, zwei) => (zwei ? 0.95 : (d > 60 ? 0.5 : d > 25 ? 0.68 : 0.76) + Math.min(0.12, gefangen * 0.012));
  const MOTO = window.MOTORRAD === true; if (!R.Spiel || !R.Menue || typeof document === 'undefined' || window.MONSTER === true || window.LKW === true) return;
  const P = R.Spiel.prototype, MP = R.Menue.prototype, huelle = (o, name, fn) => { const alt = o[name]; o[name] = function (...a) { return fn.call(this, (...b) => alt.apply(this, b.length ? b : a), ...a); }; }, esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ton = (fn) => { try { const A = R.Audio; if (A && A._bereit && A._bereit()) fn(A); } catch (e) { /* nur Ton */ } };
  let G = null;      // laufendes Spiel
  const css = '.jd-oben{position:fixed;left:50%;top:1.2vh;transform:translateX(-50%);z-index:60;display:grid;gap:.3em;justify-items:center;color:#fff;font:900 clamp(15px,2.6vh,26px) Arial,sans-serif;pointer-events:none;text-align:center}.jd-zwei .jd-oben{left:49.4%;transform:translateX(-100%);justify-items:end;font-size:clamp(12px,2vh,20px);max-width:13em}.jd-zwei .jd-balken{width:9em}.jd-uhr{background:#141c3e;border:.12em solid #ffd23a;border-radius:.45em;padding:.15em .6em;font-size:1.3em}.jd-uhr.knapp{background:#b3231a}.jd-balken{width:13em;height:.85em;border-radius:.45em;background:#1b2347;border:.1em solid #fff9;overflow:hidden}.jd-balken i{display:block;height:100%;transform-origin:left;background:linear-gradient(90deg,#ffc21a,#ff3b30)}.jd-text{background:rgba(16,22,48,.8);border-radius:.5em;padding:.15em .7em;font-size:.8em}.jd-an .hud-platz,.jd-an .hud-runde,.jd-an .hud-zeiten,.jd-an .hud-spiegel{display:none!important}.jd-karte{position:fixed;inset:0;z-index:230;display:flex;align-items:center;justify-content:center;background:rgba(10,14,34,.66);color:#fff;font:800 clamp(16px,2.8vh,28px)/1.35 Arial,sans-serif;text-align:center}.jd-karte>div{background:#141c3e;border:.14em solid #ffd23a;border-radius:1em;padding:1em 1.8em;max-width:90vw}.jd-karte h1{margin:.1em 0 .3em;font-size:1.7em;color:#ffd23a}.jd-karte button{font:inherit;color:#fff;background:#2fa84a;border:.12em solid #fff;border-radius:.6em;padding:.4em 1.1em;margin:.5em .3em 0;cursor:pointer}.jd-karte button+button{background:#2f6fd0}.jd-menue{background:#123a8a!important}.jd-menue .pille{pointer-events:auto;cursor:pointer}';
  { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }
  const weg = () => { document.body.classList.remove('jd-an', 'jd-zwei'); document.querySelectorAll('.jd-oben,.jd-karte').forEach((e) => e.remove()); };

  // ---------- Start ----------
  J.starten = function (sp, art, runde) {
    weg();
    const e = sp.einstellungen, zwei = art === 'zwei', alt = JSON.parse(JSON.stringify(e)); R.trackCatalog.find((t) => t.id === e.streckeId) || (e.streckeId = 'wiese');
    const pol = R.carCatalog.find((a) => a.id === 'polizei'), war = pol && pol.waehlbar, ids = e.autoIds.slice(); let raeuber = -1;
    if (!MOTO) { if (pol) pol.waehlbar = true; raeuber = zwei ? (runde ? 1 : 0) : -1; for (let i = 0; i < 2; i++) if (i !== raeuber) ids[i] = 'polizei'; else if (ids[i] === 'polizei') ids[i] = 'bmw-m4'; }
    const opt = { modus: zwei ? 'zwei' : 'solo', spielart: 'rennen', gegner: MOTO ? 0 : zwei ? 0 : 1, runden: 20, autoIds: ids, polizei: false, schaden: false, tiere: false, geisterfahrer: false, krankenwagen: false, abschleppwagen: false, verkehr: 'aus', schwierigkeit: 'legende', nurRennautos: false }; if (MOTO) opt.stuntrennen = true;
    if (sp.menue && sp.menue.e) sp.menue.e.spassModus = ''; J.startet = true;
    try { sp.rennenStarten(opt, { temporaer: true }); } finally { J.startet = false; if (pol) pol.waehlbar = war; }
    const nun = sp.einstellungen; Object.keys(alt).forEach((k) => { nun[k] = alt[k]; }); try { sp.einstellungenSpeichern(); } catch (x) { /* egal */ } nun.fahrer = alt.fahrer;
    G = { art, zwei, runde: runde || 0, raeuber: MOTO ? -1 : zwei ? raeuber : 1, k: J.kern.neu(), rest: MOTO ? 120 : zwei ? J.W.flucht : J.W.zeit, gefangen: 0, zeit: 0, ende: false, vorher: runde ? J._erste : null, namen: alt.fahrer };
    document.body.classList.add('jd-an'); document.body.classList.toggle('jd-zwei', zwei); const d = document.createElement('div'); d.className = 'jd-oben'; d.innerHTML = `<div class="jd-uhr"></div>${MOTO ? '' : '<div class="jd-balken"><i></i></div>'}<div class="jd-text"></div>`; document.body.appendChild(d); G.el = { d, uhr: d.firstChild, bal: d.querySelector('.jd-balken i'), t: d.querySelector('.jd-text') };
    if (sp.rennen) sp.rennen.runden = 99;
    if (!MOTO) { const f = sp.fahrzeuge[G.raeuber]; if (f) { setzen(sp, f, J.W.vorsprung); G.basis = sp.fahrzeuge[zwei ? 1 - raeuber : 0].vehicle.daten.vMax; G.pfeil = zeiger(sp, f); } G.el.t.textContent = zwei ? '🦹 ' + G.namen[raeuber] + ' flieht · 🚓 ' + G.namen[1 - raeuber] + ' jagt' : '🚓 Fang die Räuber! Bleib dicht dran oder ramm sie'; }
    else G.el.t.textContent = '🌀 ' + G.namen[0] + ' gegen ' + G.namen[1] + ': Wer macht mehr Trick-Punkte?';
    sp.kameras.forEach((k) => { k._erstesMal = true; });
  };
  const zeiger = (sp, f) => { if (!f || !sp.szene || typeof THREE === 'undefined') return null; const m = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.3, 4), new THREE.MeshBasicMaterial({ color: 0xff3b30, fog: false })); m.rotation.x = Math.PI; m.name = 'jagdPfeil'; sp.szene.add(m); return m; };
  function setzen(sp, f, vor) { const st = sp.strecke, bei = sp.fahrzeuge[G.zwei ? 1 - G.raeuber : 0], n = st.abfrage(bei.vehicle.x, bei.vehicle.z, bei.index), s = st.spline.wrapS(n.s + vor), p = st.spline.punktBei(s); f.vehicle.setzen(p.x, p.z, Math.atan2(-p.tx, -p.tz)); f.vehicle.vLaengs = Math.max(0, bei.vehicle.vLaengs) * 0.9; f.vehicle.y = st.hoeheAn(p.x, p.z); f.index = -1; f.nah = null; const t = sp.rennen && sp.rennen.teilnehmer[sp.fahrzeuge.indexOf(f)]; if (t && sp.rennen.verfolgungSetzen) try { sp.rennen.verfolgungSetzen(t, p.x, p.z, s); } catch (e) { /* egal */ } if (f.driver && f.driver.zurueckgesetzt) f.driver.zurueckgesetzt(); sp._vorherAngleichen(f); }

  // ---------- Ablauf ----------
  huelle(P, 'rennenStarten', function (alt) { if (!J.startet) { G = null; weg(); } return alt(); });
  huelle(P, 'szeneAbbauen', function (alt) { if (!J.startet) { G = null; weg(); if (R.Audio && R.Audio.sirene) R.Audio.sirene(false); } return alt(); });
  huelle(P, 'physikSchritt', function (alt, dt) {
    alt(); if (!G || G.ende || this.zustand !== 'rennen' || !this.rennen || !this.rennen.gasErlaubt) return; G.zeit += dt; G.rest -= dt;
    if (!MOTO) {
      const r = this.fahrzeuge[G.raeuber], pi = G.zwei ? 1 - G.raeuber : 0, p = this.fahrzeuge[pi]; if (!r || !p) return; const d = Math.hypot(r.vehicle.x - p.vehicle.x, r.vehicle.z - p.vehicle.z) - 4; let st = 0; (this.stoesse || []).forEach((q) => { if (((q.a === pi && q.b === G.raeuber) || (q.b === pi && q.a === G.raeuber)) && q.staerke > 2.5 && !(G.sp > G.zeit)) { st = 1; G.sp = G.zeit + 0.8; } }); G.d = d; { const T = J.tempo(d, G.gefangen, G.zwei); r.vehicle.daten.vMax = G.basis * T; if (r.driver && r.driver.tempoFaktor) r.driver.tempoFaktor = Math.min(0.97, T); if (!G.zwei) { const m = G.basis * T; if (r.vehicle.vLaengs > m) r.vehicle.vLaengs = Math.max(m, r.vehicle.vLaengs - 12 * dt); } }
      if (!G.zwei && d > 260) { setzen(this, r, 90); this._meldung(0, '📡 Räuber gesichtet!', 1400); }
      if (J.kern.schritt(G.k, d, st, dt)) {
        ton((A) => A.ziel && A.ziel(1)); if (G.zwei) { ende(this); return; }
        G.gefangen++; G.k.balken = 0; this._meldung(0, '🚨 Räuber Nr. ' + G.gefangen + ' gefangen!', 1900); setzen(this, r, 110); }
    }
    if (G.rest <= 0) ende(this);
  });
  const punkte = (sp, i) => { const z = sp.stunt && sp.stunt.fz[i]; return z ? Math.round(z.punkte || 0) : 0; };
  function ende(sp) {
    G.ende = true; const n = G.namen; let titel, text, knopf = ['Nochmal (Enter)', 'nochmal'], gold = {}; if (R.Audio && R.Audio.sirene) R.Audio.sirene(false);
    if (MOTO) { const a = punkte(sp, 0), b = punkte(sp, 1), g = a === b ? -1 : a > b ? 0 : 1; titel = g < 0 ? '🤝 Unentschieden!' : '🏆 ' + n[g] + ' gewinnt das Trick-Duell!'; text = `${esc(n[0])}: <b>${a}</b> Punkte · ${esc(n[1])}: <b>${b}</b> Punkte`; gold[n[0]] = g === 0 ? 20 : 10; gold[n[1]] = g === 1 ? 20 : 10; }
    else if (!G.zwei) { const c = G.gefangen; titel = c ? '🚓 ' + c + (c === 1 ? ' Räuber' : ' Räuber') + ' gefangen!' : '🦹 Der Räuber ist entkommen!'; let rek = 0; try { rek = +localStorage.getItem('jagd.rekord') || 0; if (c > rek) localStorage.setItem('jagd.rekord', c); } catch (e) { /* egal */ } text = c > rek ? '🎉 Neuer Rekord!' : 'Dein Rekord: ' + Math.max(rek, c); gold[n[0]] = c * 10; }
    else { const r = n[G.raeuber], p = n[1 - G.raeuber], z = Math.min(J.W.flucht, G.zeit), frei = G.rest <= 0; if (!G.runde) { J._erste = z; titel = frei ? '🦹 ' + r + ' ist entkommen!' : '🚨 ' + p + ' hat ' + r + ' nach ' + Math.round(z) + ' Sekunden gefangen!'; text = 'Jetzt wird getauscht: ' + esc(p) + ' flieht!'; knopf = ['Rollen tauschen (Enter)', 'tausch']; } else { const erst = n[1 - G.raeuber], a = G.vorher, g = Math.abs(a - z) < 0.5 ? null : a > z ? erst : r; titel = g ? '🏆 ' + g + ' gewinnt!' : '🤝 Unentschieden!'; text = `${esc(erst)} ist ${Math.round(a)} s geflohen, ${esc(r)} ${Math.round(z)} s.`; gold[n[0]] = g === n[0] ? 20 : 10; gold[n[1]] = g === n[1] ? 20 : 10; } }
    const gt = Object.keys(gold).filter((k) => gold[k] > 0).map((k) => { if (R.Garage) try { R.Garage.gutschreiben(k, gold[k]); } catch (e) { /* egal */ } return esc(k) + ' +' + gold[k] + ' 🪙'; }).join(' · ');
    const d = document.createElement('div'); d.className = 'jd-karte'; d.innerHTML = `<div><h1></h1><p>${text}</p>${gt ? '<p>' + gt + '</p>' : ''}<button data-j="${knopf[1]}">${knopf[0]}</button><button data-j="menue">Menü (Esc)</button></div>`; d.querySelector('h1').textContent = titel; d.addEventListener('click', (e) => { const b = e.target.closest('[data-j]'); if (b) wahl(sp, b.dataset.j); }); const g0 = G; setTimeout(() => { if (G === g0) document.body.appendChild(d); }, 900); G.karte = knopf[1]; G.kd = d; ton((A) => A.ziel && A.ziel(1));
    sp.fahrzeuge.forEach((f) => { f.vehicle._jagdStopp = true; });
  }
  function wahl(sp, was) { const a = G && G.art; if (was === 'menue') { G = null; weg(); sp.zumMenue(true); } else { const r = was === 'tausch' ? 1 : 0; weg(); J.starten(sp, a, r); } }
  J.wahl = wahl;
  window.addEventListener('keydown', (e) => { if (!document.querySelector('.jd-karte')) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return; if (e.code === 'Enter' || e.code === 'Space') wahl(R.spiel, G.karte); else if (e.code === 'Escape') wahl(R.spiel, 'menue'); }, true);
  const steuerung = R.Input.prototype.steuerung; R.Input.prototype.steuerung = function () { const s = steuerung.apply(this, arguments); return G && G.ende ? { gas: 0, bremse: 0, lenkung: 0 } : s; };
  if (R.rueckspiegel && R.rueckspiegel.zeichnen) { const rz = R.rueckspiegel.zeichnen; R.rueckspiegel.zeichnen = function () { return G && !MOTO ? undefined : rz.apply(this, arguments); }; }      // Platz für Uhr und Fang-Balken
  huelle(P, 'zeichnen', function (alt) {
    if (G) { if (G.pfeil) { const m = this.fahrzeuge[G.raeuber] && this.fahrzeuge[G.raeuber].mesh; if (m) { const t = performance.now() / 1000; G.pfeil.position.set(m.position.x, m.position.y + 3 + Math.sin(t * 5) * 0.25, m.position.z); G.pfeil.rotation.y = t * 2; G.pfeil.visible = !G.ende; } }
      const s = Math.max(0, Math.ceil(G.rest)); if (G.s !== s) { G.s = s; G.el.uhr.textContent = '⏱ ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + (!MOTO && !G.zwei ? '  ·  🦹 ' + G.gefangen : ''); G.el.uhr.classList.toggle('knapp', s <= 10); if (MOTO && this.stunt) G.el.t.textContent = [0, 1].map((h) => (this.halbe(0) === h ? 0 : 1)).map((i) => G.namen[i] + ' ' + punkte(this, i)).join('  :  '); }
      if (G.el.bal) G.el.bal.style.transform = 'scaleX(' + G.k.balken.toFixed(3) + ')';
      if (!MOTO) { const t = performance.now(), ph = Math.floor(t / 160) % 2 ? 1 : 2; if (G.ph !== ph) { G.ph = ph; this.fahrzeuge.forEach((f) => { if (f.auto && f.auto.id === 'polizei' && R.carBuilder.setzeBlaulicht) try { R.carBuilder.setzeBlaulicht(f.mesh, ph); } catch (e) { /* nur Optik */ } }); } if (R.Audio && R.Audio.sirene) R.Audio.sirene(!G.ende && !this.pausiert && this.zustand === 'rennen', G.d === undefined ? 0.4 : Math.max(0.25, 0.8 - G.d / 150)); if (!G.zwei && !G.ende && G.d !== undefined) { const x = Math.round(Math.max(0, G.d) / 5) * 5; if (G.dx !== x) { G.dx = x; G.el.t.textContent = G.d < J.W.nah ? '🔥 Gleich hast du ihn! Dranbleiben!' : '🦹 Räuber: ' + x + ' m vor dir'; } } } }
    return alt();
  });
  // ---------- Menü ----------
  const mz = MP.zeichnen;
  MP.zeichnen = function () {
    const r = mz.apply(this, arguments); try { const wo = this.wurzel.querySelector('.modus-reihe'); if (!wo || this.wurzel.querySelector('.jd-menue')) return r; const d = document.createElement('div'); d.className = 's4-reihe'; const zk = (a, t) => `<span class="pille" data-jd="${a}">${t}</span>`;
      d.innerHTML = `<div class="karte s4-karte jd-menue" style="max-width:none;flex:0 1 auto"><div class="emoji">${MOTO ? '🌀' : '🚓'}</div><div><div class="karten-name">${MOTO ? 'Trick-Duell' : 'Räuber und Polizei'}</div><div class="karten-sub">${MOTO ? '2 Minuten Tricks – wer holt mehr Punkte?' : 'Fang die Räuber – oder flieh vor der Polizei!'}</div><div class="modus-pillen">${MOTO ? zk('zwei', '👫 Los, zu zweit!') : zk('solo', '👤 allein') + zk('zwei', '👫 zu zweit')}</div></div></div>`;
      d.addEventListener('click', (e) => { const q = e.target.closest('[data-jd]') || (e.target.closest('.jd-menue') && d.querySelector('[data-jd]')); if (q) { e.stopPropagation(); J.starten(this.spiel, q.dataset.jd, 0); } }); wo.after(d); } catch (e) { console.error('Jagd (Menü):', e); } return r;
  };
  J.stand = () => G;
})();
