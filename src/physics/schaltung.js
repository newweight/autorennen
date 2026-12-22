// ============================================================
// Handschaltung (22.12.) – Wahl je Spieler „Automatik“ oder „Selber schalten“, für Autorennen, Motorrad, Monster Show und LKW. Add-on, lädt ganz am Ende.
//   Automatik (Standard) = vehicle.schalt fehlt → alles rechnet bitgleich wie vorher. Offline und online (der Server rechnet mit), Computerfahrer nie.
//   Kern: je Gang ein Tempobereich (Übersetzungen aus src/ui/cockpit.js). Zu niedrig = zieht schlecht, grüner Bereich = volle Kraft, darüber = Begrenzer.
//   Im grünen Bereich hochgeschaltet = „Perfekt!“ mit kurzem Schub. Zu früh herunter geht nicht (Motor schützt sich). Im Stand springt der 1. Gang von selbst ein.
//   Tasten: allein X hoch / Y runter oder . hoch / , runter · zu zweit rechts (Pfeile) . und , · links (WASD) X und Y
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R || !R.Vehicle) return;
  const S = (R.Schaltung = {}), klemm = (x, a, b) => Math.max(a, Math.min(b, x));
  const W = { gruenAb: 0.8, gruenBis: 1.0, begrenzer: 1.04, bonus: 1.25, bonusZeit: 1.1, bremse: 1.5, runterBis: 1.12, uebers: [4.2, 2.6, 1.8, 1.35, 1.1, 1.0] };
  S.W = W;
  S.neu = (uebers, zeit) => ({ gang: 1, u: uebers || W.uebers, zeit: zeit || 0.16, pause: 0, schub: 0, x: 0, wunsch: 0, ereignis: null });
  /** Drehzahl-Anteil (1 = rote Zone) im Gang g bei Tempo v. Der höchste Gang erreicht bei Höchsttempo 0,92. */
  S.anteil = (k, g, v, vMax) => 0.92 * k.u[g - 1] * Math.max(0, v) / vMax;
  /** Zugkraft: 1 = wie Automatik. */
  S.kraft = (x, oberster) => (x >= W.begrenzer && !oberster ? 0 : x > 1 && !oberster ? 1 - (x - 1) / (W.begrenzer - 1) : x < 0.55 ? 0.3 + 0.7 * Math.pow(x / 0.55, 1.4) : 1);
  S.schalten = function (v, um) {
    const k = v.schalt; if (!k) return false; if (k.pause > 0) { k.wunsch = um; return false; } const n = k.gang + um, vM = v.daten.vMax;
    if (n < 1 || n > k.u.length) return false;
    if (um < 0 && S.anteil(k, n, v.vLaengs, vM) > W.runterBis) { k.ereignis = 'zuSchnell'; return false; }
    const x = S.anteil(k, k.gang, v.vLaengs, vM); if (um > 0 && x >= W.gruenAb && x <= W.begrenzer + 0.03 && v.vLaengs > 3) { k.schub = W.bonusZeit; k.ereignis = 'perfekt'; } else { k.ereignis = um > 0 ? 'hoch' : 'runter'; if (um > 0) k.schub = 0; }
    k.gang = n; k.pause = k.zeit; return true;
  };
  function schritt(v, dt, s, hilfe, umwelt, fahren) {
    const k = v.schalt, d = v.daten, b = d.beschleunigung, gas = (s && s.gas) || 0, oben = k.gang === k.u.length;
    k.pause = Math.max(0, k.pause - dt); if (k.wunsch && k.pause === 0) { const w = k.wunsch; k.wunsch = 0; S.schalten(v, w); }      // schnell zweimal getippt: der zweite Gang folgt
    k.schub = Math.max(0, k.schub - dt);
    if (Math.abs(v.vLaengs) < 0.8 && k.gang > 1 && (gas === 0 || (s && s.bremse > 0))) k.gang = 1;
    k.x = S.anteil(k, k.gang, v.vLaengs, d.vMax);
    // im 1. Gang fährt man immer kräftig an; Rückwärtsgang wie bisher
    let f = v.vLaengs < 0.5 && (s && s.bremse > 0) ? 1 : k.gang === 1 && k.x < 0.9 ? 1 : S.kraft(k.x, oben); if (k.pause > 0) f *= 0.15; else if (k.schub > 0) f *= W.bonus;
    d.beschleunigung = b * f; fahren.call(v, dt, s, hilfe, umwelt); d.beschleunigung = b;
    if (v.vLaengs > 1) { if (k.x > W.begrenzer && !oben) v.vLaengs -= Math.min(6, (k.x - W.begrenzer) * 30) * dt; else if (gas < 0.05) v.vLaengs = Math.max(0.5, v.vLaengs - W.bremse * Math.min(1, k.x) * dt); }      // Motorbremse
    k.x = S.anteil(k, k.gang, v.vLaengs, d.vMax);
  }
  { const P = R.Vehicle.prototype, alt = P.schritt; P.schritt = function (dt, s, hilfe, umwelt) { return this.schalt ? schritt(this, dt, s, hilfe, umwelt, alt) : alt.call(this, dt, s, hilfe, umwelt); }; }
  // Online: der Server schaltet mit (Eingabe-Bit u, ich.hg), die Vorhersage rechnet genauso
  S.zusatz = {
    vor(V, e) { if (e.u && V.vp.schalt) S.schalten(V.vp, e.u); },
    laden(V, ich) { const k = V.vp.schalt; if (!k) return; if (!ich.hg) { k.fehlt = (k.fehlt || 0) + 1; return; } k.fehlt = 0; k.gang = ich.hg[0]; k.pause = ich.hg[1]; k.schub = ich.hg[2]; k.wunsch = ich.hg[3]; },
  };
  if (R.NetzVorhersage && R.NetzZusatz) R.NetzZusatz.push(S.zusatz);
  if (!R.Spiel || !R.Menue || typeof document === 'undefined') return;

  // ---------- Einstellung je Spieler ----------
  const MONSTER = window.MONSTER === true, LKW = window.LKW === true, KEY = 'spiel.schaltung.v1', P = R.Spiel.prototype; S.hand = [false, false];
  try { const w = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(w)) S.hand = [w[0] === true, w[1] === true]; } catch (e) { /* egal */ }
  S.setzen = (i, an) => { S.hand[i] = !!an; try { localStorage.setItem(KEY, JSON.stringify(S.hand)); } catch (e) { /* egal */ } };
  const css = `.gs-anz{position:absolute;right:1.1em;bottom:1.1em;display:grid;grid-template-columns:auto auto;align-items:end;gap:.2em .55em;padding:.45em .65em .5em;border-radius:.8em;background:rgba(10,14,32,.8);color:#fff;font:800 16px Arial,sans-serif;pointer-events:none}.gs-anz b{font-size:3.1em;line-height:.95;min-width:.75em;text-align:center}.gs-saeule{position:relative;width:.95em;height:4.6em;border-radius:.35em;overflow:hidden;background:linear-gradient(to top,#2f4fa8 0 48%,#3f86ff 48% 69%,#35c759 69% 87%,#ff3b30 87%)}.gs-saeule i{position:absolute;inset:0;background:rgba(8,11,26,.86);transform-origin:top}.gs-anz small{grid-column:1/3;font-size:.76em;font-weight:700;color:#cfd6f3;text-align:center;white-space:nowrap}.gs-anz.gruen b{color:#4ce06f}.gs-anz.rot b{color:#ff5a4d}.gs-anz.rot{outline:.16em solid #ff5a4d}.split .gs-anz{font-size:12px;right:.5em;bottom:.6em}
.gs-zeile{display:flex;align-items:center;justify-content:center;gap:.45em;flex-wrap:wrap;font-weight:800;color:#fff}.gs-zeile.zeile{justify-content:flex-start;gap:.4em}.gs-zeile .pille{cursor:pointer;pointer-events:auto}.gs-zeile kbd{font:inherit;font-size:.8em;color:#ffd23a;background:#111527;border:.08em solid #59659a;border-radius:.3em;padding:.05em .4em}.gs-touch{position:fixed;z-index:30;left:14px;width:62px;height:62px;border-radius:50%;border:2px solid #fff8;background:#14204cc8;color:#fff;font:900 24px Arial;touch-action:none;user-select:none;-webkit-user-select:none}`;
  { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  // ---------- Menü: Zeile „Schaltung“ ----------
  const MP = R.Menue.prototype, zeichnen = MP.zeichnen, taste = MP.taste, zwei = (m) => m.e && m.e.modus === 'zwei';
  const seiten = (m) => (zwei(m) ? (R.config.tasten.zweiLinks === 1 ? [1, 0] : [0, 1]) : [0]);
  function zeile(m) {
    const el = document.createElement('div'); el.className = 'gs-zeile'; const kn = MONSTER ? 'button' : 'span', an = MONSTER ? 'an' : 'pille aktiv', aus = MONSTER ? '' : 'pille';
    const T = (i) => (zwei(m) ? (i === 1 ? 'X hoch, Y runter' : '. hoch, , runter') : 'X hoch, Y runter');
    el.innerHTML = '<span>🕹️ Schaltung <kbd>K</kbd></span>' + seiten(m).map((i) => `${zwei(m) ? `<span></span><span class="gs-n"></span>` : ''}<${kn} data-gs="${i}:0" class="${S.hand[i] ? aus : an}">Automatik</${kn}><${kn} data-gs="${i}:1" class="${S.hand[i] ? an : aus}" title="${T(i)}">Selber schalten</${kn}>`).join('') + (seiten(m).some((i) => S.hand[i]) ? `<span style="font-size:.85em;color:#ffd23a">${seiten(m).filter((i) => S.hand[i]).map((i) => (zwei(m) ? m.e.fahrer[i] + ': ' : '') + T(i)).join(' · ')}</span>` : '');
    el.querySelectorAll('.gs-n').forEach((q, j) => { q.textContent = m.e.fahrer[seiten(m)[j]]; });
    el.addEventListener('click', (ev) => { const q = ev.target.closest('[data-gs]'); if (!q) return; ev.stopPropagation(); const [i, a] = q.dataset.gs.split(':'); S.setzen(+i, a === '1'); m.zeichnen(); });
    return el;
  }
  MP.zeichnen = function () {
    const r = zeichnen.apply(this, arguments);
    try { const wo = MONSTER ? this.wurzel.querySelector('.mm-unten') : this.wurzel.querySelector('.m-start .m-einstellungen'); if (wo) { const z = zeile(this); if (MONSTER) { z.classList.add('mm-grafik'); wo.appendChild(z); } else { const h = wo.querySelector('h3'); z.classList.add('zeile'); if (h && h.parentNode === wo) h.after(z); else wo.prepend(z); } } } catch (e) { console.error("Schaltung (Menü):", e); }
    return r;
  };
  MP.taste = function (c) {
    if (c === 'KeyK' && !(this.garageUi && this.garageUi.sichtbar) && !(R.Pimp && R.Pimp.offen && R.Pimp.offen.sichtbar) && this.wurzel.querySelector('.gs-zeile')) {
      if (!zwei(this)) S.setzen(0, !S.hand[0]); else { const n = ((S.hand[0] ? 1 : 0) + (S.hand[1] ? 2 : 0) + 1) % 4; S.setzen(0, n & 1); S.setzen(1, n & 2); }
      this.zeichnen(); return true;
    }
    return taste.apply(this, arguments);
  };

  // ---------- Rennen ----------
  const huelle = (name, fn) => { const alt = P[name]; P[name] = function (...a) { return fn.call(this, () => alt.apply(this, a), ...a); }; };
  let anz = [], tasten = [];
  const weg = () => { anz.forEach((a) => a.el.remove()); anz = []; tasten.forEach((b) => b.remove()); tasten = []; };
  const mensch = (sp, i) => { const f = sp.fahrzeuge[i]; return f && f.istSpieler && !f.autopilot && !f.ausgeschieden && f.vehicle.schalt ? f : null; };
  /** Wagen hinter Anzeige i (online ist die einzige Anzeige der eigene Platz im Feld). */
  const wagen = (sp, i) => sp.fahrzeuge[sp.zustand === 'online' && sp.online ? sp.online.du : i], faehrt = (sp) => !!sp && (sp.zustand === 'rennen' || sp.zustand === 'online');
  huelle('rennenStarten', function (alt) { const r = alt(); weg(); if (this.zustand === 'rennen') aufbauen(this); return r; });
  function aufbauen(sp) { bauen.call(sp); }
  function bauen() {
    const n = this.kameras.length;
    for (let i = 0; i < n; i++) { const f = wagen(this, i); if (!f || !S.hand[i]) continue; const m = R.cockpit && R.cockpit.motor ? R.cockpit.motor(f.auto) : null; f.vehicle.schalt = S.neu(m && m.uebers, LKW ? 0.32 : MONSTER ? 0.22 : 0.16);
      const h = this.huds[i], el = document.createElement('div'); el.className = 'gs-anz'; el.innerHTML = `<b>1</b><span class="gs-saeule"><i></i></span><small>${n > 1 && i === 0 ? '. hoch &nbsp; , runter' : 'X hoch &nbsp; Y runter'}</small>`; (h && h.el ? h.el : document.body).appendChild(el); anz.push({ el, i, b: el.querySelector('b'), s: el.querySelector('i') }); }
    if (S.hand[0] && n === 1 && R.Touch && R.Touch.an && R.Touch.an()) [['▲', 1, 74], ['▼', -1, 0]].forEach(([t, um, y]) => { const b = document.createElement('button'); b.className = 'gs-touch'; b.textContent = t; b.setAttribute('aria-label', um > 0 ? 'Hochschalten' : 'Herunterschalten'); b.style.bottom = `calc(44% + ${y}px)`; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); los(0, um); }); document.body.appendChild(b); tasten.push(b); });
  }
  huelle('szeneAbbauen', function (alt) { weg(); return alt(); });
  let warte = [];
  function los(i, um) { const sp = R.spiel; if (!faehrt(sp) || sp.pausiert) return; if (sp.zustand === 'online') { if (sp.online && sp.online.phase === 'rennen' && !sp.online.dialog && wagen(sp, 0).vehicle.schalt && warte.length < 4) warte.push(um); return; } const f = mensch(sp, i); if (f) S.schalten(f.vehicle, um); }
  const TASTEN = { KeyX: [1, 1], KeyZ: [1, -1], KeyY: [1, -1], Period: [0, 1], Comma: [0, -1] };      // KeyZ = Taste „Y“ auf deutschen Tastaturen
  window.addEventListener('keydown', (e) => { const t = TASTEN[e.code]; if (!t || e.repeat || e.metaKey || e.ctrlKey) return; const sp = R.spiel; if (faehrt(sp)) los(sp.kameras.length < 2 ? 0 : t[0], t[1]); });

  const ton = (fn) => { try { const A = R.Audio; if (A && A._bereit && A._bereit()) fn(A); } catch (e) { /* nur Ton */ } };
  huelle('physikSchritt', function (alt) {
    alt(); if (!faehrt(this)) return;
    for (let i = 0; i < this.kameras.length; i++) { const f = wagen(this, i), k = f && f.vehicle.schalt; if (!k || !k.ereignis) continue; const e = k.ereignis; k.ereignis = null; if (f.autopilot) continue; if (this.zustand === 'online') { const j = performance.now(); if (e === k.letztE && j - k.letztT < 450) continue; k.letztE = e; k.letztT = j; }      // Nachrechnen meldet dasselbe noch einmal
      const nr = this.fahrzeuge.indexOf(f);
      if (e === 'perfekt') { this._meldung(i, '⚡ Perfekt geschaltet!', 750); ton((A) => A._ton(660, 990, 0.14, 'triangle', 0.16, 0)); } else if (e === 'zuSchnell') this._meldung(i, '✋ Erst bremsen, dann runter!', 900);
      if (e !== 'zuSchnell') ton((A) => { A._stoss(0.07, 0.28, 'bandpass', LKW ? 420 : 900, 260, 2); const q = A._stimmen && A._stimmen.get(nr); if (q) { if (e === 'runter') q.blip = 0.1; else q.dip = k.zeit; } }); }
  });
  // ---------- Online ----------
  S.online = {
    /** Nach dem Aufbau des Online-Rennens: will der Spieler selbst schalten, bekommt der Server Schaltzeit und Übersetzungen mit der geladen-Nachricht. */
    aufbau(ui, msg) {
      weg(); warte = []; const f = ui.spiel.fahrzeuge[ui.du], V = ui.vorhersage; if (!S.hand[0] || !f || !V || !ui.serverHs) return;
      bauen.call(ui.spiel); const k = f.vehicle.schalt; if (!k) return; V.vp.schalt = k; msg.hs = [k.zeit].concat(k.u);      // Anzeige-Wagen und Vorhersage teilen sich den Gang
    },
    eingabe(ui, msg) { if (warte.length) msg.u = warte.shift(); },
  };
  // Lobby: Zeile „Schaltung“ unter „Deine Wahl“ (gilt nur für das eigene Fahrzeug)
  if (R.Online && R.Online.Bildschirm) { const B = R.Online.Bildschirm.prototype, z = B.zeichnen; B.zeichnen = function () { const r = z.apply(this, arguments); try { if (this.ansicht === 'lobby' && this.serverHs && this.wurzel) { const wo = Array.from(this.wurzel.querySelectorAll('.on-zeile')).filter((e) => /Fahrhilfe/.test(e.textContent)).pop(); if (wo) { const d = document.createElement('div'); d.className = 'on-zeile'; d.innerHTML = `<div class="on-label">🕹️ Schaltung</div><div class="on-werte"><span class="pille${S.hand[0] ? '' : ' aktiv'}" data-gso="0">Automatik</span><span class="pille${S.hand[0] ? ' aktiv' : ''}" data-gso="1">Selber schalten</span></div>`; d.addEventListener('click', (e) => { const q = e.target.closest('[data-gso]'); if (!q) return; e.stopPropagation(); S.setzen(0, q.dataset.gso === '1'); this.zeichnen(); }); wo.after(d); } } } catch (e) { /* nur Optik */ } return r; }; }
  // Autopilot (Tests, Zuschauen) fährt immer Automatik
  huelle('autopilot', function (alt, i, an) { const f = this.fahrzeuge.find((x) => x.istSpieler && x.spielerNr === i); if (f && an !== false) f.vehicle.schalt = null; return alt(); });
  huelle('zeichnen', function (alt) {
    anz.forEach((a) => { const f = wagen(this, a.i), k = f && f.vehicle.schalt; if (!k) { if (a.z !== 'weg') { a.z = 'weg'; a.el.style.display = 'none'; } return; }
      const x = Math.round(klemm(k.x, 0, 1.15) * 50) / 50, oben = k.gang === k.u.length, z = x > W.gruenBis && !oben ? 'rot' : x >= W.gruenAb && !oben ? 'gruen' : '', g = f.vehicle.vLaengs < -0.5 ? 'R' : String(k.gang);
      if (a.x !== x) { a.x = x; a.s.style.transform = `scaleY(${1 - x / 1.15})`; } if (a.g !== g) { a.g = g; a.b.textContent = g; } if (a.z !== z) { a.z = z; a.el.className = 'gs-anz ' + z; } });
    return alt();
  });
  // ---------- Instrumente und Motorklang folgen dem gewählten Gang ----------
  const beiTempo = (auto, v) => { const sp = R.spiel; if (!faehrt(sp)) return null; for (let i = 0; i < sp.kameras.length; i++) { const f = wagen(sp, i); if (f && f.vehicle.schalt && f.auto === auto && f.vehicle.vLaengs === v) return f.vehicle.schalt; } return null; };
  if (R.cockpit && R.cockpit.getriebe) { const alt = R.cockpit.getriebe; R.cockpit.getriebe = function (auto, v, vMax) { const r = alt.apply(this, arguments), k = beiTempo(auto, v); if (!k) return r; r.rpm = klemm(k.x * r.rot, r.leerlauf, r.begr); r.anteil = r.rpm / r.rot; r.gang = v < -0.5 ? -1 : k.gang; r.hand = true; return r; }; }
  if (R.Audio && R.Audio.motorUpdate) { const alt = R.Audio.motorUpdate; R.Audio.motorUpdate = function (id, d) {
    const sp = R.spiel, f = faehrt(sp) && typeof id === 'number' && (sp.zustand === 'online' ? sp.online && id === sp.online.du : id < sp.kameras.length) ? sp.fahrzeuge[id] : null, k = f && f.vehicle.schalt, q = k && this._stimmen && this._stimmen.get(id); if (!q || !d || !q.profil) return alt.apply(this, arguments);
    const p = q.profil, gas = d.gas || 0, war = d.drehzahl; let ziel = p.leerlauf + (p.rpmMax * 0.97 - p.leerlauf) * klemm(k.x, 0, 1.03); if (k.gang === 1) ziel = Math.max(ziel, p.leerlauf + (p.startRpm - p.leerlauf) * gas); if (k.x > 1 && k.gang < k.u.length) ziel -= (Math.floor(performance.now() / 45) % 2) * p.rpmMax * 0.05;      // Begrenzer rattert
    f._hr = f._hr ? f._hr + (ziel - f._hr) * Math.min(1, (d.dt || 0.016) * 14) : ziel; d.drehzahl = f._hr; const r = alt.apply(this, arguments); d.drehzahl = war; return r; }; }
})();
