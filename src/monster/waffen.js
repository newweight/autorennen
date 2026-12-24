// ============================================================
// Monster Show – Waffen und Schaden (24.12.2026). Zusatz-Baustein nach krassMonster.js; nur offline (wie die krassen Tasten).
//   🔥 Feuer  1,5 s Flammenstrahl nach vorn: wer drin ist, verliert Kraft und brennt nach; Kisten und Heuballen zerspringen
//   🕸️ Netz   fliegt nach vorn, zielt leicht auf den nächsten Truck: gefangen = 2,4 s fast stehen
//   🛢️ Öl     drei Pfützen hinter dem Truck, 22 s lang: wer darüberfährt, dreht sich einmal um sich selbst (man selbst nach 2 s auch)
//   Schaden   Im Stadion gilt der Kraftbalken mit Leben (gefahr.js). Auf den Rennstrecken hat jeder Truck k.heil 0–100: Rempler, Leitplanken und Waffen kosten;
//             unter 50 langsamer und Rauch, bei 0 Blitz-Reparatur (2,8 s, danach 70 % und kurz geschützt) – niemand bleibt liegen. 🧰 Werkzeugkisten auf der Strecke heilen 45.
//   Computer  benutzen die Waffen auch, wenn jemand passend vor oder hinter ihnen fährt.
//   R.Monster.waffen = { W, stand(sp), schaden(sp, i, n, art, von), treffer … } (Tests: tests/monster_waffen_test.py)
// ============================================================
(function () {
  const R = window.Rennspiel, X = R && R.Krass, M = R && R.Monster;
  if (!X || !X.MONSTER || !X.spiel || !M || !M.gefahrSchritt || typeof THREE === 'undefined') return;
  const P = R.Spiel.prototype, GS = M.gefahrSchritt, A = M.arena, kl = (x, a, b) => Math.max(a, Math.min(b, x)), z = Math.random, zw = (a, b) => a + (b - a) * z();
  const W = { feuer: { dauer: 1.5, weit: 18, winkel: 0.34, schaden: 6, takt: 0.25, brennt: 1.8 }, netz: { tempo: 48, weit: 70, dauer: 2.4, r: 3.8, schaden: 8 }, oel: { dauer: 22, r: 2.6, rutsch: 1.15, eigen: 2, schaden: 5, max: 36 },
    stossAb: 4, stoss: 1.5, stossMax: 14, bandeAb: 9, bande: 0.8, bandeMax: 9, pause: 0.7, langsamAb: 50, langsam: 0.72, rep: 2.8, nachRep: 70, schutz: 3, kiste: 45, kisteWieder: 14, kisten: 7, ki: [9, 20] };
  const welt = () => M.show || M.bahn, bahn = () => !M.show && !!M.bahn, melden = (sp, i, t) => { if (i < sp.kameras.length) M.ui.blase(i, t, 1); };
  const fest = (f) => !!(f.vehicle.imLooping || (f.looping && (f.looping.aktiv || f.looping.fallen)));
  const boden = (sp, x, zz, idx) => (M.show ? M.hoeheHuegel(x, zz) : sp.strecke.hoeheAn(x, zz, idx));
  const imZiel = (sp, i) => { const t = bahn() && sp.rennen && sp.rennen.teilnehmer && sp.rennen.teilnehmer[i]; return !!(t && t.imZiel); };
  const weg = (sp, i) => { const w = welt(), k = w.trucks[i], f = sp.fahrzeuge[i]; return !k || !f || f.ausgeschieden || k.ko || k.raus || k.sturz || imZiel(sp, i); };
  /** Darf hier etwas auf der Straße liegen / jemand rutschen? Nicht vor Looping, Röhre, Schlucht. */
  const platz = (sp, i) => !bahn() || !!(sp.fahrzeuge[i].nah && X.raum(sp.strecke, sp.fahrzeuge[i].nah.s, 25, 0));

  // ---------- Schaden ----------
  function schaden(sp, i, n, art, von) {
    const w = welt(), k = w && w.trucks[i]; if (!k || weg(sp, i)) return false;
    if (M.show) return GS.schaden(w, k, n, art === 'feuer' || art === 'brand' ? art : 'rammen', von);
    if (k.rep > 0 || k.schutzT > 0) return false; const vor = k.heil; k.heil = Math.max(0, k.heil - n);
    if (vor > 30 && k.heil <= 30 && k.heil > 0) melden(sp, i, '🔧 Fast kaputt! Hol dir eine 🧰');
    if (k.heil <= 0) { k.rep = W.rep; k.brand = 0; k.netz = 0; k.rutsch = null; melden(sp, i, '🔧 Kaputt! Blitz-Reparatur …'); if (von !== undefined && von !== i) { w.trucks[von].punkte += 500; melden(sp, von, '💪 Lahmgelegt! +500'); } }
    return true;
  }

  // ---------- Auslösen ----------
  Object.assign(X.spiel.tun, {
    feuer(sp, i) { const k = welt().trucks[i]; if (k.feuerT > 0 || fest(sp.fahrzeuge[i])) return false; k.feuerT = W.feuer.dauer; melden(sp, i, '🔥 FEUER!'); return true; },
    netz(sp, i) {
      const S = sp._waff, v = sp.fahrzeuge[i].vehicle, k = welt().trucks[i]; if (!S || fest(sp.fahrzeuge[i])) return false; let h = v.heading, best = W.netz.weit;
      sp.fahrzeuge.forEach((f, j) => { if (j === i || weg(sp, j)) return; const dx = f.vehicle.x - v.x, dz = f.vehicle.z - v.z, d = Math.hypot(dx, dz), a = Math.atan2(-dx, -dz), ab = Math.atan2(Math.sin(a - v.heading), Math.cos(a - v.heading)); if (d < best && Math.abs(ab) < 0.42) { best = d; h = v.heading + ab; } });
      const q = Math.max(0, v.vLaengs) + W.netz.tempo; S.netze.push({ x: v.x - Math.sin(v.heading) * 4, z: v.z - Math.cos(v.heading) * 4, y: v.y + 2.4, vx: -Math.sin(h) * q, vz: -Math.cos(h) * q, h, t: 0, max: W.netz.weit / W.netz.tempo, von: i }); void k; melden(sp, i, '🕸️ Netz raus!'); return true;
    },
    oel(sp, i) { const k = welt().trucks[i]; if (k.oelN > 0 || k.luft || fest(sp.fahrzeuge[i]) || !platz(sp, i)) return false; k.oelN = 3; k.oelT = 0; melden(sp, i, '🛢️ Öl auf der Straße!'); return true; },
  });

  // ---------- Rennen ----------
  function kistenLegen(sp) {
    const st = sp.strecke, L = st.spline.laenge, w = M.bahn, l = []; for (let n = 0; n < W.kisten; n++) for (let d = 0; d < 120; d += 8) {
      const s = st.spline.wrapS(70 + (n + 0.5) * (L - 90) / W.kisten + d); if (!X.raum(st, s, 12, 2)) continue; const b = (st.breiteBei ? st.breiteBei(s) : st.breite) * 0.27 * (n % 2 ? 1 : -1), p = st.spline.punktBei(s), x = p.x + p.nx * b, zz = p.z + p.nz * b;
      if (w.autos.some((a) => Math.hypot(a.x - x, a.z - zz) < 9) || w.huegel.some((h) => Math.hypot(h.x - x, h.z - zz) < 14)) continue; l.push({ x, z: zz, y: st.hoeheBeiS(s, b), t: 0, s }); break; } return l;
  }
  const starten = P.rennenStarten; P.rennenStarten = function () {
    this._waff = null; const r = starten.apply(this, arguments), w = welt();
    if (w && w.trucks.length && this.zustand === 'rennen') { this._waff = { netze: [], oel: [], kisten: bahn() ? kistenLegen(this) : [], uhr: 0, bild: null };
      w.trucks.forEach((k) => Object.assign(k, { feuerT: 0, feuerTakt: {}, oelN: 0, oelT: 0, netz: 0, rutsch: null, brand: 0, brandT: 0, rep: 0, schutzT: 2, stossP: 0, waffeT: zw(W.ki[0], W.ki[1]) })); if (bahn()) w.trucks.forEach((k) => { k.heil = 100; }); }
    return r;
  };
  const physik = P.physikSchritt; P.physikSchritt = function (dt) {
    const r = physik.apply(this, arguments); const S = this._waff, w = welt(); if (!S || !w || this.zustand !== 'rennen' || this.pausiert || !(this.rennen && this.rennen.gasErlaubt) || w.vorbei) return r;
    try { schritt(this, S, w, dt); } catch (e) { if (!S.fehler) { S.fehler = String(e && e.stack || e); console.error('Monster-Waffen:', e); } } return r;
  };
  function schritt(sp, S, w, dt) {
    S.uhr += dt; const T = w.trucks, F = sp.fahrzeuge, B = bahn();
    // Rempler und Leitplanken (nur Strecke; im Stadion zählt gefahr.js)
    if (B) { (sp.stoesse || []).forEach((q) => [q.a, q.b].forEach((i, n) => { const k = T[i]; if (k && !(k.stossP > 0) && q.staerke > W.stossAb && schaden(sp, i, Math.min(W.stossMax, (q.staerke - W.stossAb) * W.stoss), 'rammen', n ? q.a : q.b)) k.stossP = W.pause; }));
      T.forEach((k, i) => { const b = (sp._bandeSt && sp._bandeSt[i]) || 0; if (b > W.bandeAb && !(k.stossP > 0) && schaden(sp, i, Math.min(W.bandeMax, (b - W.bandeAb + 1) * W.bande), 'bande')) k.stossP = W.pause; }); }
    F.forEach((f, i) => {
      const k = T[i], v = f.vehicle; if (!k) return; k.stossP = Math.max(0, k.stossP - dt); k.schutzT = Math.max(0, k.schutzT - dt); if (weg(sp, i)) { k.feuerT = k.netz = k.oelN = k.brand = 0; k.rutsch = null; return; }
      const sn = Math.sin(v.heading), cs = Math.cos(v.heading);
      // Feuer
      if (k.feuerT > 0) { k.feuerT = Math.max(0, k.feuerT - dt); F.forEach((g, j) => { if (j === i || weg(sp, j)) return; const o = g.vehicle, dx = o.x - v.x, dz = o.z - v.z, d = Math.hypot(dx, dz), vor = -dx * sn - dz * cs, quer = Math.abs(dx * cs - dz * sn); k.feuerTakt[j] = Math.max(0, (k.feuerTakt[j] || 0) - dt);
          if (vor < 1.5 || d > W.feuer.weit || quer > 2 + vor * W.feuer.winkel || Math.abs(o.y - v.y) > 4.5 || k.feuerTakt[j] > 0) return; k.feuerTakt[j] = W.feuer.takt; if (schaden(sp, j, W.feuer.schaden, 'feuer', i)) { if (B) T[j].brand = Math.max(T[j].brand, W.feuer.brennt); else T[j].brennt = Math.max(T[j].brennt || 0, W.feuer.brennt); if (!(T[j].rufT > S.uhr)) { T[j].rufT = S.uhr + 3; melden(sp, j, '🔥 Du brennst!'); } } });
        w.autos.forEach((a) => { if (!a.bricht || a.platt || a.weg || a.fall > 0) return; const dx = a.x - v.x, dz = a.z - v.z, vor = -dx * sn - dz * cs; if (vor > 2 && vor < W.feuer.weit - 3 && Math.abs(dx * cs - dz * sn) < 1.5 + vor * W.feuer.winkel * 0.7) { M.plattfahren(w, k, a, false); a._st = undefined; } }); }
      if (k.brand > 0) { k.brand = Math.max(0, k.brand - dt); if ((k.brandT += dt) > 0.5) { k.brandT = 0; schaden(sp, i, 2, 'brand'); } }
      // Öl legen
      if (k.oelN > 0 && (k.oelT -= dt) <= 0) { k.oelT = 0.17; k.oelN--; const x = v.x + sn * 5.2 + cs * zw(-1, 1), zz = v.z + cs * 5.2 - sn * zw(-1, 1); if (!(M.show && GS.grubeBei(x - A.mx, zz - A.mz, 1))) { S.oel.push({ x, z: zz, y: boden(sp, x, zz, f.index), t: W.oel.dauer, von: i, d: z() * 6, g: zw(0.85, 1.15) }); if (S.oel.length > W.oel.max) S.oel.shift(); S.oelNeu = true; } }
      // Ausrutschen
      if (k.rutsch) { const q = k.rutsch; q.t += dt; if (q.t >= W.oel.rutsch || fest(f) || k.luft) { k.rutsch = null; k.oelSchutz = 1.2; } else { const g = q.g, x = v.weltGeschwindigkeit(); g.x = x.x * 0.35 + g.x * 0.65; g.z = x.z * 0.35 + g.z * 0.65; { const u = q.t / W.oel.rutsch; v.heading = q.h + q.r * Math.PI * 2 * (0.4 * u + 1.2 / Math.PI * (1 - Math.cos(Math.PI * u))) / 1.1639; } const b = Math.exp(-0.45 * dt); g.x *= b; g.z *= b; v.weltGeschwindigkeitSetzen(g.x, g.z); } }
      else { k.oelSchutz = Math.max(0, (k.oelSchutz || 0) - dt); if (!k.luft && !k.oelSchutz && !(k.schutzT > 0) && !v._kRiese && Math.hypot(v.vLaengs, v.vQuer) > 5 && !fest(f)) for (const o of S.oel) if (Math.hypot(o.x - v.x, o.z - v.z) < W.oel.r * o.g + 0.6 && Math.abs(o.y - v.y) < 2.5 && !(o.von === i && W.oel.dauer - o.t < W.oel.eigen) && platz(sp, i)) { const g = v.weltGeschwindigkeit(); k.rutsch = { t: 0, h: v.heading, r: z() < 0.5 ? -1 : 1, g: { x: g.x, z: g.z } }; o.t = Math.min(o.t, 1.2); melden(sp, i, '🛢️ Huiii, ausgerutscht!'); if (o.von !== i) { T[o.von].punkte += 200; melden(sp, o.von, '🛢️ Reingefallen! +200'); } schaden(sp, i, W.oel.schaden, 'rammen', o.von === i ? undefined : o.von); break; } }
      // im Netz, kaputt, angeschlagen: bremsen
      if (k.netz > 0) { k.netz = Math.max(0, k.netz - dt); if (!k.luft && Math.abs(v.vLaengs) > 4) v.vLaengs *= Math.exp(-2.6 * dt); if (k.netz === 0) melden(sp, i, '✂️ Netz ist ab!'); }
      if (B && k.rep > 0) { k.rep = Math.max(0, k.rep - dt); if (!k.luft && !fest(f)) { v.vLaengs *= Math.exp(-4 * dt); if (Math.abs(v.vLaengs) < 0.8) v.vLaengs = 0; } if (k.rep === 0) { k.heil = W.nachRep; k.schutzT = W.schutz; melden(sp, i, '✅ Repariert! Weiter geht’s!'); } }
      else if (B && k.heil < W.langsamAb) { const m = v.daten.vMax * (W.langsam + (1 - W.langsam) * k.heil / W.langsamAb); if (v.vLaengs > m) v.vLaengs = Math.max(m, v.vLaengs - 14 * dt); }
      // Werkzeugkisten
      for (const q of S.kisten) if (q.t <= 0 && Math.hypot(q.x - v.x, q.z - v.z) < 4.2 && Math.abs(q.y - v.y) < 5) { q.t = W.kisteWieder; const voll = k.heil >= 99.5; k.heil = Math.min(100, k.heil + W.kiste); k.brand = 0; k.netz = 0; if (voll) k.punkte += 200; melden(sp, i, voll ? '🧰 Schon heil! +200' : '🧰 Repariert! ' + Math.round(k.heil) + ' %'); }
      if ((!f.istSpieler || f.autopilot) && sp._krass && (k.waffeT -= dt) <= 0) { k.waffeT = zw(W.ki[0], W.ki[1]) * ({ leicht: 1.8, mittel: 1.25 }[sp.einstellungen.schwierigkeit] || 1); computer(sp, i, v); }
    });
    // Netze fliegen
    S.netze = S.netze.filter((n) => { n.t += dt; n.x += n.vx * dt; n.z += n.vz * dt; const b = boden(sp, n.x, n.z); n.y += (b + 2.4 - n.y) * Math.min(1, dt * 8); if (n.t > n.max) return false;
      for (let j = 0; j < F.length; j++) { if (j === n.von || weg(sp, j) || T[j].netz > 0) continue; const o = F[j].vehicle; if (Math.hypot(o.x - n.x, o.z - n.z) > W.netz.r || Math.abs(o.y - n.y + 2.4) > 4.5) continue; if (T[j].schutzT > 0 || (T[j].schild || 0) > 0 || fest(F[j])) { melden(sp, n.von, '🛡️ Abgeprallt!'); return false; } T[j].netz = W.netz.dauer; melden(sp, j, '🕸️ Gefangen!'); T[n.von].punkte += 200; melden(sp, n.von, '🕸️ Volltreffer! +200'); schaden(sp, j, W.netz.schaden, 'rammen', n.von); return false; } return true; });
    const vor = S.oel.length; S.oel = S.oel.filter((o) => (o.t -= dt) > 0); if (S.oel.length !== vor) S.oelNeu = true; S.kisten.forEach((q) => { q.t = Math.max(0, q.t - dt); });
  }
  /** Computer: passt gerade einer vor die Haube (Feuer, Netz) oder hängt einer hinten dran (Öl)? */
  function computer(sp, i, v) {
    if (!X.spiel.darf(sp, i)) return; const s = Math.sin(v.heading), c = Math.cos(v.heading); let was = null;
    sp.fahrzeuge.forEach((f, j) => { if (j === i || was || weg(sp, j)) return; const dx = f.vehicle.x - v.x, dz = f.vehicle.z - v.z, vor = -dx * s - dz * c, q = Math.abs(dx * c - dz * s); if (vor > 3 && vor < 15 && q < 2 + vor * 0.25) was = 'feuer'; else if (vor >= 15 && vor < 50 && q < vor * 0.3) was = 'netz'; else if (vor < -6 && vor > -32 && q < 5) was = 'oel'; });
    if (was) X.spiel.tun[was](sp, i); else welt().trucks[i].waffeT = 0.8;
  }

  // ---------- Bild ----------
  const N = 420, VS = 'attribute float g; attribute vec4 f; varying vec4 vF; uniform float uS; void main(){ vF=f; vec4 p=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*p; gl_PointSize=min(uS*g/max(0.1,-p.z),uS*0.3); }', FS = 'varying vec4 vF; void main(){ vec2 q=gl_PointCoord-0.5; float a=smoothstep(0.5,0.08,length(q)); if(a*vF.a<0.004) discard; gl_FragColor=vec4(vF.rgb,a*vF.a); }';
  function wolke(szene, add) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), gr = new Float32Array(N), f = new Float32Array(N * 4); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('g', new THREE.BufferAttribute(gr, 1)); g.setAttribute('f', new THREE.BufferAttribute(f, 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uS: { value: 600 } }, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.frustumCulled = false; m.name = add ? 'WaffenFeuer' : 'WaffenRauch'; m.renderOrder = add ? 6 : 5; szene.add(m); return { m, g, p, gr, f, l: [], lebt: false };
  }
  const teil = (Q, x, y, zz, vx, vy, vz, leben, g0, g1, c0, c1, a, auf) => { if (Q.l.length >= N) Q.l.shift(); Q.l.push({ x, y, z: zz, vx, vy, vz, t: 0, leben, g0, g1, c0, c1, a, auf: auf || 0 }); };
  function wolkeBild(Q, dt, uS) {
    if (!Q.l.length && !Q.lebt) return; Q.m.material.uniforms.uS.value = uS; Q.l = Q.l.filter((t) => (t.t += dt) < t.leben); let i = 0; for (const t of Q.l) { const q = t.t / t.leben, b = Math.exp(-1.4 * dt); t.vx *= b; t.vz *= b; t.vy = t.vy * b + t.auf * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt; Q.p[i * 3] = t.x; Q.p[i * 3 + 1] = t.y; Q.p[i * 3 + 2] = t.z; Q.gr[i] = t.g0 + (t.g1 - t.g0) * q; for (let k = 0; k < 3; k++) Q.f[i * 4 + k] = t.c0[k] + (t.c1[k] - t.c0[k]) * q; Q.f[i * 4 + 3] = t.a * Math.min(1, q * 8) * (1 - q * q); i++; }
    Q.g.setDrawRange(0, i); Q.lebt = i > 0; ['position', 'g', 'f'].forEach((n) => { Q.g.attributes[n].needsUpdate = true; });
  }
  /** Öl schillert: auf dunklem Asphalt sähe man eine schwarze Pfütze sonst nicht. */
  let oelTex = null; function oelBild() {
    if (oelTex) return oelTex; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), v = g.createRadialGradient(128, 128, 8, 128, 128, 128);
    [[0, '#0b0a12'], [0.3, '#1a1230'], [0.45, '#4a2a8a'], [0.56, '#1f6fae'], [0.66, '#1fa07a'], [0.75, '#c9a52c'], [0.83, '#c4467e'], [0.91, '#3a2360'], [1, '#07060b']].forEach(([a, f]) => v.addColorStop(a, f)); g.fillStyle = v; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9; i++) { g.strokeStyle = ['rgba(255,255,255,.35)', 'rgba(20,14,40,.6)', 'rgba(120,220,255,.35)'][i % 3]; g.lineWidth = 3 + i % 4 * 2; g.beginPath(); g.ellipse(128 + Math.sin(i * 2.1) * 26, 128 + Math.cos(i * 1.7) * 26, 30 + i * 10, 20 + i * 8, i, i * 0.7, i * 0.7 + 1.9); g.stroke(); }
    oelTex = new THREE.CanvasTexture(c); oelTex.colorSpace = THREE.SRGBColorSpace; return oelTex;
  }
  let netzGeo = null, kisteGeo = null, oelGeo = null;
  function geos() {
    if (netzGeo) return; const teile = [], ring = (r, w, dreh, y) => { const g = new THREE.TorusGeometry(r, 0.055, 5, 26, w); if (dreh === null) { g.rotateX(Math.PI / 2); g.translate(0, y, 0); } else g.rotateY(dreh); teile.push(g); };
    for (let i = 0; i < 7; i++) ring(1, Math.PI, i * Math.PI / 7, 0); [[1, 0], [0.92, 0.39], [0.7, 0.71], [0.38, 0.92]].forEach(([r, y]) => ring(r, Math.PI * 2, null, y)); const p = [], idx = []; teile.forEach((g) => { const o = p.length / 3, a = g.attributes.position; for (let i = 0; i < a.count; i++) p.push(a.getX(i), a.getY(i), a.getZ(i)); for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + o); }); netzGeo = new THREE.BufferGeometry(); netzGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); netzGeo.setIndex(idx); netzGeo.computeVertexNormals();
    const b = new M.Bau(); b.box(0xd8261c, 2.2, 1.25, 1.3, 0, 0.62, 0); b.box(0x8f1510, 2.26, 0.2, 1.36, 0, 1.0, 0); b.box(0xf4f6f8, 0.9, 0.24, 1.38, 0, 0.5, 0); b.box(0xf4f6f8, 0.24, 0.8, 1.38, 0, 0.5, 0); b.rohr(0x2b2f36, 0.09, 1.0, 0, 1.62, 0, 0, 0, Math.PI / 2, 8); b.paar((s) => b.rohr(0x2b2f36, 0.09, 0.4, s * 0.5, 1.42, 0, 0, 0, 0, 8)); kisteGeo = b.geo();
    oelGeo = new THREE.CircleGeometry(1, 28); oelGeo.rotateX(-Math.PI / 2); const q = oelGeo.attributes.position; for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), f = 0.84 + 0.16 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7); q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f); }
  }
  function bildBauen(sp, S) {
    geos(); const g = new THREE.Group(), mk = new THREE.MeshLambertMaterial({ vertexColors: true }); g.name = 'MonsterWaffen'; sp.szene.add(g); const V = (S.bild = { g, feuer: wolke(g, true), rauch: wolke(g, false), netze: [], um: [], kisten: [] });
    V.oel = new THREE.InstancedMesh(oelGeo, new THREE.MeshBasicMaterial({ map: oelBild(), transparent: true, opacity: 0.96, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), W.oel.max); V.oel.count = 0; V.oel.frustumCulled = false; V.oel.name = 'WaffenOel'; g.add(V.oel); V.mNetz = new THREE.MeshLambertMaterial({ color: 0xf6f2e2, emissive: 0x55524a });
    S.kisten.forEach((q) => { const o = new THREE.Group(), m = new THREE.Mesh(kisteGeo, mk), r = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.8, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4dff7a, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide })); r.position.y = 0.16; m.castShadow = true; o.add(m, r); o.position.set(q.x, q.y, q.z); o.name = 'WaffenKiste'; g.add(o); V.kisten.push({ o, m, r }); });
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), GELB = [1, 0.85, 0.35], ROT = [0.95, 0.16, 0.02], GRAU = [0.2, 0.2, 0.22], GRAU2 = [0.45, 0.45, 0.48];
  let letzt = 0; const df = R.dach.frame;
  R.dach.frame = function (sp, dt0) {
    df.call(R.dach, sp, dt0); const S = sp._waff, w = welt(); if (!S || !w || !w.trucks.length || sp.zustand === 'menue') return; if (S.bild && S.bild.szene !== sp.szene) S.bild = null; if (!S.bild) { bildBauen(sp, S); S.bild.szene = sp.szene; S.oelNeu = true; }
    const V = S.bild, j = performance.now(), dt = sp.pausiert ? 0 : Math.min(0.05, Math.max(0, (j - letzt) / 1000)); letzt = j; const h = sp.renderer.domElement.height * 0.9;
    sp.fahrzeuge.forEach((f, i) => {
      const k = w.trucks[i], v = f.vehicle, m = f.mesh; if (!k || !m) return; const nah = sp.kameras.some((c) => Math.hypot(c.kamera.position.x - v.x, c.kamera.position.z - v.z) < 130), sn = Math.sin(v.heading), cs = Math.cos(v.heading), y = m.position.y;
      if (dt > 0 && nah && k.feuerT > 0) { for (let n = 0; n < 9; n++) { const q = zw(24, 42), a = v.heading + zw(-0.2, 0.2), l = zw(3.4, 4.6); teil(V.feuer, v.x - sn * l, y + 1.7 + zw(-0.2, 0.3), v.z - cs * l, -Math.sin(a) * q - sn * v.vLaengs * 0.9, zw(-1.2, 2.2), -Math.cos(a) * q - cs * v.vLaengs * 0.9, zw(0.35, 0.6), 0.9, 4.2, GELB, ROT, 0.26, 3); } if (z() < 0.5) teil(V.rauch, v.x - sn * 12, y + 2, v.z - cs * 12, -sn * 9, 2, -cs * 9, 1, 2, 5, GRAU, GRAU2, 0.3, 2); }
      const brennt = Math.max(k.brand || 0, k.brennt || 0); if (dt > 0 && nah && brennt > 0) for (let n = 0; n < 2; n++) teil(V.feuer, v.x + zw(-1, 1), y + zw(1, 2.6), v.z + zw(-1.4, 1.4), -sn * v.vLaengs * 0.8, zw(2, 4), -cs * v.vLaengs * 0.8, zw(0.3, 0.55), 1.2, 0.4, GELB, ROT, 0.32, 5);
      if (bahn() && dt > 0 && nah && k.heil < 45 && z() < dt * (50 - k.heil)) teil(V.rauch, v.x - sn * 1.4 + zw(-0.4, 0.4), y + 2.2, v.z - cs * 1.4 + zw(-0.4, 0.4), -sn * v.vLaengs * 0.4, zw(1.5, 3), -cs * v.vLaengs * 0.4, zw(0.8, 1.4), 0.9, 3.4, GRAU, GRAU2, 0.55, 1.5);
      if (k.rep > 0 && dt > 0 && nah && z() < 0.6) teil(V.feuer, v.x + zw(-1.3, 1.3), y + zw(0.6, 2.2), v.z + zw(-1.8, 1.8), zw(-5, 5), zw(2, 7), zw(-5, 5), 0.35, 0.35, 0.1, [1, 0.95, 0.7], [1, 0.6, 0.1], 0.95, -14);
      let n = V.um[i]; if (k.netz > 0) { if (!n) { n = V.um[i] = new THREE.Mesh(netzGeo, V.mNetz); n.name = 'WaffenNetz'; V.g.add(n); } n.visible = m.visible; n.position.copy(m.position); n.quaternion.copy(m.quaternion); const auf = kl((W.netz.dauer - k.netz) * 6, 0.3, 1), zu = 1 + Math.sin(j * 0.03) * 0.03, gr = m.scale.x || 1; n.scale.set(3.4 * gr * auf * zu, 4.6 * gr * auf, 4.2 * gr * auf * zu); } else if (n) n.visible = false;
    });
    S.netze.forEach((q, i) => { let n = V.netze[i]; if (!n) { n = V.netze[i] = new THREE.Mesh(netzGeo, V.mNetz); n.name = 'WaffenNetz'; V.g.add(n); } const g = 1 + Math.min(2.2, q.t * 9); n.visible = true; n.position.set(q.x, q.y, q.z); n.rotation.set(-Math.PI / 2, q.h, j * 0.006, 'YXZ'); n.scale.set(g, 0.6 + g * 0.25, g); }); for (let i = S.netze.length; i < V.netze.length; i++) V.netze[i].visible = false;
    if (S.oelNeu || S.oel.some((o) => o.t < 1.3 || o.t > W.oel.dauer - 0.6)) { S.oelNeu = false; S.oel.forEach((o, i) => { const g = W.oel.r * o.g * Math.min(1, (W.oel.dauer - o.t) * 3 + 0.2) * Math.min(1, o.t / 1.2); V.oel.setMatrixAt(i, _m.compose(_p.set(o.x, o.y + 0.13, o.z), _q.setFromEuler(_e.set(0, o.d, 0)), _s.set(g, 1, g))); }); V.oel.count = S.oel.length; V.oel.instanceMatrix.needsUpdate = true; }
    V.kisten.forEach((q, i) => { const da = S.kisten[i].t <= 0; q.o.visible = da; if (da) { q.m.rotation.y = j * 0.0016 + i; q.m.position.y = 0.9 + Math.sin(j * 0.0024 + i) * 0.25; const f = j * 0.0007 % 1; q.r.scale.setScalar(0.5 + f * 0.6); q.r.material.opacity = 0.8 * (1 - f); } });
    wolkeBild(V.rauch, dt, h); wolkeBild(V.feuer, dt, h);
  };
  M.waffen = { W, schaden, stand: (sp) => sp._waff, computer };
})();
