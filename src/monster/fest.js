// ============================================================
// Monster Show – Feststimmung: Stadion-Schilder „JONAS STADION“, Flugzeug mit Fahne „JONAS“, Feuerwerk. Reine Optik (rechnet nie in der Physik mit), in allen Grafikstufen.
//   Schilder  : vier große Tafeln über den Rängen, 1 Draw-Call.
//   Flugzeug  : kreist über der Arena, Fahne weht hinterher (Punkte laufen auf der Flugbahn nach), von beiden Seiten richtig herum lesbar. 3 Draw-Calls.
//   Feuerwerk : EIN Points-Objekt, Flugbahn rechnet der Shader; der Prozessor schreibt nur beim Zünden. Start, Tricks, Busse, alle ~14 s eine Rakete,
//               zum Schluss großes Finale mit „JONAS“ als Schrift aus Funken.
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (window.MONSTER !== true || !R || !R.Monster || !R.Monster.welt) return;
  const M = R.Monster, A = M.arena, Bau = M.Bau, NAME = 'JONAS';
  let saat = 99; const z = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, zw = (a, b) => a + (b - a) * z();

  // ---------- Tafel und Fahne ----------
  function leinwand(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  function schrift(g, text, x, y, px, breit, fuell, rand) {
    g.font = '900 ' + px + 'px "Arial Black",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = px * 0.17; g.strokeStyle = rand; g.strokeText(text, x, y, breit); g.fillStyle = fuell; g.fillText(text, x, y, breit);
  }
  const tafelTex = () => leinwand(1024, 224, (g, w, h) => {
    g.fillStyle = '#ffc21a'; g.fillRect(0, 0, w, h); const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#2b3f9e'); v.addColorStop(1, '#16205c'); g.fillStyle = v; g.fillRect(16, 16, w - 32, h - 32);
    for (let i = 0; i < 46; i++) { const o = i < 23, x = 30 + (i % 23) * (w - 60) / 22; g.fillStyle = i % 2 ? '#fff7c8' : '#ff7a2a'; g.beginPath(); g.arc(x, o ? 8 : h - 8, 5.5, 0, 7); g.fill(); }
    schrift(g, '★ ' + NAME + ' STADION ★', w / 2, h / 2 + 6, 112, w - 80, '#ffd23a', '#c1260f');
  });
  const fahneTex = () => leinwand(1024, 224, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e23b2e'; g.fillRect(0, 0, w, 24); g.fillRect(0, h - 24, w, 24);
    schrift(g, '★ ' + NAME + ' ★', w / 2, h / 2 + 6, 158, w - 60, '#1f57d6', '#ffd23a');
  });

  function tafeln(g) {
    const pos = [], uv = [], idx = [], B = 58, H = 12.6, Y = 53, b = new Bau(), ab = A.wand + 17;
    [[0, -(A.halb + ab), 0], [0, A.halb + ab, Math.PI], [ab, 0, -Math.PI / 2], [-ab, 0, Math.PI / 2]].forEach(([x, zz, k]) => {      // k = Drehung um y; Vorderseite (+z) zeigt zur Mitte
      const c = Math.cos(k), s = Math.sin(k), P = (u, y, v) => [x + u * c + v * s, y, zz - u * s + v * c], n = pos.length / 3;
      [[-B / 2, Y - H / 2, 0, 0], [B / 2, Y - H / 2, 1, 0], [B / 2, Y + H / 2, 1, 1], [-B / 2, Y + H / 2, 0, 1]].forEach((q) => { pos.push(...P(q[0], q[1], 0.5)); uv.push(q[2], q[3]); }); idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
      const m = P(0, Y, 0); b.box(0x39415a, B + 0.8, H + 0.8, 0.8, m[0], m[1], m[2], 0, k, 0);
      [-0.36, 0.36].forEach((u) => { const f = P(u * B, 0, -0.6); b.rohr(0x59637f, 0.6, 8, f[0], 44, f[2], 0, 0, 0, 8); });      // steht auf der Dachkante
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    const t = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tafelTex(), fog: false, toneMapped: false })), r = new THREE.Mesh(b.geo(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    t.name = 'JonasTafeln'; g.add(t, r); return t;
  }

  // ---------- Flugzeug (Nase zeigt nach -z) ----------
  const N = 26, LANG = 34, HOCH = 7.4, SEIL = 9, BAHN = { x: 80 * A.wand / 108, z: 128 * (A.wand + A.halb) / 168, y: 37, w: 0.25 };
  function flugzeug(g) {
    const b = new Bau(), rot = 0xe23b2e, gelb = 0xffc21a, weiss = 0xffffff, dunkel = 0x20242c;
    b.box(rot, 1.9, 1.9, 6.2, 0, 0, -0.2); b.box(gelb, 1.6, 1.6, 1.2, 0, 0, -3.8); b.box(rot, 1.2, 1.2, 3.6, 0, 0.2, 4.4);
    b.box(0x2c3c4c, 1.5, 0.9, 1.9, 0, 1.25, -0.6); b.box(weiss, 1.94, 0.35, 6.24, 0, -0.1, -0.2);
    b.box(gelb, 14, 0.24, 2.3, 0, -0.75, -1.1); b.box(gelb, 14, 0.24, 2.1, 0, 2.5, -1.3); b.box(rot, 2, 0.26, 2.32, -6.02, -0.75, -1.1); b.box(rot, 2, 0.26, 2.32, 6.02, -0.75, -1.1);
    b.paar((s) => { b.box(dunkel, 0.18, 3.2, 0.18, s * 4.6, 0.9, -1.8); b.box(dunkel, 0.18, 3.2, 0.18, s * 4.6, 0.9, -0.5); b.rohr(dunkel, 0.62, 0.4, s * 1.3, -2.1, -2.0, 0, 0, Math.PI / 2); b.box(dunkel, 0.16, 1.3, 0.16, s * 1.1, -1.4, -2.0); });
    b.box(gelb, 5, 0.2, 1.4, 0, 0.6, 5.6); b.box(rot, 0.22, 2.2, 1.6, 0, 1.6, 5.6);
    const fl = new THREE.Group(), rumpf = new THREE.Mesh(b.geo(), new THREE.MeshLambertMaterial({ vertexColors: true })), pb = new Bau(); pb.box(dunkel, 4.6, 0.36, 0.12, 0, 0, 0); pb.box(dunkel, 0.36, 4.6, 0.12, 0, 0, 0); pb.box(gelb, 0.7, 0.7, 0.5, 0, 0, -0.1);
    const prop = new THREE.Mesh(pb.geo(), new THREE.MeshLambertMaterial({ vertexColors: true })); prop.position.z = -4.6; fl.add(rumpf, prop); fl.name = 'JonasFlugzeug'; fl.rotation.order = 'YXZ'; g.add(fl);
    // Fahne: zwei Lagen (innen/außen) mit eigener Leserichtung + Seil
    const n = (N + 1) * 2, p = new Float32Array((n * 2 + 6) * 3), uv = new Float32Array((n * 2 + 6) * 2), idx = [];
    for (let l = 0; l < 2; l++) for (let i = 0; i <= N; i++) for (let o = 0; o < 2; o++) { const k = l * n + i * 2 + o; uv[k * 2] = l ? i / N : 1 - i / N; uv[k * 2 + 1] = o; if (i < N && !o) { const a = k, c = k + 2; if (l) idx.push(a, c, a + 1, a + 1, c, c + 1); else idx.push(a, a + 1, c, a + 1, c + 1, c); } }
    for (let i = 0; i < 6; i++) { uv[(n * 2 + i) * 2] = 0.5; uv[(n * 2 + i) * 2 + 1] = 0.05; } idx.push(n * 2, n * 2 + 1, n * 2 + 2, n * 2, n * 2 + 2, n * 2 + 1);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const fahne = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: fahneTex(), fog: false, toneMapped: false })); fahne.frustumCulled = false; fahne.name = 'JonasFahne'; g.add(fahne);
    return { fl, rumpf, prop, fahne, w: 0.6 };
  }
  const ort = (w, o) => { o.x = Math.cos(w) * BAHN.x; o.z = Math.sin(w) * BAHN.z; o.y = BAHN.y + Math.sin(w * 3) * 1.4; return o; };
  const tempoBei = (w) => Math.hypot(Math.sin(w) * BAHN.x, Math.cos(w) * BAHN.z);      // Meter je Bogenmaß
  const _a = { x: 0, y: 0, z: 0 }, _b = { x: 0, y: 0, z: 0 };
  function fliegen(F, zeit, dt) {
    F.w += dt * 24 / tempoBei(F.w); const w = F.w; ort(w, _a); ort(w + 0.02, _b);      // gleichmäßiges Tempo (~21 m/s)
    F.fl.position.set(_a.x, _a.y, _a.z); F.fl.rotation.set(Math.sin(w * 3 + 1.5) * 0.06, Math.atan2(-(_b.x - _a.x), -(_b.z - _a.z)), -0.3 + Math.sin(zeit * 1.3) * 0.05); F.prop.rotation.z = zeit * 31;
    const p = F.fahne.geometry.attributes.position, n = (N + 1) * 2; let q = w - (6 + SEIL) / tempoBei(w);
    for (let i = 0; i <= N; i++) {
      ort(q, _a); const t = tempoBei(q), nx = Math.cos(q) * BAHN.z / t, nz = Math.sin(q) * BAHN.x / t, wl = Math.sin(i * 0.62 - zeit * 6) * (0.15 + i / N * 0.75), hb = Math.sin(i * 0.4 - zeit * 3.4) * 0.35 * i / N;
      for (let o = 0; o < 2; o++) { const x = _a.x + nx * wl, y = _a.y - 0.6 + hb + (o - 0.5) * HOCH, zz = _a.z + nz * wl; p.setXYZ(i * 2 + o, x, y, zz); p.setXYZ(n + i * 2 + o, x, y, zz); }
      if (!i) { p.setXYZ(n * 2 + 1, _a.x, _a.y + HOCH / 2 - 0.6, _a.z); p.setXYZ(n * 2 + 2, _a.x, _a.y - HOCH / 2 - 0.6, _a.z); ort(w - 6 / tempoBei(w), _b); p.setXYZ(n * 2, _b.x, _b.y, _b.z); }
      q -= LANG / N / t;
    }
    p.needsUpdate = true;
  }

  // ---------- Feuerwerk ----------
  const VOLL = 5200, FARBEN = [[1, 0.16, 0.22], [1, 0.78, 0.05], [0.1, 0.5, 1], [0.15, 0.85, 0.3], [1, 0.3, 0.8], [1, 0.45, 0.05], [0.6, 0.25, 1]];
  function feuerwerk(g) {
    const geo = new THREE.BufferGeometry(), at = (n) => new THREE.BufferAttribute(new Float32Array(VOLL * n), n).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', at(3)); geo.setAttribute('aV', at(3)); geo.setAttribute('aC', at(3)); geo.setAttribute('aT', at(4)); geo.attributes.aT.array.fill(-99);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { uT: { value: 0 }, uH: { value: 720 } },
      vertexShader: 'attribute vec3 aV; attribute vec3 aC; attribute vec4 aT; uniform float uT; uniform float uH; varying vec3 vC; varying float vA;\n' +
        'void main(){ float t = uT - aT.x, q = t / aT.y; if (t < 0.0 || q >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; vC = aC; return; }\n' +
        ' float e = (1.0 - exp(-aT.w * t)) / aT.w; vec3 p = position + aV * e; p.y -= aT.w * 0.9 * t * t;\n' +
        ' vC = mix(aC, vec3(1.0, 0.97, 0.8), smoothstep(0.16, 0.0, q)); vA = pow(1.0 - q, 0.7) * (q > 0.6 ? 0.72 + 0.28 * sin(uT * 34.0 + position.x * 9.0 + aV.y * 7.0) : 1.0);\n' +
        ' gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp(aT.z * (1.0 - 0.45 * q) * projectionMatrix[1][1] * uH * 0.5 / max(1.0, gl_Position.w), 1.5, 60.0); }',
      fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(mix(vC, vec3(1.0), smoothstep(0.3, 0.0, r) * 0.3), vA * smoothstep(1.0, 0.55, r)); }' });
    const obj = new THREE.Points(geo, mat); obj.frustumCulled = false; obj.renderOrder = 8; obj.name = 'JonasFeuerwerk'; g.add(obj);
    return { obj, geo, mat, kopf: 0, plan: [], takt: 5, finale: 0, knall: -9 };
  }
  function funke(K, x, y, zz, vx, vy, vz, t0, leben, gr, zieh, c) {
    const i = K.kopf, G = K.geo.attributes; K.kopf = (i + 1) % VOLL; G.position.setXYZ(i, x, y, zz); G.aV.setXYZ(i, vx, vy, vz); G.aC.setXYZ(i, c[0], c[1], c[2]); G.aT.setXYZW(i, t0, leben, gr, zieh); K.neu = true;
  }
  const farbe = () => FARBEN[Math.floor(z() * FARBEN.length) % FARBEN.length];
  let wort = null;
  function wortPunkte() {
    if (wort) return wort; const c = document.createElement('canvas'); c.width = 240; c.height = 60; const g = c.getContext('2d'); g.font = '900 52px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(NAME, 120, 32, 232);
    const d = g.getImageData(0, 0, 240, 60).data; wort = []; for (let y = 1; y < 60; y += 4) for (let x = 1; x < 240; x += 4) if (d[(y * 240 + x) * 4 + 3] > 130) wort.push([(x - 120) / 120, (30 - y) / 120]); return wort;
  }
  /** Rakete steigt auf und platzt in der Höhe y. art: kugel | ring | wort (dann vx/vz = Richtung „rechts“ im Bild des Betrachters). */
  function rakete(K, t, x, y, zz, art, gross, rx, rz, yb) {
    yb = yb || 0; y += yb; const auf = 0.85, c = farbe(), v = (y - yb - 7) / auf; for (let i = 0; i < 9; i++) funke(K, x, 7 + yb, zz, zw(-0.4, 0.4), v, zw(-0.4, 0.4), t + i * 0.022, auf - i * 0.012, 1.3 - i * 0.1, 0.01, [1, 0.8, 0.35]);
    const T = t + auf; K.plan.push(T);
    if (art === 'wort') { const w = wortPunkte(), s = 26 * gross; w.forEach((q) => { const c2 = FARBEN[Math.min(4, Math.floor((q[0] + 1) * 2.5))]; funke(K, x, y, zz, rx * q[0] * s * 1.6, q[1] * s * 1.6 + 1.2, rz * q[0] * s * 1.6, T, 3.4, 1.5, 1.6, c2); }); return; }
    const c2 = farbe(), n = art === 'ring' ? 70 : 130, k = zw(0, 3.1), kc = Math.cos(k), ks = Math.sin(k);
    for (let i = 0; i < n; i++) {
      let a = z() * 6.283, u = zw(-1, 1), r = Math.sqrt(1 - u * u), s = zw(0.88, 1.05) * 21 * gross, dx = r * Math.cos(a), dz = r * Math.sin(a), dy = u;
      if (art === 'ring') { a = i / n * 6.283; dx = Math.cos(a) * kc; dz = Math.cos(a) * ks; dy = Math.sin(a); s = 23 * gross; } else if (i % 3 === 0) s *= 0.55;
      funke(K, x, y, zz, dx * s, dy * s + 2, dz * s, T, zw(1.3, 2.1), zw(1.2, 1.9), 1.7, art !== 'ring' && i % 3 === 0 ? c2 : c);
    }
  }
  /** Irgendwo hinter den Rängen. */
  const amRand = (K, t, gross) => { const w = z() * 6.283; rakete(K, t, Math.cos(w) * (A.wand + 34), zw(66, 92), Math.sin(w) * (A.wand + A.halb + 34), z() < 0.3 ? 'ring' : 'kugel', gross * 1.7); };
  /** Im Blickfeld eines Trucks: vor ihm, seitlich versetzt. */
  function vorne(K, t, f, quer, weit, hoch, art, gross) {
    const h = f.anzeige.heading, sx = -Math.sin(h), sz = -Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h); rakete(K, t, f.mesh.position.x - (K.welt ? 0 : A.mx) + sx * weit + rx * quer, hoch, f.mesh.position.z - (K.welt ? 0 : A.mz) + sz * weit + rz * quer, art, gross, rx, rz, K.welt ? f.vehicle.y : 0);
  }

  // ---------- Einhängen ----------
  const bauen = M.welt.bauen, bild = M.welt.bild;
  M.welt.bauen = function () { const W = bauen(); W.fest = { tafel: tafeln(W.gruppe), F: flugzeug(W.gruppe), K: feuerwerk(W.gruppe) }; fliegen(W.fest.F, 0, 0); return W; };
  M.welt.bild = function (W, welt, dt) {
    bild(W, welt, dt); const X = W.fest; if (!X) return; const K = X.K, t = W.zeit, sp = R.spiel;
    fliegen(X.F, t, dt);
    if (welt && welt.rest < A.dauer - 0.05 && !X.los) { X.los = true; sp.fahrzeuge.forEach((f, i) => { if (welt.trucks[i]) [-34, 34, 0].forEach((q, j) => vorne(K, t + j * 0.35, f, q, 95, 26 + j * 2, j === 2 ? 'ring' : 'kugel', 1)); }); }
    if ((K.takt -= dt) <= 0) { K.takt = zw(11, 17); const n = 2; for (let i = 0; i < n; i++) amRand(K, t + i * 0.5, 1); }
    if (K.finale > 0) { K.finale -= dt; if ((K.ft = (K.ft || 0) - dt) <= 0) { K.ft = 0.42; const f = sp.fahrzeuge[Math.floor(z() * (welt ? welt.trucks.length : 1))]; if (f && welt) vorne(K, t, f, zw(-55, 55), zw(80, 115), zw(24, 42), z() < 0.3 ? 'ring' : 'kugel', zw(0.8, 1.15)); else amRand(K, t, 1.1); } }
    feuerBild(K, t, !!welt);
  };
  /** Knalle, Puffer und Shader-Uhr. */
  function feuerBild(K, t, laut) {
    const sp = R.spiel;
    while (K.plan.length && K.plan[0] <= t) { K.plan.shift(); if (t - K.knall > 0.16 && laut) { K.knall = t; try { const o = R.Audio; if (o && o._bereit && o._bereit() && !(R.Klang && R.Klang.spiel('feuer' + (Math.random() * 2 | 0), { laut: 0.24, rate: 0.8 + Math.random() * 0.4, pan: Math.random() * 1.4 - 0.7, lp: 4200, hall: 0.5 }))) o._stoss(0.5, 0.16, 'lowpass', 520, 70, 0.7); } catch (e) { /* nur Ton */ } } }
    if (K.neu) { K.neu = false; K.plan.sort((a, b) => a - b); ['position', 'aV', 'aC', 'aT'].forEach((n) => { K.geo.attributes[n].needsUpdate = true; }); }
    K.mat.uniforms.uT.value = t; if (sp && sp.renderer) K.mat.uniforms.uH.value = sp.renderer.domElement.height;
  }
  M.festBau = { leinwand, schrift, tafelTex, flugzeug, fliegen, feuerwerk, feuerBild, vorne, funke, zw, z };
  /** Ereignisse aus der Show (monsterStart.js). */
  M.fest = function (sp, w, e) {
    const W = sp.monsterWelt, X = W && W.fest; if (!X) return; const K = X.K, t = W.zeit, f = e.nr !== undefined ? sp.fahrzeuge[e.nr] : null;
    if (e.art === 'trick' && f) { vorne(K, t, f, -20, 82, 24, 'ring', 0.9); vorne(K, t + 0.25, f, 20, 82, 26, 'kugel', 0.9); }
    else if (e.art === 'platt' && f && w.autos[e.auto].typ === 'bus') vorne(K, t, f, zw(-20, 20), 84, 25, 'kugel', 0.9);
    else if (e.art === 'ende') {
      K.finale = 8; K.ft = 2.6;      // erst den Namen lesen lassen, dann das große Finale
      const ziel = [];                // stehen beide Trucks fast gleich, reicht eine Schrift (sonst liegen zwei übereinander)
      w.trucks.forEach((k, i) => { const g = sp.fahrzeuge[i]; if (!g) return; const h = g.anzeige.heading, x = g.mesh.position.x - Math.sin(h) * 82, zz = g.mesh.position.z - Math.cos(h) * 82; if (ziel.some((q) => Math.hypot(q[0] - x, q[1] - zz) < 60 && Math.cos(q[2] - h) > 0.7)) return; ziel.push([x, zz, h]); vorne(K, t + 0.1, g, 0, 82, 26, 'wort', 1); });
    }
  };
})();
