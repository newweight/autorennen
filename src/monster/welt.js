// ============================================================
// Monster Show (MT1) – Arena-Optik: Erdboden, Hügel (Netz = genau das Höhenmodell der Physik), Bande, Zuschauerrang, Flutlichtmasten, Schrottautos, Trümmer.
// Alles eigene Meshes in einer Gruppe „MonsterArena“ (szeneAbbauen gibt sie frei). Draw-Calls: ~8 + 2 Instanz-Meshes für die Autos + 1 Trümmer.
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (window.MONSTER !== true || !R || !R.Monster || !R.Monster.Bau) return;
  const M = R.Monster, A = M.arena, Bau = M.Bau;
  const wahl = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };      // fester „Zufall“ für die Optik

  function bodenTextur() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#b98a57'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { const h = wahl(i); g.fillStyle = h > 0.5 ? 'rgba(90,58,28,.20)' : 'rgba(235,200,150,.20)'; const r = 1 + wahl(i + 2000) * 5; g.beginPath(); g.arc(wahl(i + 4000) * 256, wahl(i + 6000) * 256, r, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  }
  /** Stadionform als Shape (Radius r um die Mittelachse). */
  function stadion(r) { const s = new THREE.Shape(); s.absarc(0, A.halb, r, 0, Math.PI, false); s.absarc(0, -A.halb, r, Math.PI, 2 * Math.PI, false); return s; }
  function umfang(r, n) { return stadion(r).getSpacedPoints(n).slice(0, n); }

  function huegelNetz(H, tex) {
    const rund = H.typ === 'huegel', b = rund ? 2 * H.r : H.breite + 3.6, vorn = rund ? H.r : H.laenge / 2, hint = rund ? H.r : H.laenge / 2, nx = rund ? 26 : 16, nz = rund ? 26 : 36;
    const l0 = -hint - 0.1, l1 = vorn + (H.typ === 'rampe' ? H.hinten : 0) + 0.1, k = rund ? 0 : H.kopf, s = Math.sin(k), c = Math.cos(k), p = [], uv = [], col = [], idx = [], hell = new THREE.Color(0xffffff), kante = new THREE.Color(0xffb02a), f = new THREE.Color();
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) {
      const u = l0 + (l1 - l0) * i / nz, w = -b / 2 + b * j / nx, x = H.x - u * s + w * c, z = H.z - u * c - w * s, y = M.einHuegel(H, x, z);
      p.push(x, y + (y > 0 ? 0.03 : -0.05), z); uv.push(x / 9, z / 9);
      const oben = !rund && y > H.h * 0.86; f.copy(hell).multiplyScalar(0.86 + 0.2 * y / H.h); if (oben && H.typ === 'rampe') f.lerp(kante, 0.75); col.push(f.r, f.g, f.b);
    }
    for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const a = i * (nx + 1) + j, d = a + nx + 1; idx.push(a, a + 1, d, d, a + 1, d + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide }));
  }

  /** Schrottauto: weißer Lack (Instanzfarbe), dunkle Teile bleiben dunkel. Bodenmitte = Ursprung, Länge in z. */
  function schrott(typ) {
    const b = new Bau(), T = A.typen[typ], w = 0xffffff, d = 0x20242c, glas = 0x32465c;
    if (typ === 'bus') {
      b.box(w, T.B, T.H * 0.82, T.L, 0, T.H * 0.56, 0); b.box(glas, T.B + 0.04, 0.72, T.L * 0.9, 0, T.H * 0.7, 0); for (let i = 0; i < 7; i++) b.box(w, T.B + 0.06, 0.74, 0.14, 0, T.H * 0.7, -T.L * 0.42 + i * T.L * 0.14);
      b.box(glas, T.B * 0.86, 0.9, 0.06, 0, T.H * 0.66, -T.L / 2 - 0.02); b.box(d, T.B + 0.06, 0.12, T.L + 0.04, 0, T.H * 0.36, 0);
      [-0.33, 0.33].forEach((z) => b.paar((s) => b.rohr(d, 0.46, 0.34, s * (T.B / 2 - 0.12), 0.46, z * T.L, 0, 0, Math.PI / 2)));
    } else {
      b.box(w, T.B, 0.55, T.L, 0, 0.58, 0); b.box(glas, T.B * 0.82, 0.44, T.L * 0.46, 0, 1.05, 0.15); b.box(w, T.B * 0.78, 0.1, T.L * 0.36, 0, 1.3, 0.2);
      b.paar((s) => { b.box(0xfff1b8, 0.34, 0.16, 0.05, s * 0.62, 0.66, -T.L / 2 - 0.02); b.box(0xb01818, 0.34, 0.16, 0.05, s * 0.62, 0.66, T.L / 2 + 0.02); [-0.31, 0.31].forEach((z) => b.rohr(d, 0.33, 0.24, s * (T.B / 2 - 0.06), 0.33, z * T.L, 0, 0, Math.PI / 2)); });
    }
    return b.geo();
  }
  const LACK = [0xe0483a, 0x3a8fe0, 0xf0c22c, 0x4fb860, 0xe07ac0, 0xf28a30, 0x9a6ae0, 0xd8dde2, 0x36b8b8];

  function bauen() {
    const g = new THREE.Group(); g.name = 'MonsterArena'; g.position.set(A.mx, 0, A.mz);
    const tex = bodenTextur(), fest = (m) => { g.add(m); return m; };
    // Boden (deckt das Streckenband ab) und dunkler Ring darum
    const bg = new THREE.ShapeGeometry(stadion(A.wand + 0.6), 40); bg.rotateX(-Math.PI / 2); { const p = bg.attributes.position, uv = bg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 9, p.getZ(i) / 9); }
    const erde = [fest(new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ map: tex })))]; erde[0].position.y = 0.16;
    A.huegel.forEach((H) => { const m = fest(huegelNetz(H, tex)); m.position.y = 0.16; erde.push(m); });
    // Bande (bunte Blöcke), Rang mit Zuschauern, Flutlicht
    const b = new Bau(), n = 84, pk = umfang(A.wand + 1.0, n), bunt = [0xe23b2e, 0xffffff, 0x2f6fe0, 0xffd02a];
    pk.forEach((q, i) => { const w = pk[(i + 1) % n], l = q.distanceTo(w); b.box(bunt[i % 4], 0.9, 1.5, l + 0.05, (q.x + w.x) / 2, 0.75, -(q.y + w.y) / 2, 0, Math.atan2(w.x - q.x, -(w.y - q.y)), 0); });
    for (let r = 0; r < 5; r++) { const R0 = A.wand + 5 + r * 3.0, m = 72, ring = umfang(R0, m); ring.forEach((q, i) => { const w = ring[(i + 1) % m], l = q.distanceTo(w); b.box(r % 2 ? 0x46506a : 0x3a4358, 3.1, 1.3 + r * 1.35, l + 0.15, (q.x + w.x) / 2, (1.3 + r * 1.35) / 2, -(q.y + w.y) / 2, 0, Math.atan2(w.x - q.x, -(w.y - q.y)), 0); }); }
    umfang(A.wand + 24, 10).forEach((q) => { b.rohr(0x8a929c, 0.45, 22, q.x, 11, -q.y, 0, 0, 0, 8); const k = Math.atan2(q.x, -q.y); b.box(0x59616b, 7, 3, 0.6, q.x, 22.5, -q.y, 0, k, 0); for (let i = 0; i < 4; i++) b.box(0xfffbe0, 1.3, 2.2, 0.8, q.x + Math.cos(k) * (i - 1.5) * 1.65, 22.5, -q.y - Math.sin(k) * (i - 1.5) * 1.65, 0, k, 0); });
    const rang = fest(new THREE.Mesh(b.geo(), new THREE.MeshLambertMaterial({ vertexColors: true })));
    // Zuschauer: ein Instanz-Mesh, hüpfen gemeinsam in vier Gruppen
    const leute = []; for (let r = 0; r < 5; r++) { const m = 150 + r * 8; umfang(A.wand + 5 + r * 3.0, m).forEach((q, i) => { if (wahl(i * 7 + r * 977) > 0.16) leute.push([q.x, 1.3 + r * 1.35, -q.y]); }); }
    const lb = new Bau(); lb.box(0xffffff, 0.85, 1.0, 0.55, 0, 0.5, 0); lb.add(new THREE.SphereGeometry(0.32, 8, 6), 0xf0c49a, 0, 1.3, 0);
    const pub = new THREE.InstancedMesh(lb.geo(), new THREE.MeshLambertMaterial({ vertexColors: true }), leute.length), mt = new THREE.Matrix4(), farbe = new THREE.Color();
    leute.forEach((q, i) => { mt.makeTranslation(q[0], q[1], q[2]); pub.setMatrixAt(i, mt); pub.setColorAt(i, farbe.setHSL(wahl(i + 31), 0.7, 0.6)); }); pub.frustumCulled = false; g.add(pub);
    g.traverse((o) => { if (o !== g && !o.isInstancedMesh) { o.updateMatrix(); o.matrixAutoUpdate = false; } });

    // Schrottautos + Trümmer
    const autos = {}; Object.keys(A.typen).forEach((t) => { const nr = A.autos.map((a, i) => (a[0] === t ? i : -1)).filter((i) => i >= 0), im = new THREE.InstancedMesh(schrott(t), new THREE.MeshLambertMaterial({ vertexColors: true }), nr.length); im.frustumCulled = false; nr.forEach((i, j) => im.setColorAt(j, farbe.set(t === 'bus' ? [0xffc21a, 0xff7a2a][j % 2] : LACK[i % LACK.length]))); im.userData.nr = nr; g.add(im); autos[t] = im; });
    const tr = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.12, 0.26), new THREE.MeshLambertMaterial({ color: 0xffffff }), 90); tr.frustumCulled = false; for (let i = 0; i < 90; i++) { mt.makeScale(0, 0, 0); tr.setMatrixAt(i, mt); tr.setColorAt(i, farbe.setHex(0xffffff)); } g.add(tr);
    return { gruppe: g, erde, rang, pub, leute, autos, tr, teile: Array.from({ length: 90 }, () => ({ t: 0 })), naechstes: 0, jubel: 0, zeit: 0, _pt: 0 };
  }

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _f = new THREE.Color();
  /** Trümmer fliegen aus dem Auto a. */
  function truemmer(W, a, menge) {
    for (let i = 0; i < menge; i++) { const t = W.teile[W.naechstes], n = W.naechstes; W.naechstes = (W.naechstes + 1) % W.teile.length; const w = wahl(n + W.zeit * 13) * 6.283, v = 3 + wahl(n + 77 + W.zeit) * 7;
      Object.assign(t, { t: 1.5, x: a.x - A.mx, y: 0.9, z: a.z - A.mz, vx: Math.cos(w) * v, vy: 5 + wahl(n + 5) * 7, vz: Math.sin(w) * v, d: 4 + wahl(n) * 9 }); W.tr.setColorAt(n, _f.set(i % 3 ? LACK[a.nr % LACK.length] : 0x9aa2ac)); }
    if (W.tr.instanceColor) W.tr.instanceColor.needsUpdate = true;
  }
  /** Je Bild: Schrottautos (Matrix aus Physikzustand), Trümmer, Zuschauer. welt = null im Menü. */
  function bild(W, welt, dt) {
    W.zeit += dt; W.jubel = Math.max(0, W.jubel - dt);
    Object.keys(W.autos).forEach((t) => { const im = W.autos[t]; im.userData.nr.forEach((nr, j) => {
      const a = welt ? welt.autos[nr] : null, d = A.autos[nr], p = a ? a.p : 0, fall = a && a.fall > 0 ? a.fall / A.neu.fall : 0;
      _e.set(0, d[3] * Math.PI / 180, p > 0.5 ? (wahl(nr) - 0.5) * 0.08 : 0); _q.setFromEuler(_e); _p.set(d[1], 0.16 + fall * fall * A.neu.hoehe, d[2]); _s.set(1 + p * 0.16, 1 - p * 0.76, 1 + p * 0.07); im.setMatrixAt(j, _m.compose(_p, _q, _s)); }); im.instanceMatrix.needsUpdate = true; });
    let lebt = false;
    W.teile.forEach((t, i) => { if (t.t <= 0 && !t.an) return; lebt = true; t.t -= dt; t.an = t.t > 0; t.vy -= 20 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt; if (t.y < 0.25) { t.y = 0.25; t.vy *= -0.4; t.vx *= 0.6; t.vz *= 0.6; }
      const g = t.an ? Math.min(1, t.t * 2) : 0; _e.set(t.t * t.d, t.t * t.d * 0.7, 0); _q.setFromEuler(_e); _p.set(t.x, t.y, t.z); _s.set(g, g, g); W.tr.setMatrixAt(i, _m.compose(_p, _q, _s)); });
    if (lebt) W.tr.instanceMatrix.needsUpdate = true;
    W._pt -= dt; if (W._pt <= 0) { W._pt = 1 / 15; const h = W.jubel > 0 ? 0.9 : 0.16, v = W.jubel > 0 ? 11 : 4; W.leute.forEach((q, i) => { _m.makeTranslation(q[0], q[1] + Math.abs(Math.sin(W.zeit * v + (i % 7) * 0.9)) * h, q[2]); W.pub.setMatrixAt(i, _m); }); W.pub.instanceMatrix.needsUpdate = true; }
  }
  M.welt = { schrott, LACK, bodenTextur, bauen, bild, truemmer };
})();
