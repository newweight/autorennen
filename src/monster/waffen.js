// ============================================================
// Monster Show – Waffen: Tasten und Bild (24.12.2026). Rechnen: waffenKern.js. Zusatz-Baustein nach krassMonster.js; online zeigt monsterOnline.js damit den Stand des Servers.
//   Tests: tests/monster_waffen_test.py, tests/monster_waffen_online_test.py
// ============================================================
(function () {
  const R = window.Rennspiel, X = R && R.Krass, M = R && R.Monster, K = M && M.waffen;
  if (!X || !X.MONSTER || !X.spiel || !K || typeof THREE === 'undefined') return;
  const P = R.Spiel.prototype, W = K.W, kl = (x, a, b) => Math.max(a, Math.min(b, x)), z = Math.random, zw = (a, b) => a + (b - a) * z(), welt = () => M.show || M.bahn, bahn = () => !M.show && !!M.bahn;
  Object.assign(X.spiel.tun, K.tun);

  const starten = P.rennenStarten; P.rennenStarten = function () {
    this._waff = null; const r = starten.apply(this, arguments), w = welt(); if (w && w.trucks.length && this.zustand === 'rennen') this._waff = K.start(this); return r;
  };
  const physik = P.physikSchritt; P.physikSchritt = function (dt) {
    const r = physik.apply(this, arguments); const S = this._waff, w = welt(); if (!S || !w || this.zustand !== 'rennen' || this.pausiert || !(this.rennen && this.rennen.gasErlaubt) || w.vorbei) return r;
    try { K.schritt(this, S, w, dt); } catch (e) { if (!S.fehler) { S.fehler = String(e && e.stack || e); console.error('Monster-Waffen:', e); } } return r;
  };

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
})();
