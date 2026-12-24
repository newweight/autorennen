// ============================================================
// Wiederholung in Zeitlupe (alle vier Spiele): nimmt während des Rennens die Lage aller Fahrzeuge auf und zeigt nach dem Ziel die drei besten Momente
//   (große Sprünge, Tricks, Unfälle) – von selbst (abschaltbar im Fenster „Klang & Film“) oder mit dem Knopf „🎬 Zeitlupe“ (Taste V). Abbruch mit jeder Taste.
// 23.12.2026 neu gegen das Ruckeln: Aufnahme mit SPIELZEIT statt Wanduhr (jedes Bild, bis 60 je Sekunde), geschwungene statt eckige Bahn, weiche Tempowechsel,
//   Kamera als reine Funktion der Zeit, und das Spiel rechnet dahinter nicht mehr mit. Prüfung: tests/zeitlupe_glatt.py
//   Nur Anzeige: Physik und Ergebnis bleiben unberührt. Online wird nicht aufgenommen.
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R || !R.Spiel || typeof THREE === 'undefined' || typeof document === 'undefined') return;
  const Z = (R.Zeitlupe = {}), P = R.Spiel.prototype, MAXS = 300, GRUPPEN = ['kippe', 'lage', 'purzel', 'anhaenger', 'aufbau'], W = 12 + GRUPPEN.length * 4, KEY = 'spiel.wiederholung.v1';
  let A = null, V = null; const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _p2 = new THREE.Vector3(), _z = new THREE.Vector3();
  const huelle = (name, fn) => { const alt = P[name]; P[name] = function (...a) { return fn.call(this, () => alt.apply(this, a), ...a); }; }, glatt = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  Z.auto = true; try { Z.auto = localStorage.getItem(KEY) !== '0'; } catch (e) { /* egal */ }
  Z.autoSetzen = (an) => { Z.auto = !!an; try { localStorage.setItem(KEY, an ? '1' : '0'); } catch (e) { /* egal */ } };
  /** Die besten Momente auswählen: höchste Punkte, mindestens 5 s auseinander, dann nach Zeit sortiert. */
  Z.auswahl = (l, n) => { const r = []; l.slice().sort((a, b) => b.p - a.p).forEach((m) => { if (r.length < n && !r.some((q) => Math.abs(q.t - m.t) < 5)) r.push(m); }); return r.sort((a, b) => a.t - b.t); };

  // ---------- Aufnehmen ----------
  const neu = (sp) => { const n = sp.fahrzeuge.length, hz = n > 10 ? 40 : 62; A = { n, hz, max: MAXS * hz, d: null, zeit: null, b: 0, t: 0, schritte: 0, mom: [], hoch: new Float32Array(n), luft: new Float32Array(n) }; A.d = new Float32Array(A.max * n * W); A.zeit = new Float32Array(A.max); };
  huelle('rennenStarten', function (alt) { beenden(this); A = null; const r = alt(); if (this.zustand === 'rennen' && this.fahrzeuge.length) neu(this); return r; });
  huelle('szeneAbbauen', function (alt) { if (V) beenden(this); return alt(); });
  huelle('physikSchritt', function (alt) { if (A && !V) A.schritte++; return alt(); });
  const moment = (nr, p, text, art) => { const m = A.mom.find((q) => q.nr === nr && A.t - q.t < 2.5); if (m) { if (p > m.p) { m.p = p; m.text = text; m.art = art; } return; } A.mom.push({ t: A.t, nr, p, text, art }); if (A.mom.length > 200) A.mom.sort((a, b) => b.p - a.p).length = 100; };
  Z.moment = (nr, p, t, art) => { if (A && !V) moment(nr, p, t, art); };
  function aufnehmen(sp) {
    const s = R.config.physik.schritt, t = (A.schritte - 1 + Math.min(1, sp.uhr.rest / s)) * s, dt = t - A.t; if (dt < 0.92 / A.hz) return; A.t = t; const b = A.b % A.max, d = A.d; A.b++; A.zeit[b] = t;      // genau die Spielzeit, zu der das gezeigte Bild gehört
    for (let i = 0; i < A.n; i++) {
      const f = sp.fahrzeuge[i]; if (!f || !f.mesh) continue; const m = f.mesh, p = m.position, q = m.quaternion, U = m.userData; let o = (b * A.n + i) * W; d[o++] = p.x; d[o++] = p.y; d[o++] = p.z; d[o++] = q.x; d[o++] = q.y; d[o++] = q.z; d[o++] = q.w; d[o++] = f.radwinkel || 0; d[o++] = f.vehicle.lenkung || 0; d[o++] = m.visible ? 1 : 0;
      for (let g = 0; g < GRUPPEN.length; g++, o += 4) { const k = U[GRUPPEN[g]]; if (k && k.quaternion) { d[o] = k.quaternion.x; d[o + 1] = k.quaternion.y; d[o + 2] = k.quaternion.z; d[o + 3] = k.quaternion.w; } }
      const fr = f.vehicle.lkw && f.vehicle.lkw.fr; d[o++] = fr ? fr.n / 10 : -1; d[o++] = f.looping && f.looping.aktiv ? 1 : 0;      // Ladung (0..1) und „im Looping“
      const ich = i < sp.kameras.length, tn = sp.rennen && sp.rennen.teilnehmer && sp.rennen.teilnehmer[i]; if (tn && tn.imZiel && ich && !(A.ziel || (A.ziel = {}))[i]) { A.ziel[i] = 1; moment(i, 6, '🏁 Im Ziel!', 'ziel'); }
      if (f.ausgeschieden || !sp.strecke) continue; const bo = R.Monster && R.Monster.show ? R.Monster.hoeheHuegel(f.vehicle.x, f.vehicle.z) : sp.strecke.hoeheAn(f.vehicle.x, f.vehicle.z, f.index), h = p.y - bo;
      if (h > 1.1) { A.luft[i] += dt; A.hoch[i] = Math.max(A.hoch[i], h); } else { if (A.luft[i] > 0.45 && A.hoch[i] < 40) moment(i, (A.luft[i] * 5 + A.hoch[i] * 1.5) * (ich ? 1.6 : 1), '✈️ Super Sprung!', 'sprung'); A.luft[i] = A.hoch[i] = 0; }
    }
    const l = sp.stoesse || [], solo = sp.kameras.length === 1; for (let j = 0; j < l.length; j++) { const q = l[j]; if (q.staerke > 4 && q.a < A.n && q.b < A.n) { const i = q.a < sp.kameras.length ? q.a : q.b, ich = i < sp.kameras.length; moment(i, q.staerke * 1.1 * (ich ? 1.6 : 1), '💥 Rums!', 'krach'); if (solo && ich && q.staerke > 9 && sp.spassKrach) sp.spassKrach(i); } }
    [sp.hindernisStoesse, sp.pflanzenStoesse].forEach((h) => { if (h) h.forEach((q) => { if (q.staerke > 6 && q.nr < sp.kameras.length) { moment(q.nr, q.staerke * 1.3, '💥 Autsch!', 'krach'); if (solo && q.staerke > 10 && sp.spassKrach) sp.spassKrach(q.nr); } }); });
  }

  // ---------- Lage zu einer Zeit ----------
  const nach = { a: 0, b: 0, u: 0 };
  function suche(t) { const erst = Math.max(0, A.b - A.max); let lo = erst, hi = A.b - 1; while (lo < hi - 1) { const m = (lo + hi) >> 1; if (A.zeit[m % A.max] <= t) lo = m; else hi = m; } nach.a = lo; nach.b = hi; const ta = A.zeit[lo % A.max], tb = A.zeit[hi % A.max]; nach.u = tb > ta ? Math.max(0, Math.min(1, (t - ta) / (tb - ta))) : 0; return nach; }
  /** Ort des Fahrzeugs i auf einer geschwungenen Kurve durch die aufgenommenen Punkte (Hermite); Versetzen (Zurücksetzen) wird nicht durchgezogen. */
  function ort(i, t, ziel) {
    suche(t); const M = A.max, erst = Math.max(0, A.b - M), a = nach.a, b = nach.b, v = Math.max(erst, a - 1), n = Math.min(A.b - 1, b + 1), u = nach.u, d = A.d, k = (j) => ((j % M) * A.n + i) * W, T = (j) => A.zeit[j % M], ka = k(a), kb = k(b), kv = k(v), kn = k(n), h = T(b) - T(a);
    if (h <= 0 || Math.hypot(d[kb] - d[ka], d[kb + 1] - d[ka + 1], d[kb + 2] - d[ka + 2]) > 6 + h * 90) { const q = u < 0.5 ? ka : kb; return ziel.set(d[q], d[q + 1], d[q + 2]); }
    const u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = -2 * u3 + 3 * u2, h4 = u3 - u2, wv = T(b) - T(v), wn = T(n) - T(a), sprung = (p, q, w) => Math.hypot(d[q] - d[p], d[q + 1] - d[p + 1], d[q + 2] - d[p + 2]) > 6 + w * 90, sv = sprung(kv, kb, wv), sn = sprung(ka, kn, wn), c = (o) => { const s = (d[kb + o] - d[ka + o]) / h, m1 = sv ? s : (d[kb + o] - d[kv + o]) / wv, m2 = sn ? s : (d[kn + o] - d[ka + o]) / wn; return h1 * d[ka + o] + h2 * h * m1 + h3 * d[kb + o] + h4 * h * m2; };
    return ziel.set(c(0), c(1), c(2));
  }
  /** Leicht geglättet (±0,03 s) – kleine Stufen der Rechenschritte verschwinden. */
  function weich(i, t, ziel, w) { ort(i, t - w, ziel); const x = ziel.x, y = ziel.y, z = ziel.z; ort(i, t + w, _p2); ort(i, t, ziel); if (Math.hypot(_p2.x - x, _p2.z - z) > 4 + w * 180) return ziel; ziel.set(ziel.x * 0.5 + (x + _p2.x) * 0.25, ziel.y * 0.5 + (y + _p2.y) * 0.25, ziel.z * 0.5 + (z + _p2.z) * 0.25); return ziel; }
  function pose(sp, t) {
    const CB = R.carBuilder; for (let i = 0; i < A.n; i++) { const f = sp.fahrzeuge[i]; if (!f || !f.mesh) continue; const m = f.mesh, d = A.d; weich(i, t, m.position, 0.018); suche(t); const o = ((nach.a % A.max) * A.n + i) * W, q = ((nach.b % A.max) * A.n + i) * W, u = nach.u; m.quaternion.set(d[o + 3], d[o + 4], d[o + 5], d[o + 6]).slerp(_q2.set(d[q + 3], d[q + 4], d[q + 5], d[q + 6]), u); m.visible = d[o + 9] > 0.5;
      GRUPPEN.forEach((g, j) => { const k = m.userData[g], a = o + 10 + j * 4, b = q + 10 + j * 4; if (k && k.quaternion && (d[a] || d[a + 1] || d[a + 2] || d[a + 3])) k.quaternion.copy(_q.set(d[a], d[a + 1], d[a + 2], d[a + 3])).slerp(_q2.set(d[b], d[b + 1], d[b + 2], d[b + 3]), u); });
      const fr = d[q + W - 2]; if (fr >= 0 && m.userData.frachtZeigen) m.userData.frachtZeigen(fr);
      try { CB.dreheRaeder(m, d[o + 7] + (d[q + 7] - d[o + 7]) * u); CB.lenkeRaeder(m, -(d[o + 8] + (d[q + 8] - d[o + 8]) * u) * 0.5); } catch (e) { /* Sonderbau ohne Räder */ } }
  }

  // ---------- Abspielen ----------
  const VORLAUF = 1.9, NACH = 1.75;
  /** Abspieltempo: zügig heran, weich hinab auf ein Viertel, weich wieder hinaus. */
  Z.tempo = (ab) => 0.85 - 0.6 * glatt((ab + 1.15) / 0.55) + 0.55 * glatt((ab - 0.75) / 0.6);
  Z.moeglich = () => !!(A && A.b > A.hz * 4 && Z.auswahl(A.mom, 3).length);
  Z.starten = function (sp) {
    if (V || !Z.moeglich()) return false; const l = Z.auswahl(A.mom, 3), far = sp.kameras[0] ? sp.kameras[0].kamera.far : 1200, k = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.3, far); k.layers.enable(10); k.layers.enable(11); V = { l, i: 0, t: l[0].t - VORLAUF, k, uhr: performance.now(), war: [], klang: false }; A.gezeigt = true;
    sp.fahrzeuge.forEach((f) => { const m = f.mesh; if (m) V.war.push([m, m.visible, m.position.clone(), m.quaternion.clone(), GRUPPEN.map((g) => (m.userData[g] && m.userData[g].quaternion ? m.userData[g].quaternion.clone() : null))]); }); const d = document.createElement('div'); d.id = 'zl'; document.body.classList.add('zl-an'); d.innerHTML = '<style>.zl-an .hud,.zl-an .mo-feld,.zl-an #mo-uhr,.zl-an #mo-karte,.zl-an #mo-karte2,.zl-an #ergebnis,.zl-an .jd-oben,.zl-an .jd-karte,.zl-an .lk-anz,.zl-an .lf-auf,.zl-an .gs-anz,.zl-an #trenner,.zl-an .cp-moto-spiegel,.zl-an .lk-knopf,.zl-an .lw-knopf,.zl-an #touch,.zl-an .kr-leiste,.zl-an #s4-foto-knopf,.zl-an .spass-toast,.zl-an #hinweis{visibility:hidden!important;transition:none!important}.zl-an .hud .hud-minimap,.zl-an .hud .hud-spiegel{display:none!important}.zl-an .hud *,.zl-an #ergebnis *{visibility:hidden!important}#zl{position:fixed;inset:0;z-index:400;color:#fff;font:900 clamp(16px,3vh,32px) Arial,sans-serif;cursor:pointer}#zl:before,#zl:after{content:"";position:absolute;left:0;right:0;height:9vh;background:#000}#zl:before{top:0}#zl:after{bottom:0}#zl b{position:absolute;left:3vw;top:2.3vh;z-index:1}#zl span{position:absolute;left:50%;bottom:12vh;transform:translateX(-50%);font-size:1.7em;text-shadow:0 .08em .3em #000;white-space:nowrap}#zl small{position:absolute;right:3vw;bottom:2.8vh;z-index:1;font-size:.7em}</style><b></b><span></span><small>Weiter mit einer Taste</small>'; d.addEventListener('click', () => beenden(sp)); document.body.appendChild(d); V.el = d; text(sp);
    try { if (R.Audio) R.Audio.motorStumm(true); if (R.Klang) R.Klang.schweigen(); } catch (e) { /* nur Ton */ } return true;
  };
  const text = (sp) => { const m = V.l[V.i], t = sp.rennen && sp.rennen.teilnehmer && sp.rennen.teilnehmer[m.nr]; V.el.querySelector('b').textContent = '🎬 Zeitlupe ' + (V.i + 1) + ' von ' + V.l.length; V.el.querySelector('span').textContent = (R.Monster && R.Monster.show && R.Monster.fahrerName ? R.Monster.fahrerName(sp, m.nr) + ': ' : t ? t.name + ': ' : '') + m.text; };
  function beenden(sp) { if (!V) return; if (sp) sp.fahrzeuge.forEach((f) => { const r = f.vehicle.lkw && f.vehicle.lkw.fr, U = f.mesh && f.mesh.userData; if (r && U && U.frachtZeigen) U.frachtZeigen(r.n / 10); }); V.war.forEach(([m, s, p, q, g]) => { m.visible = s; m.position.copy(p); m.quaternion.copy(q); g.forEach((k, j) => { if (k) m.userData[GRUPPEN[j]].quaternion.copy(k); }); }); V.el.remove(); document.body.classList.remove('zl-an'); V = null; if (sp) { sp._zlZiel = null; sp._tonStumm = undefined; if (sp.uhr) { sp.uhr.letzte = performance.now(); sp.uhr.rest = 0; } } }
  Z.beenden = beenden; Z.stand = () => ({ A, V });
  /** Kamera nur aus der Zeit berechnet (kein Nachziehen): kreist langsam um die geglättete Bahn des Fahrzeugs. */
  function kamera(sp, m) {
    weich(m.nr, V.t, _z, 0.12); if (m.rohr === undefined) { m.rohr = false; const S = sp.strecke, za = S && S.spass && S.spass.zauber; if (za && za.magnet.length) { const s = S.spline.naechster(_z.x, _z.z).s; m.rohr = za.magnet.some((q) => { const d = S.spline.differenzS(s, q.s0); return d > -14 && d < q.laenge + 14; }); } }      // 24.12.: in der Magnet-Röhre in der Röhre mitfahren (hinter dem Auto in der Mitte), sonst stehen die Ringe im Bild
    // Im Looping fährt die Kamera hinter dem Auto auf dem Band mit (vorher stand sie außen und man sah nur das Gerüst)
    suche(V.t); const io = ((nach.b % A.max) * A.n + m.nr) * W + W - 1, im = A.d[io] > 0.5 || A.d[((nach.a % A.max) * A.n + m.nr) * W + W - 1] > 0.5; m.lp = im ? 1 : Math.max(0, (m.lp || 0) - 0.05);
    if (im) { const f = sp.fahrzeuge[m.nr].mesh, qv = f.quaternion; _p.set(0, 2.3, 7.2).applyQuaternion(qv).add(_z); V.k.position.copy(_p); V.k.up.set(0, 1, 0).applyQuaternion(qv); _p2.set(0, 0.9, -4).applyQuaternion(qv).add(_z); V.k.lookAt(_p2); V.k.updateMatrixWorld(true); return; } V.k.up.set(0, 1, 0);
    if (m.rohr) {
      const st = sp.strecke, S = st.spline, s = S.naechster(_z.x, _z.z).s, a = S.punktBei(S.wrapS(s - 14)), y = st.hoeheAn(a.x, a.z) + st.breite * 0.45, c = S.punktBei(s), cy = st.hoeheAn(c.x, c.z) + st.breite * 0.45;
      V.k.position.set(a.x, y, a.z); V.k.lookAt(_z.x + (c.x - _z.x) * 0.25, _z.y + (cy - _z.y) * 0.25, _z.z + (c.z - _z.z) * 0.25); V.k.updateMatrixWorld(true); return;
    }
    const LK = window.LKW === true, gr = LK ? 2.7 : sp.fahrzeuge[m.nr].mesh.userData.monster || window.MONSTER === true ? 1.9 : 1, ab = V.t - m.t, w = V.i * 2.1 + 0.8 + ab * 0.3, ra = (9.5 - 2.2 * glatt((ab + 1.2) / 1.2)) * gr; if (m.seite === undefined) { m.seite = 0; if (sp.strecke && sp.strecke.spline) { let best = 1e9; for (let j = 0; j < 8; j++) { const q = w + j * Math.PI / 4, n = sp.strecke.spline.naechster(_z.x + Math.sin(q) * ra, _z.z + Math.cos(q) * ra), s = Math.abs(n.seitenabstand); if (s < best - 0.5) { best = s; m.seite = j * Math.PI / 4; } } } }      // freie Seite: möglichst über der Straße, nicht im Baum
    const x = _z.x + Math.sin(w + m.seite) * ra, z = _z.z + Math.cos(w + m.seite) * ra; let y = _z.y + 2.1 * gr; const bo = sp.strecke ? sp.strecke.hoeheAn(x, z) || 0 : 0, u = bo + 1.3 - y; y += u > -1 ? (u + 1) * (u + 1) / 4 * (u < 1 ? 1 : 0) + (u >= 1 ? u : 0) : 0; V.k.position.set(x, y, z); V.k.lookAt(_z.x, _z.y + 0.9 * gr, _z.z); V.k.updateMatrixWorld(true);
  }
  function film(sp, jetzt) {
    const dt = Math.max(0, Math.min(0.05, (jetzt - V.uhr) / 1000)); V.uhr = jetzt; const m = V.l[V.i], ab = V.t - m.t; V.t += dt * Z.tempo(ab);
    if (!V.klang && ab > -0.05) { V.klang = true; const K = R.Klang; if (K && K.spiel) { if (m.art === 'krach') { K.spiel('crashGross0', { laut: 0.6, rate: 0.55, hall: 0.4 }); } else if (m.art === 'sprung') K.spiel('fahrtwind', { laut: 0.3, rate: 0.6 }); else K.spiel('jubelstoss', { laut: 0.35, rate: 0.8 }); if (m.art !== 'ziel') K.spiel(m.art === 'krach' ? 'ohh' : 'jubelstoss', { laut: 0.28, ab: 0.5, rate: 0.85, hall: 0.3 }); } }
    if (ab > NACH) { V.i++; if (V.i >= V.l.length) { beenden(sp); return false; } V.t = V.l[V.i].t - VORLAUF; V.klang = false; text(sp); }
    const n = V.l[V.i]; pose(sp, V.t); kamera(sp, n); sp._zlZiel = sp.fahrzeuge[n.nr].mesh; const b = window.innerWidth, h = window.innerHeight; if (Math.abs(V.k.aspect - b / h) > 1e-4) { V.k.aspect = b / h; V.k.updateProjectionMatrix(); } return true;
  }
  /** Zeichnen über den normalen Bildweg (Himmel, Schatten, Natur in der Nähe der Film-Kamera), aber ohne Anzeigen der einzelnen Spiele. */
  function malen(sp) { const war = sp.kameras, f = sp.fahrzeuge[V.l[V.i].nr], G = R.Grafik; sp.kameras = [{ kamera: V.k, ziel: f.vehicle, quelle: f.anzeige, modus: 'verfolger', wackeln() {}, update() {} }]; try { if (G && G.bildRoh) G.bildRoh.call(sp); else { const r = sp.renderer; r.setScissorTest(false); r.setViewport(0, 0, window.innerWidth, window.innerHeight); sp.szene.updateMatrixWorld(); r.render(sp.szene, V.k); } } finally { sp.kameras = war; } }
  // Während des Films ruht das Spiel: keine Physik, keine Anzeigen – alle Kraft für ein glattes Bild
  huelle('_frameRumpf', function (alt, jetzt) { if (!V) return alt(); this.uhr.letzte = jetzt; this.uhr.rest = 0; if (this.input && this.input.frameEnde) this.input.frameEnde(); if (!film(this, jetzt)) return undefined; malen(this); return undefined; });
  huelle('zeichnen', function (alt) { if (!V && A && this.zustand === 'rennen' && !this.pausiert && this.rennen && this.rennen.gasErlaubt) aufnehmen(this); return alt(); });
  window.addEventListener('keydown', (e) => { if (V) { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) beenden(R.spiel); return; } if (e.code === 'KeyV' && !e.repeat && document.querySelector('[data-zl]')) { e.stopImmediatePropagation(); Z.starten(R.spiel); } }, true);

  // ---------- Knopf auf jeder Ergebnistafel; beim ersten Mal läuft der Film nach 2,5 s von selbst ----------
  setInterval(() => {
    if (V || !A) return; let kn = document.querySelector('[data-zl]');
    if (!kn) { const k = document.querySelector('#mo-karte .mo-knoepfe, .jd-karte > div') || (R.spiel && R.spiel.zustand === 'ergebnis' && document.querySelector('#ergebnis .knoepfe')); if (!k || !Z.moeglich()) return; const div = k.className === 'knoepfe'; kn = document.createElement(div ? 'div' : 'button'); if (div) kn.className = 'knopf klein'; kn.dataset.zl = '1'; kn.innerHTML = '🎬 Zeitlupe <kbd>V</kbd>'; kn.addEventListener('click', (e) => { e.stopPropagation(); Z.starten(R.spiel); }); k.appendChild(kn); }
    if (Z.auto && !A.gezeigt && kn.offsetParent !== null) { A.gezeigt = true; const mein = A; setTimeout(() => { const o = document.querySelector('[data-zl]'); if (A === mein && !V && o && o.offsetParent !== null && !document.querySelector('#kl-fenster')) Z.starten(R.spiel); }, 2500); }
  }, 400);
})();
