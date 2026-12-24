// ============================================================
// Monster Show online (22.12.) – Browser-Teil: Jonas Stadion mit Freunden, bis zu 6 Trucks. Läuft zuletzt, nur mit window.MONSTER. Felder: Kopf von server/monsterSim.js.
//   Der Server rechnet die ganze Show; hier wird M.show nachgeführt, die vorhandene Anzeige zeichnet sie. Der eigene Truck wird vorausgerechnet (Fahren, Sprünge, Tricks).
//   Kniff: Die Anzeige erwartet den eigenen Truck an Platz 0 – darum werden in allen Nachrichten die Plätze 0 und „ich“ getauscht.
//   Abschalten: window.MONSTER_ONLINE = false vor dem Laden.
// ============================================================
(function () {
  const R = window.Rennspiel; if (window.MONSTER !== true || window.MONSTER_ONLINE === false || !R || !R.Monster || !R.Monster.ui || !R.Online || !R.NetzZusatz) return;
  const M = R.Monster, A = M.arena, GS = M.gefahrSchritt, TRICK = ['', 'back', 'vor', 'rolleL', 'rolleR'], NULLS = { gas: 0, bremse: 0, lenkung: 0 }, esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const winkel = (t) => { const x = Math.min(1, t / A.trick.dauer); return x * x * (3 - 2 * x) * 2 * Math.PI; };
  // ---------- Vorhersage des eigenen Trucks ----------
  R.NetzZusatz.push({
    vor(V, e) { const X = V.monster; if (!X) return; const k = X.k; if (!e.roh) e.roh = e.s; e.s = X.w.ende ? { gas: 0, bremse: 0.7, lenkung: 0 } : k.luft ? NULLS : e.roh; if (e.k) k.wunsch = true; V.vp.imFlug = k.luft && k.y > 2.4; },
    nach(V, e) { const X = V.monster; if (!X) return; const k = X.k, v = V.vp, s = e.roh || e.s, t = k.wunsch ? { trick: true, hoch: s.gas > 0.3, links: s.lenkung < -0.3, rechts: s.lenkung > 0.3 } : null; if (t && (k.luft || k.y < 0.05)) k.wunsch = false; X.w.zeit += R.config.physik.schritt; const sp0 = X.sp || (X.sp = {}); for (const n in sp0) sp0[n] = Math.max(0, sp0[n] - R.config.physik.schritt); M.schritt(X.w, k, v, t, R.config.physik.schritt); if (M.lieferung) M.lieferung.antrieb(k, v, v.x - A.mx, v.z - A.mz, R.config.physik.schritt, sp0, () => {}); X.w.ereignisse.length = 0; v.y = k.y; v.nicken = v.neigung = 0; v.imFlug = false; },
    laden(V, ich) { const X = V.monster, a = ich.mk; if (!X || !a) return; const k = X.k; k.y = a[0]; k.vy = a[1]; k.gH = a[2]; k.gA = a[3]; k.luft = !!a[4]; k.luftT = a[5]; k.nick = a[6]; k.wank = a[7]; k.trick = a[8] ? { art: TRICK[a[8]], t: a[9] } : null; k.tricks = a[10]; k.feder = a[11]; k.federV = a[12]; k.wunsch = !!a[13]; X.w.autos = M.show ? M.show.autos.map((q) => Object.assign({}, q)) : []; X.w.ende = !!(M.show && M.show.vorbei); },
  });
  // ---------- Plätze tauschen: ich bin immer Platz 0 ----------
  const B = R.Online.Bildschirm.prototype, um = (du, i) => (i === du ? 0 : i === 0 ? du : i), tausch = (l, du) => { if (Array.isArray(l) && du > 0 && du < l.length) { const x = l[0]; l[0] = l[du]; l[du] = x; } }, vor = (name, fn) => { const alt = B[name]; B[name] = function (m) { fn.call(this, m); return alt.apply(this, arguments); }; };
  vor('startEmpfangen', function (m) { this._platz = m.du; tausch(m.teilnehmer, m.du); m.du = 0; M.wahl = A.id; M.modus(A.id); });
  vor('zustandEmpfangen', function (z) { const d = this._platz; if (!(d > 0) || z._um) return; z._um = true; tausch(z.a, d); if (z.mw) { tausch(z.mw.t, d); if (z.mw.au) { tausch(z.mw.au[2], d); tausch(z.mw.au[3], d); } } if (z.ich) z.ich.nr = um(d, z.ich.nr); });
  vor('ereignisEmpfangen', function (m) { const d = this._platz; if (!(d > 0)) return; if (Number.isInteger(m.nr)) m.nr = um(d, m.nr); if (m.l) m.l.forEach((e) => { ['nr', 'gegner'].forEach((n) => { if (Number.isInteger(e[n])) e[n] = um(d, e[n]); }); if (e.art === 'rums') { e.a = um(d, e.a); e.b = um(d, e.b); } }); });
  vor('ergebnisEmpfangen', function (m) { const d = this._platz; if (d > 0) m.zeilen.forEach((q) => { q.nr = um(d, q.nr); }); });

  // ---------- Menü ----------
  R.config.untertitel = 'Trucks, Lava, Robo-Dino';
  const MP = R.Menue.prototype, mz = MP.zeichnen, mt = MP.taste, auf = (m) => { M.wahl = A.id; m.onlineOeffnen(); };
  MP.zeichnen = function () { const r = mz.apply(this, arguments); try { const wo = this.wurzel.querySelector('.mm-unten'); if (wo && R.Online.verfuegbar() && !wo.querySelector('.mm-online')) { const b = document.createElement('button'); b.className = 'mm-online'; b.innerHTML = '🌐 Online mit Freunden <kbd>O</kbd>'; b.addEventListener('click', (e) => { e.stopPropagation(); auf(this); }); wo.appendChild(b); } } catch (e) { /* nur Optik */ } return r; };
  MP.taste = function (c) { if (this.onlineUi && this.onlineUi.sichtbar) return this.onlineUi.taste(c); if (c === 'KeyO' && R.Online.verfuegbar() && !(R.Pimp && R.Pimp.offen && R.Pimp.offen.sichtbar)) { auf(this); return true; } return mt.apply(this, arguments); };
  const texte = (el) => { if (!el) return; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null); for (let n = w.nextNode(); n; n = w.nextNode()) { const a = n.nodeValue; if (/Auto|🚗|🏎/.test(a)) n.nodeValue = a.replace(/\bAutos\b/g, 'Trucks').replace(/\bAuto\b/g, 'Truck').replace(/🚗|🏎️?/g, '🦖'); } };
  const bz = B.zeichnen; B.zeichnen = function () { const r = bz.apply(this, arguments); try { texte(this.wurzel); } catch (e) { /* nur Optik */ } return r; };

  M.online = {
    kannNicht: 'Dieser Server kann noch keine Monster Show online 😕',
    verbindung(ui, v) { ui.serverMonster = null; ui._halloS = new Promise((ok) => { v.bei('hallo', (m) => { ui.serverMonster = m.monster === true; ok(); }); setTimeout(ok, 3000); }); },
    async serverKannMotorrad(ui) { if (ui.serverMonster === null && ui._halloS) await ui._halloS; return ui.serverMonster === true; },
    einladung(basis, code) { const l = window.location; return basis === l.origin + '/' ? l.origin + l.pathname + '?raum=' + code : basis + 'Monster.html?raum=' + code; },
    nachrichtAnpassen(msg) { msg.monster = true; if (msg.einstellungen) Object.assign(msg.einstellungen, M.wetterEinst(), { gegner: M.art === 'duell' ? 0 : 3, streckeId: 'wiese', kollisionen: true }); },
    zeilen: (ui, z) => z.filter((x) => ['fahrer', 'auto', 'gegner', 'schwierigkeit_', 'jahreszeit', 'wetter'].includes(x)),
    werte(ui, zeile, e) { return zeile === 'gegner' ? { wert: e.gegner, liste: [0, 1, 2, 3].map((n) => ({ k: n, text: n ? String(n) : '0 – nur wir' })) } : zeile === 'hilfe' ? { wert: 'aus', liste: [{ k: 'aus', text: 'Aus' }] } : zeile === 'kollisionen' ? { wert: 'an', liste: [{ k: 'an', text: '💥 Rammen ist immer an' }] } : null; },
    wertSetzen: (ui, zeile) => zeile === 'kollisionen',
    lobbyHost: (ui, zeile) => '<h3>⚙️ Jonas Stadion (du bist der Host)</h3>' + zeile('gegner', '🤖 Computer-Trucks') + zeile('jahreszeit', '🍂 Jahreszeit') + zeile('wetter', '🌦️ Wetter') + '<div class="on-fest">3 Minuten Show · jeder hat drei Leben · schubst die anderen in die Lava! · kein Chat</div>',
    lobbyGast: (ui, e) => `<h3>🏟️ Jonas Stadion (stellt der Host ein)</h3><div class="on-zusammen">🤖 ${e.gegner} Computer-Trucks<br>3 Minuten Show · jeder hat drei Leben<br>Aufgaben, Autotransporter (nicht plattmachen!), Hubschrauber</div>`,

    aufbau(ui, m) {
      const sp = ui.spiel, n = m.teilnehmer.length, w = (M.show = GS.vorbereiten(M.neueWelt(n), 1, 1)); w.ereignisse = []; w.trucks.forEach((k) => { k.alt = { y: 0 }; k.soll = null; k.schutz = 0; });
      sp.fahrzeuge.slice(0, n).forEach((f, i) => { const s = A.start[um(ui._platz, i)] || [i * 9 - 9, 56, 0]; [f.vehicle, i === 0 ? ui.vorhersage.vp : f.schatten].forEach((v) => { v.setzen(A.mx + s[0], A.mz + s[1], s[2]); v.y = 0; }); f.index = -1; f.nah = null; sp._vorherAngleichen(f); });
      ui.vorhersage.monster = { k: Object.assign(M.neuerTruck(0), { wunsch: false }), w: { autos: [], ereignisse: [], zeit: 0, vorbei: true, ende: false } }; ui._monster = { n }; M.tasten = [false, false]; sp.rennen.runden = 999;
      M.ui.stil(); document.body.classList.add('monster'); M.ui.anzeigeBauen(sp); sp.kameras.forEach((k) => { k._erstesMal = true; }); waffenDa(ui);
    },
    abbau(ui) { ui._monster = null; waffenWeg(ui.spiel); M.show = null; M.ui.anzeigeWeg(); document.body.classList.remove('monster'); },
    eingabe(ui, msg) { if (M.tasten && M.tasten[0]) { M.tasten[0] = false; msg.k = 1; } if (WAF.n) { msg.w = WAF.n; WAF.n = 0; } },
    zustand(ui, z) {
      const w = M.show, q = z.mw; if (!w || !q || !ui._monster) return; if (Math.abs(w.zeit - q.z) > 0.12) w.zeit = q.z; w.rest = q.r; w.vorbei = !!q.v;
      if (q.ln) q.ln.forEach((l) => { const a = w.autos[l[0]]; if (!a) return; a.x = l[1]; a.z = l[2]; a.kopf = l[3]; a.art = l[4] ? 'heli' : 'rampe'; a.her = l[5] === undefined ? null : [l[5], l[6]]; a.dauer = l[4] ? 8.1 : 1.5; });
      if (q.lf && w.lief) { q.lf[0].forEach((l, i) => { const o = w.lief.lkw[i]; o.zone = l[0]; o.ph = l[1]; if (Math.abs(o.t - l[2]) > 0.12) o.t = l[2]; o.n = l[3]; o.steht = l[4]; }); q.lf[1].forEach((l, i) => { const o = w.lief.heli[i]; o.nr = l[0]; if (Math.abs(o.t - l[1]) > 0.12) o.t = l[1]; o.w = l[2]; }); }
      if (q.au && w.auf) { w.auf.i = q.au[0]; w.auf.rest = q.au[1]; w.auf.stand = q.au[2]; w.auf.fertig = q.au[3].map(Boolean); }
      const p = new Map((q.ap || []).map((a) => [a[0], a])); w.autos.forEach((a, i) => { const x = p.get(a.nr); a.weg = q.a[i] === '2'; a.platt = q.a[i] === '1'; a.p = a.platt ? 1 : x ? x[1] : 0; a.fall = x ? x[2] : 0; });
      const d = w.gef.dino; d.leben = q.d[0]; d.sollKopf = q.d[1]; if (d.kopf0 === undefined) { d.kopf = q.d[1]; d.kopf0 = 1; } d.t = q.d[2]; d.tot = q.d[3]; d.feuer = q.d[4]; d.warn = !!q.d[5]; d.zuck = q.d[6]; w.gef.kisten = q.k.split('').map((c) => (c === '1' ? 0 : 5));
      const S = ui.spiel._waff; if (S) { S.netze = (q.wn || []).map((n) => ({ x: n[0], z: n[1], h: n[2], t: n[3], y: 2.4 })); if (q.ol) { S.oel = q.ol.map((o) => ({ x: o[0], z: o[1], t: o[2], d: o[3], g: 1, y: M.hoeheHuegel(o[0], o[1]) })); S.oelNeu = true; } }
      const alt = new Map(w.gef.bomben.map((b) => [b.nr, b])); w.gef.bomben = q.b.map((b) => { const o = alt.get(b[3]) || { x: b[0], z: b[1], t: b[2], nr: b[3] }; if (Math.abs(o.t - b[2]) > 0.12) o.t = b[2]; return o; });
      q.t.forEach((a, i) => { const k = w.trucks[i]; if (!k) return; k.soll = a; k.punkte = a[4]; k.platt = a[5]; k.combo = a[6]; k.comboT = a[7]; k.kraft = a[8]; k.leben = a[9]; const b = a[10]; k.raus = !!(b & 2); k.ko = b & 4 ? k.ko || { t: 0 } : null; if (k.ko) k.ko.grube = !!(b & 16); if (b & 8) { if (!k.sturz) { const f = ui.spiel.fahrzeuge[i].vehicle; k.sturz = { t: 0, g: GS.grubeBei(f.x - A.mx, f.z - A.mz, 3) || M.gefahr.gruben[0], y0: 0, seite: 1 }; } } else k.sturz = null; k.schild = a[12]; k.schutz = a[13]; k.brennt = a[14]; k.siege = a[16]; k.feuerT = b & 32 ? 0.25 : 0; k.netz = b & 64 ? k.netz > 0 ? k.netz : M.waffen.W.netz.dauer : 0; k.rutsch = b & 128 ? k.rutsch || {} : null;
        if (i > 0 || ui.vorhersage.sonder) { k.luft = !!(b & 1); if (a[2]) { if (!k.trick || k.trick.art !== TRICK[a[2]] || Math.abs(k.trick.t - a[3]) > 0.15) k.trick = { art: TRICK[a[2]], t: a[3] }; } else k.trick = null; } });
    },
    ereignis(ui, m) { if (m.art !== 'mon' || !M.show || !m.l) return; M.show.ereignisse = m.l.filter((e) => { if (e.art !== 'waffe') return true; if (e.nr === 0) M.ui.blase(0, String(e.text).slice(0, 60), 1); return false; }); M.ui.ereignisse(ui.spiel, M.show); },
    ergebnis(ui, m) {
      const l = m.zeilen, kopf = ui.ergEl.querySelector('thead tr'), rumpf = ui.ergEl.querySelector('tbody'), h = ui.ergEl.querySelector('h1'), ich = l.find((q) => q.nr === 0); if (!kopf || !rumpf || !l[0].mon) return; const art = (id) => (R.carCatalog.find((a) => a.id === id) || {}).emoji || '🚚';
      M.ui.anzeigeWeg();
      h.textContent = l[0].nr === 0 ? '🏆 Du hast gewonnen!' : '🏁 ' + l[0].name + ' gewinnt!'; kopf.innerHTML = '<th>Platz</th><th>Name</th><th>Punkte</th><th>platt</th><th>K. o. verteilt</th><th>Aufgaben</th><th>Leben</th>';
      rumpf.innerHTML = l.map((q) => `<tr class="${q.nr === 0 ? 'spieler p1' : q.mensch ? 'spieler p2' : 'computer'}"><td class="platz">${q.platz}.</td><td class="name">${art(q.autoId)} ${esc(q.name)}${q.weg ? ' <span class="on-weg">🚪 weg</span>' : ''}</td><td class="zeit"><b>${q.mon[0].toLocaleString('de-DE')}</b></td><td class="zeit">${q.mon[1]}</td><td class="zeit">${q.mon[2]}</td><td class="zeit">${q.mon[5] || 0}</td><td class="zeit">${q.mon[4] ? 'raus' : '❤️'.repeat(q.mon[3])}</td></tr>`).join('');
      if (ich && R.Garage) { const g = Math.min(60, Math.round(ich.mon[0] / 400)) + ich.mon[2] * 5; if (g > 0) { try { R.Garage.gutschreiben(ich.name, g); } catch (e) { /* egal */ } const p = document.createElement('p'); p.textContent = 'Für die Werkstatt: +' + g + ' 🪙'; const kn = ui.ergEl.querySelector('.knoepfe'); if (kn) kn.parentNode.insertBefore(p, kn); } }
      texte(ui.ergEl);
    },
  };
  // ---------- Waffen (24.12.): 9 Feuer, 0 Netz, ß Öl; jede alle 7 s. Der Server entscheidet, hier nur Knöpfe und Bild ----------
  const WAF = { n: 0, el: null, bis: [0, 0, 0, 0] }, PAUSE = 7;
  const waffe = (n) => { const sp = R.spiel, k = M.show && M.show.trucks[0]; if (!sp || sp.zustand !== 'online' || !k || k.ko || k.raus || k.sturz || performance.now() < WAF.bis[n] || !(sp.rennen && sp.rennen.gasErlaubt)) return; WAF.n = n; WAF.bis[n] = performance.now() + PAUSE * 1000 + 150; try { if (R.Krass && R.Krass.ton) R.Krass.ton(['', 'feuer', 'netz', 'oel'][n]); } catch (e) { /* nur Ton */ } };
  function waffenDa(ui) {
    waffenWeg(ui.spiel); if (!M.waffen) return; ui.spiel._waff = { netze: [], oel: [], kisten: [], uhr: 0, bild: null }; M.show.trucks.forEach((k) => Object.assign(k, { feuerT: 0, netz: 0, rutsch: null, brand: 0, rep: 0 })); WAF.n = 0; WAF.bis = [0, 0, 0, 0];
    const el = WAF.el = document.createElement('div'); el.className = 'kr-leiste'; el.innerHTML = [['🔥', '9', 'Feuer spucken'], ['🕸️', '0', 'Netz werfen'], ['🛢️', 'ß', 'Öl ablassen']].map(([e, t, n], i) => `<button data-w="${i + 1}" title="${n} (Taste ${t})" aria-label="${n}, Taste ${t}"><span>${e}</span><b>${t}</b></button>`).join('');
    el.querySelectorAll('button').forEach((b) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); waffe(+b.dataset.w); }); ['touchstart', 'touchmove', 'touchend', 'click'].forEach((n) => b.addEventListener(n, (e) => e.stopPropagation(), { passive: true })); }); if (document.documentElement.classList.contains('touch-an')) { el.classList.add('quer'); Object.assign(el.style, { right: 'auto', left: '54%', bottom: 'auto', top: '17vh', transform: 'translateX(-50%)' }); } document.body.appendChild(el);
  }
  function waffenWeg(sp) { if (WAF.el) WAF.el.remove(); WAF.el = null; if (sp) sp._waff = null; }
  window.addEventListener('keydown', (e) => { if (!WAF.el || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const n = { Digit9: 1, Numpad9: 1, Digit0: 2, Numpad0: 2, Minus: 3 }[e.code]; if (n) { e.preventDefault(); waffe(n); } });
  setInterval(() => { if (WAF.el) WAF.el.querySelectorAll('button').forEach((b, i) => b.classList.toggle('zu', performance.now() < WAF.bis[i + 1])); }, 200);
  // ---------- je Schritt: Höhe, Neigung, Tricks, Uhr weich nachführen ----------
  const P = R.Spiel.prototype, schritt = P.physikSchritt;
  P.physikSchritt = function (dt) {
    const r = schritt.apply(this, arguments), w = M.show, ui = this.online; if (this.zustand !== 'online' || !w || !ui || !ui._monster || !ui.vorhersage) return r; const a = 1 - Math.exp(-dt / 0.06), V = ui.vorhersage; w.zeit += dt; if (this.rennen && this.rennen.zustand === 'laeuft') w.rest = Math.max(0, w.rest - dt);
    w.autos.forEach((q) => { if (q.fall > 0) q.fall = Math.max(0, q.fall - dt); }); if (w.lief) { w.lief.lkw.forEach((q) => { if (!q.ph) return; const a = w.autos[q.nr]; if (!q.steht && !a.platt) q.t += dt; const o = M.lieferung.lkwOrt(q); a.x = A.mx + o.x; a.z = A.mz + o.z; a.kopf = o.kopf; }); w.lief.heli.forEach((q) => { if (q.nr >= 0) q.t += dt; }); if (w.auf.i >= 0) w.auf.rest = Math.max(0, w.auf.rest - dt); } w.gef.bomben.forEach((b) => { b.t += dt; }); const d = w.gef.dino; if (d.sollKopf !== undefined) d.kopf += Math.atan2(Math.sin(d.sollKopf - d.kopf), Math.cos(d.sollKopf - d.kopf)) * a;
    w.trucks.forEach((k, i) => { const f = this.fahrzeuge[i], s = k.soll; if (!f || !s) return; k.alt = { nick: k.nick, wank: k.wank, trickW: k.trickW, feder: k.feder }; k.kam = (k.kam || 0) + (s[15] - (k.kam || 0)) * a; k.kippe += (s[11] - k.kippe) * a; if (k.sturz) k.sturz.t += dt; if (k.ko) k.ko.t += dt; if (k.netz > 0) k.netz = Math.max(0.05, k.netz - dt);
      if (i === 0 && !V.sonder) { const p = V.monster.k; k.nick = p.nick; k.wank = p.wank; k.trick = p.trick; k.trickW = p.trickW; k.feder = p.feder; k.luft = p.luft; k.wackel = p.wackel; }
      else { k.nick += (s[0] - k.nick) * a; k.wank += (s[1] - k.wank) * a; if (k.trick) { k.trick.t = Math.min(A.trick.dauer, k.trick.t + dt); k.trickW = winkel(k.trick.t); } else k.trickW = 0; k.feder *= 0.9; }
      k.y = f.vehicle.y - (k.kam || 0); f.vehicle.nicken = f.vehicle.neigung = 0; });
    return r;
  };
})();
