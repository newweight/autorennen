// ============================================================
// LKW-Rennen online (22.12.) – Browser-Teil. Läuft zuletzt (nach ladung.js und schaltung.js), nur mit window.LKW. Gegenstück: server/lkwSim.js (Felder dort beschrieben).
//   Der Server rechnet Bremshitze, Kippen, Ladung, Zug, Steinschlag, Anhänger; hier: gleiche Welt nachbauen (start.lkw.bau), eigenen LKW mitrechnen (NetzZusatz), Rest anzeigen.
//   Einhängepunkte: R.LKW.online wird von src/net/online.js wie R.Moto.online aufgerufen. Abschalten: window.LKW_ONLINE = false vor dem Laden.
// ============================================================
(function () {
  const R = window.Rennspiel; if (window.LKW !== true || window.LKW_ONLINE === false || !R || !R.LKW || !R.LKW.onlineOrig || !R.Online || !R.NetzZusatz || !R.LKW.fracht) return;
  const L = R.LKW, K = L.Kern, F = L.Fracht, N = L.fracht.netz, ART = ['paket', 'stamm', 'milch', 'kies'], MP = R.Menue.prototype, esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // ---------- Vorhersage: der eigene LKW rechnet wie im Server ----------
  R.NetzZusatz.push({
    vor(V, e) { const v = V.vp, k = v.lkw; if (!k) return; k.steigung = K.steigung(V.strecke, v, V.idx); k.taste = !e.cd && e.k; if (e.f && !e.cd && L.Werkstatt) L.Werkstatt.umschalten(k); if (V.lkwDiesel <= 0) { const m = v.daten.vMax * 0.6, dt = R.config.physik.schritt; if (v.vLaengs > m) v.vLaengs -= 6 * dt; } },
    nach(V) { const v = V.vp; if (!v.lkw || v.vLaengs <= 13) return; if (N.schlamm(v, V.strecke.spline.naechster(v.x, v.z, V.idx >= 0 ? V.idx : undefined))) v.vLaengs -= 15 * R.config.physik.schritt; },
    laden(V, ich) { const k = V.vp.lkw, a = ich.lk; if (!k || !a) return; k.hitze = a[0]; k.wasser = a[1]; k.kipp = a[2]; k.kippV = a[3]; k.gas = a[4]; k.sog = a[5]; V.lkwDiesel = a[6]; if (a.length > 8) { k.heil = a[7]; k.rep = a[8]; } },
  });
  // ---------- Menü ----------
  L.onlineAn = true; if (L.onlineOrig.onlineOeffnen) MP.onlineOeffnen = L.onlineOrig.onlineOeffnen;
  if (L.onlineOrig.htmlOnlineKarte) MP.htmlOnlineKarte = function () { return L.onlineOrig.htmlOnlineKarte.apply(this, arguments).split('Mit Freunden übers Internet: Raum + Code').join('Mit Freunden: LKW-Raum + Code (Taste O)'); };
  const taste = MP.taste; MP.taste = function (c) { if (c === 'KeyO' && !(this.onlineUi && this.onlineUi.sichtbar) && !(this.garageUi && this.garageUi.sichtbar) && this.schritt === 0 && R.Online.verfuegbar()) { this.onlineGewaehlt = true; this.onlineOeffnen(); return true; } return taste.apply(this, arguments); };
  const texte = (el) => { if (!el) return; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null); for (let n = w.nextNode(); n; n = w.nextNode()) { const a = n.nodeValue; if (/Auto|🚗|🏎/.test(a)) n.nodeValue = a.replace(/\bAutos?\b/g, 'LKW').replace(/🚗|🏎️?/g, '🚚'); } };
  const B = R.Online.Bildschirm.prototype, zeichnen = B.zeichnen; B.zeichnen = function () { const r = zeichnen.apply(this, arguments); try { texte(this.wurzel); } catch (e) { /* nur Optik */ } return r; };

  let hupt = false, ruft = false; const du = (sp) => sp.online && sp.online.du, zust = () => { const u = R.spiel && R.spiel.online; return u && u._lkw; };
  L.online = {
    kannNicht: 'Dieser Server kann noch kein LKW-Rennen online 😕',
    verbindung(ui, v) { ui.serverLkw = null; ui._halloL = new Promise((ok) => { v.bei('hallo', (m) => { ui.serverLkw = m.lkw === true; ok(); }); setTimeout(ok, 3000); }); },
    async serverKannMotorrad(ui) { if (ui.serverLkw === null && ui._halloL) await ui._halloL; return ui.serverLkw === true; },
    einladung(basis, code) { const l = window.location; return basis === l.origin + '/' ? l.origin + l.pathname + '?raum=' + code : basis + 'LKW.html?raum=' + code; },
    nachrichtAnpassen(msg) { msg.lkw = true; },
    zeilen(ui, z) { const weg = ['welt', 'variante', 'polizei', 'zufall']; return z.filter((x) => !weg.includes(x)); },
    werte() { return null; }, wertSetzen() { return false; },
    lobbyHost: (ui, zeile, e) => '<h3>⚙️ LKW-Rennen (du bist der Host)</h3>' + zeile('strecke', '🗺️ Strecke') + zeile('hindernisMenge', '🚧 Hindernisse') + zeile('runden', '🔁 Runden') + zeile('gegner', '🤖 Computer-Gegner') + zeile('schwierigkeit', '🎚️ Computer-Stärke') + zeile('tempoKlasse', '🚚 Tempo') + zeile('jahreszeit', '🍂 Jahreszeit') + zeile('wetter', '🌦️ Wetter') + zeile('tageszeit', '🌗 Tageszeit') + zeile('kollisionen', '💥 Rempeln') + '<div class="on-fest">📦 Ladung, Ladehof und Aufträge sind immer dabei · kein Chat</div>',
    lobbyGast(ui, e, daten) { const c = R.config, S = c.schwierigkeiten[e.schwierigkeit] || {}, T = { tag: '☀️ Tag', daemmerung: '🌇 Dämmerung', nacht: '🌙 Nacht' }; return `<h3>⚙️ LKW-Rennen (stellt der Host ein)</h3><div class="on-zusammen">🗺️ ${esc(daten.name)}<br>🔁 ${e.runden} Runden · 🤖 ${e.gegner} Computer (${esc(S.name || e.schwierigkeit)})<br>${T[e.tageszeit] || ''} · ${e.kollisionen ? '💥 Rempeln an' : '👻 Geister'} · 📦 mit Ladung</div>`; },

    aufbau(ui, m) {
      const sp = ui.spiel, nT = m.teilnehmer.length; ui._lkw = { nT, lv: -1, soll: [] }; hupt = false; if (!m.lkw) return;
      const W = N.bauen(sp, m.lkw.bau, m.lkw.auftrag); ui._lkw.W = W; if (W.bi !== W.vorgabe.length) console.error('LKW-Welt weicht vom Server ab', W.bi, W.vorgabe.length);
      ui.vorhersage.vp.lkw = K.neu(); ui.vorhersage.lkwDiesel = 1; L.anzeigeBauen(sp); N.anzeige(sp);
    },
    abbau(ui) { ui._lkw = null; N.setzen(null); document.querySelectorAll('.lf-auf').forEach((e) => e.remove()); },
    eingabe(ui, msg) { if (L.wasser()) msg.k = 1; if (hupt) { hupt = false; msg.d = 1; } if (ruft) { ruft = false; msg.f = 1; } },
    werkstatt(sp) { if (sp.online && sp.online.phase === 'rennen') ruft = true; },
    hupen(sp) { const f = L.wagen(sp, 0), t = performance.now(); if (!f || sp.online.phase !== 'rennen' || t - (f._hupe || -9e9) < 700) return; f._hupe = t; hupt = true; L.hupTon(f.auto.id, 1); },
    zustand(ui, z) {
      const X = ui._lkw, sp = ui.spiel; if (!X || !X.W || !z.lw) return; const W = X.W; X.soll = z.lw;
      z.lw.forEach((a, i) => { const f = sp.fahrzeuge[i], k = f && f.vehicle.lkw; if (!a || !k || !k.fr) return; if (k.fr.n !== a[2]) { k.fr.n = a[2]; N.zeig(f); } k.spritzt = !!(a[4] & 1); if (i !== ui.du) { k.hitze = a[0] / 100; k.wasser = 1; if (a.length > 6) { k.heil = a[5] / 100; k.rep = a[6]; k.arbeit = !!(a[4] & 4); } } });
      const own = sp.fahrzeuge[ui.du].vehicle.lkw; if (z.ich && z.ich.lk && own.fr) own.fr.diesel = z.ich.lk[6];
      if (z.lb && W.bahn) { if (Math.abs(W.bahn.zeit - z.lb[0]) > 0.15) { W.bahn.zeit = z.lb[0]; W.bahn.dir = W.bahn.dir || 1; } W.bahn.kaputt = z.lb[1]; if (z.lb[2]) W.bahn.dir = z.lb[2]; }
      if (z.ls) W.steine.forEach((s, i) => { const t = z.ls[i]; if (t < 0 || Math.abs(s.t - t) > 0.15) s.t = t; });
      if (z.lg && z.lv !== X.lv) { X.lv = z.lv; const alt = new Map(W.liegt.map((o) => [o.id, o])); W.liegt = z.lg.map((a) => { const o = alt.get(a[0]) || { id: a[0], art: ART[a[1]], x: a[2], z: a[3], dreh: a[4], t: 0, y: W.st.hoeheAn(a[2], a[3]) }; return o; }); W.neu = true; }
    },
    ereignis(ui, m) { if (m.art === 'hupe' && m.nr !== ui.du) { const f = ui.spiel.fahrzeuge[m.nr], g = ui.spiel.fahrzeuge[ui.du]; if (f && g) L.hupTon(f.auto.id, Math.max(0.12, 1 - Math.hypot(f.vehicle.x - g.vehicle.x, f.vehicle.z - g.vehicle.z) / 180)); } },
    ergebnis(ui, m) {
      const X = ui._lkw; if (!X || !X.W || !m.zeilen.some((q) => q.lkw)) return; const W = X.W, em = (id) => (F.ARTEN[id] || F.ARTEN['lkw-koffer'])[1], l = m.zeilen.filter((q) => q.lkw).sort((a, b) => a.platz - b.platz), ich = m.zeilen.find((q) => q.nr === ui.du); let zu = '';
      if (ich && ich.lkw) { const ok = ich.lkw.ok === 1, gold = ich.lkw.n + (ok ? W.auftrag.lohn : 0); if (R.Garage) try { R.Garage.gutschreiben(ich.name, gold); } catch (e) { /* egal */ } zu = `<p>${ok ? '✅' : '❌'} Auftrag „${W.auftrag.text}“ ${ok ? 'geschafft! +' + W.auftrag.lohn + ' 🪙' : 'nicht geschafft' + (ich.lkw.st ? ' (' + esc(ich.lkw.st) + ')' : '')} · Lieferung +${ich.lkw.n} 🪙</p>`; }
      const kn = ui.ergEl.querySelector('.knoepfe'); if (!kn || !L.tafel) return; L.tafel(kn, l.map((q) => ({ name: q.name, ich: q.nr === ui.du, em: em(q.autoId), zeit: q.zeit, pz: q.lkw.w ? q.lkw.w[0] : 0, ph: q.lkw.w ? q.lkw.w[1] : 0, pl: q.lkw.w ? q.lkw.w[2] : 0, ges: q.lkw.p })), zu); texte(ui.ergEl); document.querySelectorAll('.lf-auf').forEach((e) => e.remove());
    },
  };
  // ---------- je Schritt: Zug, Steine, Ladung und Neigung weich nachführen ----------
  const P = R.Spiel.prototype, schritt = P.physikSchritt;
  P.physikSchritt = function (dt) {
    const r = schritt.apply(this, arguments); if (this.zustand !== 'online') return r; const X = zust(), ui = this.online; if (!X || !X.W || !ui || !ui.vorhersage) return r; const W = X.W, a = 1 - Math.exp(-dt / 0.07); W.zeit += dt;
    for (let i = 0; i < X.nT; i++) { const f = this.fahrzeuge[i], v = f.vehicle, k = v.lkw, s = X.soll[i]; if (!k) continue; k.ka = k.kipp;
      if (i === du(this) && !ui.vorhersage.sonder) { const p = ui.vorhersage.vp.lkw; k.kipp += (p.kipp - k.kipp) * Math.min(1, a * 2); k.hitze = p.hitze; k.wasser = p.wasser; k.heil = p.heil; k.rep = p.rep; k.arbeit = p.arbeit; } else if (s) k.kipp += (s[1] / 100 - k.kipp) * a;
      if (f.auto.id === 'lkw-sattel' && s) { if (!k.anh) k.anh = L.Sattel.gerade(v); const A = k.anh; A.alt = A.phi; A.phi += (s[3] / 1000 - A.phi) * a; const p = L.Sattel.punkt(v, A, L.Sattel.H.lang); A.x = p[0]; A.z = p[1]; } }
    if (this.rennen && this.rennen.zustand !== 'countdown') { if (W.bahn) N.bahnTakt(this, dt); if (W.steine.length) { W.steine.forEach((s) => { if (s.t >= 0) s.pause = 9; }); N.steine(this, dt); } }
    W.liegt.forEach((o) => { if (o.t < 1) { o.t += dt; W.neu = true; } }); if (W.neu) N.malen(); return r;
  };
})();
