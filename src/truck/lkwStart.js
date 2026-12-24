// ============================================================
// Jonas LKW-Rennen (L1) – Verdrahtung, läuft NACH main.js (und Grafik), nur mit window.LKW === true. Alles Umhüllungen zur Laufzeit (Muster: motoStart.js, monsterStart.js).
//   Leertaste / E = Wasser auf die Bremsen · rechte Umschalttaste / Q = Hupe (Tiere rennen weg)
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (window.LKW !== true || !R || !R.Spiel || !R.Menue || !R.LKW || !R.LKW.Kern) return;
  const L = R.LKW, K = L.Kern, P = R.Spiel.prototype, zw = (a, b) => a + Math.random() * (b - a);
  const huelle = (name, fn) => { const alt = P[name]; P[name] = function (...a) { return fn.call(this, (...b) => alt.apply(this, b.length ? b : a), ...a); }; };
  const FEST = { schaden: false, krankenwagen: false, abschleppwagen: false, geisterfahrer: false, verkehr: 'aus', nurRennautos: false, zufall: false, spass: false, geist: false, welt: '', variante: '' }, IDS = ['lkw-kipper', 'lkw-koffer'];
  const heil = (e) => { if (!e) return; const da = (id) => R.carCatalog.waehlbare().some((a) => a.id === id); if (!Array.isArray(e.autoIds)) e.autoIds = IDS.slice(); for (let i = 0; i < 2; i++) if (!da(e.autoIds[i])) e.autoIds[i] = IDS[i]; if (!L.STRECKEN.includes(e.streckeId)) e.streckeId = 'wiese'; e.autoVorFormel = null; };

  // ---------- Menü ----------
  const M = R.Menue.prototype, zeigen = M.zeigen, zeichnen = M.zeichnen, modusKarte = M.modusKarte;
  const TEXTE = { 'Schnell (220–270 km/h)': 'Schnell (170 km/h)', 'Welches Auto fährst du?': 'Welchen LKW fährst du?', 'Wählt eure Autos!': 'Wählt eure LKW!', 'Auto': 'LKW', 'Du fährst gegen die Computer-Autos': 'Du fährst gegen die Computer-LKW', '🔧 Garage – Auto aufmotzen': '🔧 Werkstatt – LKW aufmotzen', 'Garage – Auto aufmotzen': 'Werkstatt – LKW aufmotzen' };
  M.zeigen = function () { heil(this.spiel && this.spiel.einstellungen); return zeigen.apply(this, arguments); };
  M.zeichnen = function () {
    heil(this.spiel && this.spiel.einstellungen); const r = zeichnen.apply(this, arguments);
    try {
      ['schaden', 'geister', 'krankenwagen', 'abschleppwagen'].forEach((z) => this.wurzel.querySelectorAll('[data-a^="wert:' + z + ':"]').forEach((el) => { const q = el.closest('.zeile'); if (q) q.style.display = 'none'; }));
      { const q = this.wurzel.querySelector('.pille.welt'), z = q && q.closest('.m-welt'); if (z) z.style.display = 'none'; }      // beim LKW gibt es nur eine Welt
      this.wurzel.querySelectorAll('[data-a^="wert:rennautos:"], [data-a^="fokus:"]').forEach((el) => { if (/^wert/.test(el.dataset.a) || /Nur Rennautos/.test(el.textContent) && !el.classList.contains('zeile')) el.style.display = 'none'; });
      const w = document.createTreeWalker(this.wurzel, NodeFilter.SHOW_TEXT, null); for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.nodeValue.trim(); if (TEXTE[t]) n.nodeValue = n.nodeValue.replace(t, TEXTE[t]); else if (/🏎️?/.test(t)) n.nodeValue = n.nodeValue.replace(/🏎️?/g, '🚚'); }
      // „Los geht's“ bleibt immer sichtbar: unter den (scrollbaren) Einstellungen statt darin
      const ak = this.wurzel.querySelector('.m-start .m-aktionen'), inh = this.wurzel.querySelector('.m-inhalt'); if (ak && inh) { ak.style.cssText = 'flex:0 0 auto;align-self:center;padding:.25em .8em;border-radius:1em;background:rgba(14,24,58,.88);flex-wrap:nowrap;font-size:.8em'; inh.style.cssText = 'flex:1 1 auto;min-height:0;overflow-y:auto'; inh.after(ak); }
    } catch (e) { /* nur Optik */ }
    return r;
  };
  L.onlineOrig = { htmlOnlineKarte: M.htmlOnlineKarte, onlineOeffnen: M.onlineOeffnen };      // lkwOnline.js stellt sie wieder her
  M.htmlOnlineKarte = () => ''; M.onlineOeffnen = () => {};
  M.modusKarte = function (k) { if (k === 'online' && !L.onlineAn) { const e = this.e || {}; return modusKarte.call(this, (e.spielart || 'rennen') === 'rennen' && e.modus !== 'zwei' ? 'elimination' : 'solo'); } return modusKarte.apply(this, arguments); };

  // ---------- Tasten: gehalten = Wasser, gedrückt = Hupe ----------
  const WASSER = ['Space', 'KeyE'], HUPE = ['ShiftRight', 'KeyQ'], an = [false, false], tipp = [false, false];
  const nr = (c, l) => { const i = l.indexOf(c); return i < 0 ? -1 : R.spiel && R.spiel.kameras.length < 2 ? 0 : i; };
  window.addEventListener('keydown', (e) => { let i = nr(e.code, WASSER); if (i >= 0) an[i] = true; i = nr(e.code, HUPE); if (i >= 0 && !e.repeat) hupen(i); });
  window.addEventListener('keyup', (e) => { const i = nr(e.code, WASSER); if (i >= 0) an[i] = false; }); window.addEventListener('blur', () => { an[0] = an[1] = false; });
  P.itemEinsetzen = function () { /* Leertaste ist hier Wasser */ };
  const ton = (fn) => { try { const A = R.Audio; if (A && A._bereit && A._bereit()) fn(A); } catch (e) { /* nur Ton */ } };
  /** Wagen hinter Anzeige i (online ist die einzige Anzeige der eigene Platz im Feld). */
  L.wagen = (sp, i) => sp.fahrzeuge[sp.zustand === 'online' && sp.online ? sp.online.du : i];
  L.wasser = () => an[0] || an[1] || tipp[0];
  function hupTon(id, laut) {
    const h = { 'lkw-kipper': 1, 'lkw-koffer': 1.19, 'lkw-tank': 1.12, 'lkw-holz': 0.94, 'lkw-sattel': 0.84 }[id] || 1;
    if (R.Klang && R.Klang.hupe('lkw', { laut: 1.25 * laut, rate: h, hall: 0.45, lp: 900 + 11000 * laut })) return;
    ton((A) => { [[146, 0.3], [185, 0.26], [220, 0.22]].forEach(([q, g]) => { A._ton(q * h * 0.96, q * h, 0.85, 'sawtooth', g * 0.55 * laut, 0); A._ton(q * h * 1.004, q * h * 1.004, 0.85, 'square', g * 0.16 * laut, 0.01); }); });
  }
  function hupen(i) {
    if (R.spiel && R.spiel.zustand === 'online') { if (L.online) L.online.hupen(R.spiel); return; }
    const sp = R.spiel, f = sp && sp.zustand === 'rennen' && !sp.pausiert && sp.fahrzeuge[i]; if (!f || !f.vehicle.lkw || f.ausgeschieden) return; const t = performance.now(); if (t - (f._hupe || -9e9) < 700) return; f._hupe = t;
    hupTon(f.auto.id, 1);
    const v = f.vehicle, sx = -Math.sin(v.heading), sz = -Math.cos(v.heading); let weg = 0;
    if (sp.tiere && sp.tiere._erschrecken) (sp.tiere.tiere || []).forEach((q) => { try { const s = sp.tiere.slots[q.slot], dx = s.x - v.x, dz = s.z - v.z; if (q.zustand !== 'flieht' && Math.hypot(dx, dz) < 70 && dx * sx + dz * sz > -4) { sp.tiere._erschrecken(q, v); weg++; } } catch (e) { /* egal */ } });
    if (weg) sp._meldung(i, '📯 Platz da!', 1100);
  }

  // ---------- Rennen ----------
  huelle('rennenStarten', function (alt, einst, opt) { Object.assign(this.einstellungen, FEST); heil(this.einstellungen); const e = Object.assign({}, einst || {}, FEST); if (e.autoIds) { e.autoIds = e.autoIds.slice(); heil(e); } an[0] = an[1] = false;
    const r = alt(e, opt); if (this.rennen) this.rennen.bei('runde', (t) => { const f = this.fahrzeuge[t.nr], k = f && f.vehicle.lkw; if (k) { if (k.wasser < 0.95 && t.istSpieler) this._meldung(t.nr, '💧 Wasser aufgefüllt', 1300); K.runde(k); } }); anzeigeBauen(this); return r; });
  huelle('fahrzeugHinzufuegen', function (alt, auto) { const f = alt(); if (auto && auto.sonderbau === 'lkw') f.vehicle.lkw = K.neu(); return f; });
  ['zuruecksetzen'].forEach((n) => huelle(n, function (alt, i) { const r = alt(), k = this.fahrzeuge[i] && this.fahrzeuge[i].vehicle.lkw; if (k) { k.kipp = k.kippV = k.sog = 0; k.hitze *= 0.5; } return r; }));
  // Startplätze: LKW sind lang, die Reihen stehen weiter auseinander
  R.Strecke.prototype.startpositionen = function (n) { return Array.from({ length: n }, (_, i) => { const links = i % 2 === 1, p = this.spline.punktBei(-(9 + Math.floor(i / 2) * 13 + (links ? 6.5 : 0))), q = links ? -3.2 : 3.2; return { x: p.x + p.nx * q, z: p.z + p.nz * q, heading: Math.atan2(-p.tx, -p.tz) }; }); };
  huelle('physikSchritt', function (alt, dt) {
    if (this.zustand === 'rennen' && this.strecke) {
      const los = this.rennen && this.rennen.gasErlaubt;
      K.umgebung(this, dt, (f, i, k) => los && (i < this.kameras.length && !f.autopilot ? an[i] || tipp[i] : K.kiWasser(k)));
    }
    alt();
    if (this.zustand !== 'rennen') return;
    this.fahrzeuge.forEach((f, i) => { const k = f.vehicle.lkw; if (!k) return; const b = (f.vehicle.letzteSteuerung.bremse || 0) > 0.3;
      if (i < this.kameras.length) {
        if (k.ereignis === 'heiss') this._meldung(i, '🔥 Bremsen heiß! Wasser: ' + (this.kameras.length > 1 && i === 1 ? 'E' : 'Leertaste'), 1900); else if (k.ereignis === 'kippt') { this._meldung(i, '⚠️ Zu schnell! Er kippt!', 1200); ton((A) => A._stoss(0.5, 0.3, 'bandpass', 900, 300, 3)); }
        if (k._b && !b && f.vehicle.vLaengs > 1) ton((A) => { if (!R.Klang || !R.Klang.spiel('druckluft', { laut: 0.3, rate: 0.9 + Math.random() * 0.2 })) A._stoss(0.42, 0.16, 'highpass', 5200, 2400, 0.7); });      // Druckluft zischt
        if (k.spritzt && !k._sp) ton((A) => { if (!R.Klang || !R.Klang.spiel('druckluft', { laut: 0.35, rate: 0.65 })) A._stoss(0.9, 0.2, 'highpass', 3000, 5200, 0.6); }); }
      k._b = b; k._sp = k.spritzt; k.ereignis = null; });
  });

  // ---------- Pose, Glut, Rauch, Dampf ----------
  const _p = new THREE.Vector3(), teil = (sp, add, a) => { const X = R.Grafik && R.Grafik.Effekte; if (X && X.teilchen) X.teilchen(sp, add, a); };
  const df = R.dach.frame; let letzt = 0;
  R.dach.frame = function (sp, dt) {
    df.call(R.dach, sp, dt); if (sp.zustand === 'menue') return; const al = sp.zustand === 'rennen' && !sp.pausiert ? Math.min(1, sp.uhr.rest / R.config.physik.schritt) : 1, j = performance.now(), d = sp.pausiert ? 0 : Math.min(0.05, Math.max(0, (j - letzt) / 1000)); letzt = j;
    sp.fahrzeuge.forEach((f) => {
      const U = f.mesh && f.mesh.userData, k = f.vehicle.lkw; if (!U || !U.lkw || !k || f.ausgeschieden) return; const v = f.vehicle, q = (k.ka === undefined ? k.kipp : k.ka + (k.kipp - k.ka) * al);
      // q > 0 = Rechtskurve: der Aufbau legt sich nach links (außen); über 1 heben die inneren Räder ab
      U.wiege.rotation.z = Math.max(-1, Math.min(1, q)) * 0.07; U.wiege.position.y = Math.sin(j * 0.03 + v.x) * 0.004 * Math.min(1, 6 / (2 + Math.abs(v.vLaengs))); const u = Math.max(0, Math.abs(q) - 1), w = Math.min(0.2, u * 0.5) * Math.sign(q);
      U.kippe.rotation.z = w; U.kippe.position.set(-Math.sign(w) * 1.15 * (1 - Math.cos(w)), Math.abs(Math.sin(w)) * 1.15, 0); f.mesh.rotation.z *= 0.3;
      const h = Math.max(0, (k.hitze - 0.4) / 0.6); U.glut.opacity = h * 0.95; U.glut.color.setRGB(1, 0.12 + h * 0.4, 0.02 + h * h * 0.2); U.glutRinge.forEach((r) => { r.visible = h > 0.01; });
      if (d <= 0 || !sp.kameras.some((c) => Math.hypot(c.kamera.position.x - v.x, c.kamera.position.z - v.z) < 90)) return;
      const vx = -Math.sin(v.heading) * v.vLaengs, vz = -Math.cos(v.heading) * v.vLaengs, stelle = (o) => _p.set(o[0], o[1], o[2]).applyMatrix4(f.mesh.matrixWorld);
      const gas = v.letzteSteuerung.gas || 0; k.ra = Math.min(4, (k.ra || 0) + d * gas * (v.vLaengs < 14 ? 26 : 7));
      while (k.ra >= 1) { k.ra--; stelle(U.auspuff[Math.random() < 0.5 ? 0 : 1]); const g = zw(0.16, 0.3); teil(sp, false, [_p.x, _p.y, _p.z, vx * 0.55 + zw(-0.4, 0.4), zw(1.6, 3), vz * 0.55 + zw(-0.4, 0.4), zw(0.6, 1.2), 0.25, 1.3, [g, g, g], [0.5, 0.5, 0.5], v.vLaengs < 14 ? 0.42 : 0.2, -0.5, 1.2]); }
      k.da = Math.min(6, (k.da || 0) + d * (k.spritzt ? 90 : k.hitze > 0.75 ? 16 : 0));
      while (k.da >= 1) { k.da--; stelle(U.duesen[Math.floor(Math.random() * 4)]); const heiss = k.hitze > 0.3 || !k.spritzt; teil(sp, false, [_p.x, _p.y, _p.z, vx * 0.7 + zw(-1.2, 1.2), zw(0.6, 2.4), vz * 0.7 + zw(-1.2, 1.2), zw(0.5, 1.1), 0.35, heiss ? 2.2 : 1, k.spritzt ? [0.93, 0.97, 1] : [0.6, 0.58, 0.56], [0.96, 0.97, 0.98], k.spritzt ? 0.6 : 0.3, k.spritzt ? -0.4 : -0.8, 1.4]); }
    });
  };

  // ---------- Anzeige: Bremse + Wasser ----------
  function stil() { if (document.getElementById('lkw-stil')) return; const s = document.createElement('style'); s.id = 'lkw-stil';
    s.textContent = '.lk-anz{position:absolute;right:1.1em;top:34%;display:grid;gap:.45em;padding:.6em .7em;border-radius:.7em;background:rgba(14,20,44,.72);color:#fff;font:700 15px Arial,sans-serif;width:9.4em}.lk-z{display:grid;grid-template-columns:1.5em 1fr;align-items:center;gap:.4em}.lk-b{height:.85em;border-radius:.45em;background:#2b3356;overflow:hidden}.lk-b i{display:block;height:100%;width:100%;transform-origin:left;background:#4bc26a}.lk-w i{background:#4aa8ff}.lk-t{font-size:.8em;color:#cfd6f3}.lk-anz.heiss{background:rgba(150,28,10,.82)}.lk-anz.kipp{outline:.2em solid #ffd23a}.split .lk-anz{font-size:13px;top:36%}.lk-knopf{position:fixed;z-index:30;bottom:38%;width:64px;height:64px;border-radius:50%;border:2px solid #fff8;background:#14204cb8;font-size:28px;touch-action:none;user-select:none;-webkit-user-select:none}html.t-rennen .lk-knopf{bottom:auto;right:auto!important;top:max(126px,var(--hu,0px))}html.t-rennen .lk-knopf.w{left:calc(var(--rand) + 216px)}html.t-rennen .lk-knopf.h{left:calc(var(--rand) + 288px)}html.t-rennen .lk-t{display:none}@media (max-height:520px){html.t-rennen .lk-anz{font-size:9.5px!important;top:114px;right:8px;gap:.35em;padding:.45em .6em}}'; s.textContent += 'html.t-rennen #touch .t-item,html.t-rennen .lk-t{display:none!important}'; document.head.appendChild(s); }
  let anz = [];
  const weg = () => { anz.forEach((a) => a.el.remove()); anz = []; document.querySelectorAll('.lk-knopf').forEach((b) => b.remove()); tipp[0] = tipp[1] = false; };
  function anzeigeBauen(sp) {
    weg(); stil(); const zwei = sp.kameras.length > 1;
    sp.huds.forEach((h, i) => { if (!h.el) return; const el = document.createElement('div'); el.className = 'lk-anz'; el.innerHTML = `<div class="lk-z"><span>🛑</span><span class="lk-b lk-h"><i></i></span></div><div class="lk-z"><span>💧</span><span class="lk-b lk-w"><i></i></span></div><div class="lk-t">${zwei && i === 1 ? 'E Wasser · Q Hupe' : zwei ? 'Leertaste Wasser<br>⇧ rechts Hupe' : 'Leertaste Wasser<br>Q Hupe'}</div>`; h.el.appendChild(el); anz.push({ el, h: el.querySelector('.lk-h i'), w: el.querySelector('.lk-w i'), i }); });
    if (window.matchMedia && matchMedia('(pointer:coarse)').matches && !zwei) [['💧', 12, () => { tipp[0] = true; }, () => { tipp[0] = false; }], ['📯', 86, () => hupen(0), () => {}]].forEach(([t, r, auf, zu]) => { const b = document.createElement('button'); b.className = 'lk-knopf ' + (t === '💧' ? 'w' : 'h'); b.textContent = t; b.setAttribute('aria-label', t === '💧' ? 'Wasser auf die Bremsen' : 'Hupe'); b.style.right = r + 'px'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); auf(); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => b.addEventListener(n, zu)); document.body.appendChild(b); });
  }
  huelle('szeneAbbauen', function (alt) { weg(); return alt(); });
  huelle('zeichnen', function (alt) {
    anz.forEach((a) => { const f = L.wagen(this, a.i), k = f && f.vehicle.lkw; if (!k) return; const h = Math.round(k.hitze * 50) / 50, w = Math.round(k.wasser * 50) / 50, z = (k.hitze > K.W.heissAb ? 'heiss ' : '') + (Math.abs(k.kipp) > 1.03 ? 'kipp' : ''); if (a._h !== h) { a._h = h; a.h.style.transform = `scaleX(${h})`; a.h.style.background = h > 0.6 ? '#ff5a2a' : h > 0.38 ? '#ffc21a' : '#4bc26a'; } if (a._w !== w) { a._w = w; a.w.style.transform = `scaleX(${w})`; } if (a._z !== z) { a._z = z; a.el.className = 'lk-anz ' + z; } });
    return alt();
  });
  if (L.sattelStart) L.sattelStart();
  L.anzeigeBauen = anzeigeBauen; L.hupTon = hupTon;
  L.test = { an, hupen };
})();
