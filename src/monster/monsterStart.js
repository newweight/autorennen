// ============================================================
// Monster Show (MT1) – Verdrahtung, läuft NACH src/main.js, nur mit window.MONSTER === true. Alles Umhüllungen zur Laufzeit, keine gemeinsame Datei geändert.
//   VOR main.js nötig (steht in vorbereiten.js): Strecke 'monsterarena', Einstellungen, Speicherschlüssel.
//   Spiel.streckeSzeneBauen  Arena statt Strecke zeigen · rennenStarten  Trucks aufstellen, Show-Zustand · physikSchritt  Arena-Physik nach dem Fahrschritt
//   R.dach.frame             Pose (Höhe, Nicken, Wanken, Trick, Federung) · zeichnen  Welt + Anzeige · Ergebniskarte nach 2 Minuten
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (window.MONSTER !== true || !R || !R.Spiel || !R.Monster || !R.Monster.welt) return;
  const M = R.Monster, A = M.arena, P = R.Spiel.prototype;
  const huelle = (name, fn) => { const alt = P[name]; P[name] = function (...a) { return fn.call(this, (...b) => alt.apply(this, b.length ? b : a), ...a); }; };

  // ---------- Kollision: Wand rechnet arena.js; Trucks, die übereinander fliegen, stoßen nicht zusammen ----------
  const arena = (sp) => !!(sp && sp.strecke && sp.strecke.id === A.id);      // sonst: Rennen auf einer Strecke (strecken.js)
  const bande = R.Kollisionen.bande; R.Kollisionen.bande = function (v, st) { return st && st.id === A.id ? 0 : bande.apply(this, arguments); };
  const autoAuto = R.Kollisionen.autoAuto;
  R.Kollisionen.autoAuto = function (liste, opt) {
    const w = M.show, t = w && w.trucks; if (t && t.length === 2 && Math.abs(t[0].y - t[1].y) > 2.4) return [];
    return autoAuto(liste, opt);
  };

  // ---------- Szene ----------
  huelle('streckeSzeneBauen', function (alt) {
    const r = alt(), st = this.strecke;
    if (!arena(this)) { M.show = null; if (M.bahnBauen) M.bahnBauen(this); return r; }
    // Das alte Streckenband (Bögen, Deko, Tribünen) ausblenden; Licht/Himmel/Nebel bleiben
    this.szene.children.forEach((o) => { if (!o.isLight) o.visible = false; });
    st.saeulen = []; st.pflanzenKollider = []; st.radBodenPose = undefined; st.abseitsGewicht = undefined;
    const abfrage = st.abfrage.bind(st); st.abfrage = (x, z) => { const n = abfrage(x, z, -1); n.untergrund = 'strasse'; return n; };      // quer durch die Mitte fahren: immer der wirklich nächste Punkt
    st.hoeheAn = () => 0; st.bodenHoehe = undefined;      // kein Gras (läge unter den Rängen)
    const gras = new THREE.Mesh(new THREE.CircleGeometry(700, 40), new THREE.MeshLambertMaterial({ color: 0x5f9a45 })); gras.rotation.x = -Math.PI / 2; gras.position.set(A.mx, -0.05, A.mz); this.szene.add(gras);
    this.monsterWelt = M.welt.bauen(); this.szene.add(this.monsterWelt.gruppe);
    M.show = null;
    return r;
  });
  huelle('szeneAbbauen', function (alt) { M.show = null; M.bahn = null; this.monsterWelt = null; anzeigeWeg(); return alt(); });
  huelle('menueKameraFlug', function (alt, dt) {
    if (!arena(this)) return alt();
    this.menueS = (this.menueS || 0) + dt * 0.12; const w = this.menueS;
    this.menueKamera.position.set(A.mx + Math.sin(w) * 62, 21, A.mz + Math.cos(w) * 88); this.menueKamera.lookAt(A.mx, 1, A.mz);
  });

  // ---------- Start ----------
  function aufstellen(sp) {
    M.show = M.neueWelt(sp.kameras.length);
    sp.fahrzeuge.forEach((f, i) => {
      const s = A.start[i] || [i * 9 - 9, 56, 0];
      f.vehicle.setzen(A.mx + s[0], A.mz + s[1], s[2]); f.vehicle.y = 0; f.index = -1; f.nah = null; sp._vorherAngleichen(f);
      const k = M.show.trucks[i]; if (k) Object.assign(k, { alt: { y: 0 } });
    });
    M.tasten = [false, false];
  }
  huelle('rennenStarten', function (alt, einst, opt) {
    M.modus(M.wahl);
    const r = alt(Object.assign({}, einst || {}, M.einst(M.wahl)), opt);
    stil(); document.body.classList.toggle('monster', arena(this)); anzeigeBauen(this);
    if (!arena(this)) return r;
    aufstellen(this);
    if (this.rennen) this.rennen.runden = 999;
    this.kameras.forEach((k) => { k._erstesMal = true; });
    return r;
  });
  huelle('_feststeckenPruefen', function (alt, f) { if (!arena(this)) return alt(); f.stehZeit = 0; f.resetHinweis = false; f.falschHerum = false; f.falschZeit = 0; });      // freie Fahrt: kein „Falsch herum!“
  ['zuruecksetzen', 'spielerZuruecksetzen'].forEach((n) => huelle(n, function (alt, i) {
    if (!arena(this)) { const r = alt(); if (M.bahnReset) M.bahnReset(this, i); return r; }
    const f = this.fahrzeuge[i], w = M.show, k = w && w.trucks[i], s = A.start[i]; if (!f || !k || !s) return;
    f.vehicle.setzen(A.mx + s[0], A.mz + s[1], s[2]); Object.assign(k, { y: 0, vy: 0, gH: 0, gA: 0, luft: false, luftT: 0, trick: null, trickW: 0, tricks: 0 }); this._vorherAngleichen(f);
  }));

  // ---------- Eingabe: in der Luft keine Bodensteuerung; Trick-Taste rechte Umschalt (Spieler 1) / linke Umschalt (Spieler 2) ----------
  const steuerung = R.Input.prototype.steuerung;
  R.Input.prototype.steuerung = function (nr) {
    const s = steuerung.call(this, nr), w = M.show, k = w && w.trucks[nr], b = M.bahn && M.bahn.trucks[nr];
    if (b && b.luft) return { gas: s.gas, bremse: 0, lenkung: s.lenkung * 0.5 };      // Strecke: in der Luft ein bisschen lenken
    if (!k) return s;
    if (w.vorbei) return { gas: 0, bremse: 0.7, lenkung: 0 };
    return k.luft ? { gas: 0, bremse: 0, lenkung: 0 } : s;
  };
  const TRICK = ['ShiftRight', 'ShiftLeft'];
  window.addEventListener('keydown', (e) => { const i = TRICK.indexOf(e.code); if (i >= 0 && !e.repeat && M.tasten) M.tasten[R.spiel && R.spiel.kameras.length === 1 ? 0 : i] = true; });

  // ---------- Physik ----------
  huelle('physikSchritt', function (alt, dt) {
    const w = M.show;
    if (!w || this.zustand !== 'rennen') return alt();
    alt();
    const laeuft = !!(this.rennen && this.rennen.gasErlaubt);
    M.weltSchritt(w, this.fahrzeuge.map((f) => f.vehicle), laeuft, dt);
    w.trucks.forEach((k, i) => {
      const f = this.fahrzeuge[i], T = R.config.tasten.spieler[i], ein = this.input;
      const taste = M.tasten[i] ? { trick: true, hoch: ein.istGedrueckt(T.gas), links: ein.istGedrueckt(T.links), rechts: ein.istGedrueckt(T.rechts) } : null;
      if (taste && (k.luft || k.y < 0.05)) M.tasten[i] = false;
      k.alt = { nick: k.nick, wank: k.wank, trickW: k.trickW, feder: k.feder };
      M.schritt(w, k, f.vehicle, taste, dt); f.vehicle.y = k.y; f.vehicle.nicken = 0; f.vehicle.neigung = 0;
    });
    ereignisse(this, w);
  });

  const TRICKNAME = { back: 'Backflip', vor: 'Frontflip', rolleL: 'Fassrolle', rolleR: 'Fassrolle' };
  function ereignisse(sp, w) {
    const ton = R.Audio, W = sp.monsterWelt, liste = w.ereignisse; w.ereignisse = [];
    const krach = (staerke) => { try { if (ton) { ton.kollision(staerke); ton._bereit && ton._bereit() && ton._stoss(0.35, 0.5, 'lowpass', 900, 120, 0.8); } } catch (e) { /* nur Ton */ } };
    for (const e of liste) {
      if (M.fest) { try { M.fest(sp, w, e); } catch (x) { /* nur Optik */ } }
      if (M.effekt) { try { M.effekt(sp, w, e); } catch (x) { /* nur Optik */ } }
      const kam = e.nr !== undefined ? sp.kameras[e.nr] : null;
      if (e.art === 'platt') { krach(e.luft ? 12 : 8); M.welt.truemmer(W, w.autos[e.auto], w.autos[e.auto].typ === 'bus' ? 26 : 12); W.jubel = 1.6; if (kam) kam.wackeln(e.luft ? 9 : 5);
        blase(e.nr, (e.luft ? '💥 Volltreffer! ' : '💥 Platt! ') + '+' + e.punkte, e.combo); }
      else if (e.art === 'trick') { W.jubel = 2.5; blase(e.nr, '🤸 ' + (e.anzahl > 1 ? e.anzahl + '× ' : '') + TRICKNAME[e.trick] + '! +' + e.punkte, e.combo); try { ton && ton.runde(); } catch (x) { /* nur Ton */ } }
      else if (e.art === 'flug') { W.jubel = 1.5; blase(e.nr, '✈️ ' + e.zeit.toFixed(1).replace('.', ',') + ' s geflogen! +' + e.punkte, e.combo); }
      else if (e.art === 'verpatzt') blase(e.nr, '😵 Fast geschafft!', 1);
      else if (e.art === 'landung') { if (e.stoss > 5) { try { ton && ton.kollision(Math.min(7, e.stoss * 0.5)); } catch (x) { /* nur Ton */ } if (kam) kam.wackeln(Math.min(8, e.stoss * 0.5)); } }
      else if (e.art === 'wand') { try { ton && ton.kollision(Math.min(6, e.stoss * 0.3)); } catch (x) { /* nur Ton */ } }
      else if (e.art === 'ende') { W.jubel = 9; try { ton && ton.ziel(1); } catch (x) { /* nur Ton */ } sp._monsterEnde = 4.6;      /* erst das Finale sehen, dann die Karte */ }
    }
  }

  // ---------- Pose: nach der Mesh-Pose aus main.js, vor den Kameras ----------
  const dachFrame = R.dach && R.dach.frame;
  R.dach = R.dach || {};
  R.dach.frame = function (sp, dt) {
    if (dachFrame) dachFrame.call(R.dach, sp, dt);
    const w = M.show; if (!w) return;
    const al = sp.zustand === 'rennen' && !sp.pausiert ? Math.min(1, sp.uhr.rest / R.config.physik.schritt) : 1, mix = (k, n) => (k.alt && k.alt[n] !== undefined ? k.alt[n] + (k[n] - k.alt[n]) * al : k[n]);
    w.trucks.forEach((k, i) => {
      const f = sp.fahrzeuge[i], m = f && f.mesh, U = m && m.userData; if (!U || !U.monster) return;
      m.position.y = f.anzeige.y + 0.16; m.rotation.set(0, f.anzeige.heading, 0, 'YXZ');
      let trick = mix(k, 'trickW'); if (!k.trick) trick = 0;
      const art = k.trick && k.trick.art, wa = k.wackel > 0 ? Math.sin(k.wackel * 38) * 0.12 * k.wackel : 0;
      U.kippe.rotation.set(mix(k, 'nick') + (art === 'back' ? trick : art === 'vor' ? -trick : 0), 0, mix(k, 'wank') + (art === 'rolleL' ? trick : art === 'rolleR' ? -trick : 0) + wa, 'YXZ');
      const v = f.vehicle; U.aufbau.position.y = mix(k, 'feder'); U.aufbau.rotation.set(mix(k, 'feder') * 0.12 + (v.letzteSteuerung.gas ? 0.025 : 0) - (v.letzteSteuerung.bremse ? 0.03 : 0), 0, (v.lenkung || 0) * Math.min(1, Math.abs(v.vLaengs) / 14) * 0.07);
      const b = M.hoeheHuegel(m.position.x, m.position.z), hoch = Math.max(0, k.y - b); U.schatten.position.y = b - k.y + 0.05; const g = Math.max(0.45, 1 - hoch * 0.06); U.schatten.scale.set(g, 1, g);
    });
  };

  // ---------- Anzeige je Bildhälfte ----------
  let el = null;
  const css = `.monster .hud-runde,.monster .hud-platz,.monster .hud-zeiten,.monster .hud-minimap,.monster .hud-muenzen,.monster .hud-wetter,.monster .hud-cockpit,.monster .hud-spiegel,.monster .hud-hinweis,.monster .hud-name,.monster .hud-tacho,.monster .hud-links{display:none!important}
#mo-uhr{position:fixed;left:50%;top:1.4vh;transform:translateX(-50%);z-index:90;font:900 clamp(20px,4.6vh,46px)/1 Arial,sans-serif;color:#fff;background:#1b2036;border:.09em solid #ffc21a;border-radius:.4em;padding:.18em .5em;pointer-events:none}#mo-uhr.knapp{background:#c9261c}
.mo-feld{position:fixed;top:0;bottom:0;z-index:88;pointer-events:none;overflow:hidden;color:#fff;font:900 clamp(13px,2.5vh,26px)/1.15 Arial,sans-serif}
.mo-punkte{position:absolute;top:1.4vh;padding:.3em .7em;background:rgba(20,24,42,.82);border-radius:.6em;border-left:.35em solid var(--f)}.mo-punkte b{display:block;font-size:1.9em;line-height:1;color:#ffd23a}.mo-punkte small{font-size:.8em;font-weight:700}
.mo-combo{position:absolute;bottom:3vh;left:50%;transform:translateX(-50%);padding:.2em .7em;border-radius:.5em;background:#e0411f;font-size:1.25em;opacity:0;transition:opacity .15s}.mo-combo.an{opacity:1}.mo-combo i{display:block;height:.18em;margin-top:.12em;background:#ffd23a;border-radius:.1em}
.mo-blase{position:absolute;left:50%;top:22%;transform:translateX(-50%);white-space:nowrap;font-size:1.75em;text-shadow:0 .07em 0 #111,0 0 .25em #000;animation:mo-hoch 1.3s ease-out both}@keyframes mo-hoch{0%{transform:translate(-50%,40%) scale(.5);opacity:0}15%{transform:translate(-50%,0) scale(1.12);opacity:1}75%{opacity:1}100%{transform:translate(-50%,-130%) scale(1);opacity:0}}
#mo-karte{position:fixed;inset:0;z-index:240;display:flex;align-items:center;justify-content:center;background:rgba(14,16,30,.62);color:#fff;font:800 clamp(15px,2.7vh,28px)/1.3 Arial,sans-serif;text-align:center}#mo-karte>div{background:#1b2036;border:.14em solid #ffc21a;border-radius:1em;padding:1em 1.6em;max-width:92vw}#mo-karte h1{margin:0 0 .5em;font-size:1.8em;color:#ffd23a}
.mo-erg{display:flex;gap:1.2em;justify-content:center}.mo-erg div{padding:.6em 1em;border-radius:.7em;background:#2a3152;min-width:8.5em}.mo-erg .sieg{background:#a0441a;outline:.12em solid #ffd23a}.mo-erg b{display:block;font-size:2em;color:#ffd23a}.mo-erg span{font-size:2.4em}`;
  function stil() { if (document.getElementById('mo-stil')) return; const s = document.createElement('style'); s.id = 'mo-stil'; s.textContent = css + obenCss; document.head.appendChild(s); }
  const obenCss = '.mo-feld.bahn .mo-punkte{top:14.5vh}.mo-feld.bahn .mo-blase{top:26%}';
  function anzeigeWeg() { if (el) { el.alle.forEach((x) => x.remove()); el = null; } const k = document.getElementById('mo-karte'); if (k) k.remove(); }
  function anzeigeBauen(sp) {
    stil(); anzeigeWeg();
    const uhr = document.createElement('div'); uhr.id = 'mo-uhr'; document.body.appendChild(uhr); el = { alle: [uhr], uhr, felder: [] };
    sp.kameras.forEach((_, i) => {
      const t = R.carCatalog.find((a) => a.id === sp.einstellungen.autoIds[i]), zwei = sp.kameras.length === 2, h = sp.halbe(i), d = document.createElement('div');
      d.className = 'mo-feld' + (arena(sp) ? '' : ' bahn'); d.style.left = zwei && h === 1 ? '50%' : '0'; d.style.width = zwei ? '50%' : '100%'; d.style.setProperty('--f', '#' + t.farbe.toString(16).padStart(6, '0'));
      d.innerHTML = `<div class="mo-punkte" style="${zwei && h === 1 && arena(sp) ? 'right:1.2vw' : 'left:1.2vw'}">${t.emoji} ${sp.einstellungen.fahrer[i]}<b>0</b><small></small></div><div class="mo-combo"></div>`;
      document.body.appendChild(d); el.alle.push(d); el.felder.push({ d, p: d.querySelector('b'), k: d.querySelector('small'), c: d.querySelector('.mo-combo') });
    });
  }
  function blase(nr, text, combo) {
    const f = el && el.felder[nr]; if (!f) return;
    f.d.querySelectorAll('.mo-blase').forEach((x) => x.remove());
    const b = document.createElement('div'); b.className = 'mo-blase'; b.textContent = text + (combo > 1 ? '  (×' + combo + ')' : ''); if (f.d.clientWidth < 640) b.style.fontSize = '1.25em'; f.d.appendChild(b); setTimeout(() => b.remove(), 1400);
  }
  M.TRICKNAME = TRICKNAME;
  const setze = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function anzeige(w) {
    if (!el) return;
    const s = Math.ceil(w.rest); setze(el.uhr, Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); el.uhr.classList.toggle('knapp', s <= 10 && s > 0);
    felder(w);
  }
  function felder(w) {
    el && el.felder.forEach((f, i) => { const k = w.trucks[i]; if (!k) return; setze(f.p, k.punkte.toLocaleString('de-DE')); setze(f.k, k.platt + (w.huegel ? ' kaputt' : k.platt === 1 ? ' Auto platt' : ' Autos platt'));
      const an = k.combo > 1; f.c.classList.toggle('an', an); if (an) { const breit = Math.round(k.comboT / A.combo * 20) * 5; if (f.cw !== breit || f.cc !== k.combo) { f.cw = breit; f.cc = k.combo; f.c.innerHTML = 'Combo ×' + k.combo + '<i style="width:' + breit + '%"></i>'; } } });
  }
  function ergebnis(sp) {
    const w = M.show; if (!w || document.getElementById('mo-karte')) return;
    const best = Math.max(...w.trucks.map((k) => k.punkte)), zwei = w.trucks.length === 2, gleich = zwei && w.trucks[0].punkte === w.trucks[1].punkte;
    let rekord = 0; try { rekord = +localStorage.getItem('monster.rekord') || 0; if (best > rekord) localStorage.setItem('monster.rekord', best); } catch (e) { /* egal */ }
    const reihe = w.trucks.map((k, i) => ({ k, i, h: sp.halbe(i) })).sort((a, b) => a.h - b.h);
    const d = document.createElement('div'); d.id = 'mo-karte';
    d.innerHTML = '<div><h1>' + (gleich ? '🤝 Unentschieden!' : zwei ? '🏆 ' + sp.einstellungen.fahrer[w.trucks[0].punkte > w.trucks[1].punkte ? 0 : 1] + ' gewinnt!' : best > rekord ? '🏆 Neuer Rekord!' : '🎉 Super Show!') + '</h1><div class="mo-erg">' +
      reihe.map(({ k, i }) => { const t = R.carCatalog.find((a) => a.id === sp.einstellungen.autoIds[i]); return `<div class="${k.punkte === best && zwei && !gleich ? 'sieg' : ''}"><span>${t.emoji}</span><br>${sp.einstellungen.fahrer[i]}<b>${k.punkte.toLocaleString('de-DE')}</b>${k.platt} Autos platt<br>längster Flug ${k.besterFlug.toFixed(1).replace('.', ',')} s</div>`; }).join('') +
      `</div><p>Rekord: ${Math.max(best, rekord).toLocaleString('de-DE')}</p><div class="mo-knoepfe"><button data-m="nochmal">Nochmal (Enter)</button><button data-m="menue">Menü (Esc)</button></div></div>`;
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) wahl(sp, b.dataset.m); }); document.body.appendChild(d);
  }
  function wahl(sp, was) { if (was === 'nochmal') sp.rennenStarten(); else sp.zumMenue(true); }
  window.addEventListener('keydown', (e) => { if (!document.getElementById('mo-karte')) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return; if (e.code === 'Enter' || e.code === 'Space') wahl(R.spiel, 'nochmal'); else if (e.code === 'Escape') wahl(R.spiel, 'menue'); }, true);

  M.ui = { blase, felder, css: () => el };
  let letzt = 0;
  huelle('zeichnen', function (alt) {
    const j = performance.now(), dt = this.pausiert ? 0 : Math.min(0.05, Math.max(0, (j - letzt) / 1000)); letzt = j;
    if (this.monsterWelt) M.welt.bild(this.monsterWelt, M.show, dt);
    if (M.show) { anzeige(M.show); if (this._monsterEnde > 0) { this._monsterEnde -= dt; if (this._monsterEnde <= 0) ergebnis(this); } }
    return alt();
  });
})();
