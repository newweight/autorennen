// ============================================================
// Monster Show – Grafikstufen „Schön“ und „Ultra“ in der Arena. Hängt sich hinter G1/G2/G4 (src/grafik/, R.Grafik.haken); bei „Normal“ ohne Wirkung.
//   Von G1/G2/G4 kommen: Tone-Mapping, Umgebungskarte, Lack/Chrom der Trucks, Himmel mit Wolken und Sonne, Partikelsystem.
//   Hier dazu: Schatten für die GANZE Arena (zu zweit fahren beide oft weit auseinander), Erde mit Körnung/Bump, glänzende Schrottautos, Reifenspuren (1 Draw-Call),
//              Staub an den Rädern und bei der Landung, Funken beim Plattfahren, Feueratem (Drache), Blaulicht (Feuerwehr), Konfetti nach Tricks.
// Taste G (auch während der Show) schaltet die Stufe weiter.
// ============================================================
(function () {
  const R = window.Rennspiel, G = R && R.Grafik;
  if (window.MONSTER !== true || !G || !G.haken || !R.Monster || !R.Monster.welt) return;
  const M = R.Monster, A = M.arena, X = G.Effekte;
  const PAR = { schoen: { karte: 3072, spuren: 700, staub: 0.6, bump: 0.6 }, ultra: { karte: 4096, spuren: 1600, staub: 1, bump: 1.4 } };
  let saat = 7; const z = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, zw = (a, b) => a + (b - a) * z();

  const LICHT = new THREE.Vector3(-0.42, 0.82, 0.38).normalize();      // Flutlicht steht hoch: kurze, klare Schatten
  let erdTex = null;
  function erde() {
    if (erdTex) return erdTex;
    const N = 1024, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, c = mk(), h = mk(), g = c.getContext('2d'), b = h.getContext('2d');
    g.fillStyle = '#a97c4c'; g.fillRect(0, 0, N, N); b.fillStyle = '#808080'; b.fillRect(0, 0, N, N);
    const rund = (k, x, y, r, f) => { for (let ox = -N; ox <= N; ox += N) for (let oy = -N; oy <= N; oy += N) { if (x + ox < -r || x + ox > N + r || y + oy < -r || y + oy > N + r) continue; k.fillStyle = f(x + ox, y + oy); k.beginPath(); k.arc(x + ox, y + oy, r, 0, 6.3); k.fill(); } };
    for (let i = 0; i < 70; i++) { const r = 60 + z() * 130, d = z() > 0.5; rund(g, z() * N, z() * N, r, (x, y) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, d ? 'rgba(92,58,28,.24)' : 'rgba(222,184,128,.24)'); q.addColorStop(1, 'rgba(150,110,70,0)'); return q; }); }
    for (let i = 0; i < 9000; i++) { const x = z() * N, y = z() * N, r = 0.8 + z() * z() * 5, v = z(); rund(g, x, y, r, () => (v > 0.55 ? 'rgba(74,46,22,.30)' : 'rgba(236,204,156,.28)')); rund(b, x, y, r, () => (v > 0.55 ? 'rgba(40,40,40,.5)' : 'rgba(225,225,225,.5)')); }
    for (let i = 0; i < 160; i++) { const x = z() * N, y = z() * N, r = 3 + z() * 5; rund(g, x + 2, y + 2, r, () => 'rgba(50,30,14,.45)'); rund(g, x, y, r, () => 'rgba(190,160,122,.9)'); rund(b, x, y, r, () => '#f0f0f0'); }
    const t = (k, srgb) => { const q = new THREE.CanvasTexture(k); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = 8; if (srgb) q.colorSpace = THREE.SRGBColorSpace; q.dispose = function () { /* wird über alle Shows wiederverwendet */ }; return q; };
    return (erdTex = { map: t(c, true), bump: t(h, false) });
  }
  M.erdTextur = erde;
  let spurTex = null;
  function spurTextur() {
    if (spurTex) return spurTex;
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = 'rgba(58,34,14,.35)'; g.fillRect(6, 0, 52, 64); g.fillStyle = 'rgba(40,22,8,.75)';
    for (let i = 0; i < 4; i++) { g.save(); g.translate(18, i * 16 + 8); g.rotate(0.35); g.fillRect(-11, -4, 22, 7); g.restore(); g.save(); g.translate(46, i * 16 + 8); g.rotate(-0.35); g.fillRect(-11, -4, 22, 7); g.restore(); }
    spurTex = new THREE.CanvasTexture(c); spurTex.colorSpace = THREE.SRGBColorSpace; spurTex.anisotropy = 4; spurTex.dispose = function () { /* wiederverwendet */ }; return spurTex;
  }
  let blauTex = null;
  function blauTextur() { if (blauTex) return blauTex; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(90,150,255,1)'); q.addColorStop(0.25, 'rgba(30,90,255,.75)'); q.addColorStop(1, 'rgba(10,50,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return (blauTex = new THREE.CanvasTexture(c)); }

  // ---------- an / aus ----------
  function an(sp, stufe) {
    const W = sp.monsterWelt, P = PAR[stufe]; if (!W || !P) return;
    const st = sp._mg = { P, W, merk: [], spuren: null, neu: 0, letzte: [null, null], lampen: [], acc: [0, 0, 0, 0], t0: 0 }, env = sp._g1 && sp._g1.envTex;
    const tausch = (o, neu, wirft, empf) => { st.merk.push({ o, mat: o.material, c: o.castShadow, r: o.receiveShadow }); if (neu) o.material = neu; o.castShadow = wirft; o.receiveShadow = empf; };
    const T = erde(); W.erde.forEach((o) => tausch(o, M.stadion.erdig(new THREE.MeshStandardMaterial({ map: T.map, bumpMap: T.bump, bumpScale: P.bump, vertexColors: o.material.vertexColors, side: o.material.side, roughness: 0.96, metalness: 0 })), o !== W.erde[0], true)); M.stadion.dichte(W.stadion, stufe);
    Object.keys(W.autos).forEach((k) => tausch(W.autos[k], M.schrott.blech(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: stufe === 'ultra' ? 0.24 : 0.36, metalness: 0.25, envMap: env, envMapIntensity: stufe === 'ultra' ? 0.75 : 0.6 })), true, true));
    W.gefahr.wirft.forEach((o) => tausch(o, null, true, false)); if (W.fest) tausch(W.fest.F.rumpf, null, true, false); tausch(W.tr, null, true, false);
    // Schatten: ganze Arena, Licht steht fest über der Mitte
    const s = sp.sonne, k = s.shadow.camera, W1 = 130, L1 = 130; st.halb = 130; s.shadow.mapSize.set(P.karte, P.karte); k.left = -W1; k.right = W1; k.top = L1; k.bottom = -L1; k.near = 40; k.far = 700; k.updateProjectionMatrix(); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.12; if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; }
    // Reifenspuren
    const sg = new THREE.PlaneGeometry(0.95, 1.0); sg.rotateX(-Math.PI / 2);
    const m = st.spuren = new THREE.InstancedMesh(sg, new THREE.MeshLambertMaterial({ map: spurTextur(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), P.spuren); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; m.name = 'MonsterSpuren'; sp.szene.add(m);
    // Blaulicht der Feuerwehr
    (sp.fahrzeuge || []).forEach((f) => { const U = f.mesh && f.mesh.userData; if (!U || U.autoId !== 'monster-feuerwehr') return;
      [-0.78, 0.78].forEach((x, i) => { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: blauTextur(), transparent: true, depthWrite: false, fog: false, toneMapped: false })); l.position.set(x, 3.9, -2.0); l.userData.i = i; U.aufbau.add(l); st.lampen.push(l); }); });
  }
  function aus(sp) {
    const st = sp._mg; if (!st) return; sp._mg = null;
    if (st.W && st.W.stadion) M.stadion.dichte(st.W.stadion, 'normal');
    st.merk.forEach((e) => { if (e.o.material !== e.mat) { e.o.material.dispose(); e.o.material = e.mat; } e.o.castShadow = e.c; e.o.receiveShadow = e.r; });
    if (st.spuren) { if (st.spuren.parent) st.spuren.parent.remove(st.spuren); st.spuren.geometry.dispose(); st.spuren.material.dispose(); st.spuren.dispose(); }
    st.lampen.forEach((l) => { if (l.parent) l.parent.remove(l); l.material.dispose(); });
  }

  // ---------- je Bild ----------
  const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
  function spur(st, x, zz, kopf) {
    const e = 0.4, h = M.hoeheHuegel(x, zz), dx = (M.hoeheHuegel(x + e, zz) - M.hoeheHuegel(x - e, zz)) / (2 * e), dz = (M.hoeheHuegel(x, zz + e) - M.hoeheHuegel(x, zz - e)) / (2 * e);
    if (Math.hypot(dx, dz) > 1.1) return;                                                                 // Steilflanke: keine Spur
    _y.set(-dx, 1, -dz).normalize(); _z.set(Math.sin(kopf), 0, Math.cos(kopf)); _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y);
    _m.makeBasis(_x, _y, _z).setPosition(x, h + 0.2, zz); const S = st.spuren, i = st.neu; st.neu = (st.neu + 1) % st.P.spuren; S.count = Math.max(S.count, i + 1); S.setMatrixAt(i, _m); st.dreckig = true;
  }
  const STAUB0 = [0.87, 0.73, 0.53], STAUB1 = [0.95, 0.87, 0.73];
  const staub = (sp, x, y, zz, vx, vy, vz, leben, s0, s1, a) => X && X.teilchen(sp, false, [x, y, zz, vx, vy, vz, leben, s0, s1, STAUB0, STAUB1, a, -0.2, 1.6]);
  function bild(sp) {
    const st = sp._mg; if (!st) return;
    const s = sp.sonne; /* 23.12.: große Arena – der Schatten folgt den Spielern (zu zweit wächst er mit dem Abstand), auf Bildpunkte gerastet, damit nichts flimmert */
    { const K = (sp.kameras || []).map((q) => q.ziel).filter(Boolean); let x = A.mx, zz = A.mz, h = 130; if (K.length && sp.zustand !== 'menue') { x = K.reduce((a, q) => a + q.x, 0) / K.length; zz = K.reduce((a, q) => a + q.z, 0) / K.length; h = Math.max(130, Math.ceil((Math.max(...K.map((q) => Math.hypot(q.x - x, q.z - zz))) + 85) / 40) * 40); } else h = 300; const c = s.shadow.camera; if (st.halb !== h) { st.halb = h; c.left = c.bottom = -h; c.right = c.top = h; c.updateProjectionMatrix(); } const r = 8; s.target.position.set(Math.round(x / r) * r, 0, Math.round(zz / r) * r); } s.position.copy(s.target.position).addScaledVector(LICHT, 320); s.target.updateMatrixWorld(true);
    const jetzt = performance.now() / 1000, dt = Math.max(0, Math.min(0.05, st.t0 ? jetzt - st.t0 : 0)); st.t0 = jetzt;
    st.lampen.forEach((l) => { const an2 = (jetzt * 5 + l.userData.i * 0.5) % 1 < 0.5; l.scale.setScalar(an2 ? 2.3 : 0.5); l.material.opacity = an2 ? 1 : 0.25; });
    const w = M.show; if (!w || sp.pausiert || sp.zustand !== 'rennen') return;
    w.trucks.forEach((k, i) => {
      const f = sp.fahrzeuge[i]; if (!f || !f.mesh) return;
      const v = f.vehicle, kopf = f.anzeige.heading, sn = Math.sin(kopf), cs = Math.cos(kopf), tempo = Math.abs(v.vLaengs), X0 = f.mesh.position.x, Z0 = f.mesh.position.z;
      const rad = (q, l) => [X0 + cs * q - sn * l, Z0 - sn * q - cs * l];
      if (!k.luft) {
        const a = st.letzte[i], d = a ? Math.hypot(X0 - a[0], Z0 - a[1]) : 9;
        if (d > 0.95) { if (d < 6 && tempo > 0.5) [-1.5, 1.5].forEach((q) => { const p = rad(q, -1.75); spur(st, p[0], p[1], kopf); }); st.letzte[i] = [X0, Z0]; }
        const quer = Math.abs(v.vQuer || 0), schub = v.letzteSteuerung.gas && tempo < 9 ? 14 : 0; st.acc[i] += dt * (tempo * 1.5 + quer * 6 + schub) * st.P.staub;
        for (let n = 0; st.acc[i] >= 1 && n < 4; n++) { st.acc[i] -= 1; const p = rad(z() < 0.5 ? -1.5 : 1.5, -2.1), y = f.mesh.position.y + 0.3; staub(sp, p[0], y, p[1], sn * tempo * 0.16 + zw(-0.8, 0.8), zw(0.7, 2.1), cs * tempo * 0.16 + zw(-0.8, 0.8), zw(0.8, 1.5), 1.0, 3.8, 0.5); }
        st.acc[i] = Math.min(st.acc[i], 2);
      } else st.letzte[i] = null;
      // Feueratem: beim Gasgeben ab Tempo und in jedem Trick
      if (f.mesh.userData.autoId === 'monster-drache' && X && (k.trick || (v.letzteSteuerung.gas && tempo > 17))) {
        st.acc[2 + i] = Math.min(8, st.acc[2 + i] + dt * 130 * st.P.staub);
        while (st.acc[2 + i] >= 1) { st.acc[2 + i] -= 1; const U = f.mesh.userData.aufbau; _v.set(0, 2.62, -4.7); U.localToWorld(_v); _w.set(0, 2.62, -5.7); U.localToWorld(_w).sub(_v); const t = zw(5, 8), fx = -sn * v.vLaengs, fz = -cs * v.vLaengs, r = st.P.staub;
          const a = [_v.x, _v.y, _v.z, fx + _w.x * t + zw(-0.7, 0.7), _w.y * t + zw(-0.4, 0.9), fz + _w.z * t + zw(-0.7, 0.7), zw(0.3, 0.55), 0.7, 2.1 + 0.3 * r, [1, 0.82, 0.25], [0.95, 0.2, 0.04], 0.95, -1.2, 0]; X.teilchen(sp, false, a); if (z() < 0.6) X.teilchen(sp, true, a.slice(0, 11).concat([0.5, -1.2, 0])); }
      }
    });
    if (st.dreckig) { st.dreckig = false; st.spuren.instanceMatrix.needsUpdate = true; }
  }

  // ---------- Ereignisse aus der Show (monsterStart.js) ----------
  M.effekt = function (sp, w, e) {
    const st = sp._mg; if (!st || !X) return;
    const f = e.nr !== undefined ? sp.fahrzeuge[e.nr] : null, q = st.P.staub;
    if (e.art === 'landung' && f) { const n = Math.round(Math.min(44, 8 + e.stoss * 2.6) * q), y = M.hoeheHuegel(f.vehicle.x, f.vehicle.z) + 0.3; for (let i = 0; i < n; i++) { const a = z() * 6.283, v = zw(3, 8); staub(sp, f.vehicle.x + Math.cos(a) * 2, y, f.vehicle.z + Math.sin(a) * 2, Math.cos(a) * v, zw(0.6, 2.4), Math.sin(a) * v, zw(0.9, 1.7), 1.3, 4.8, 0.55); } st.letzte[e.nr] = null; }
    else if (e.art === 'platt') { const a = w.autos[e.auto], n = Math.round((a.typ === 'bus' ? 46 : 24) * q); for (let i = 0; i < n; i++) { const r = z() * 6.283, v = zw(4, 11); X.teilchen(sp, i % 3 === 0, [a.x + zw(-1, 1), 0.7, a.z + zw(-1, 1), Math.cos(r) * v, zw(2, 8), Math.sin(r) * v, zw(0.35, 0.85), 0.34, 0.1, [1, 0.92, 0.5], [1, 0.4, 0.05], 1, 14, 0.8]); }
      for (let i = 0; i < 9 * q; i++) X.teilchen(sp, false, [a.x + zw(-1.4, 1.4), 0.8, a.z + zw(-1.4, 1.4), zw(-1, 1), zw(1, 2.6), zw(-1, 1), zw(1.2, 2.2), 0.9, 3.4, [0.42, 0.41, 0.45], [0.75, 0.75, 0.78], 0.3, -0.3, 1]); }
    else if (e.art === 'trick' && f) X.ausloesen(sp, 'puff', e.nr, 1.2);
    else if (e.art === 'wand' && f) X.ausloesen(sp, 'funken', e.nr, 10);
  };

  const alt = G.haken;
  G.haken = {
    an(sp, stufe) { alt.an(sp, stufe); an(sp, stufe); },
    aus(sp) { try { aus(sp); } catch (e) { sp._mg = null; } alt.aus(sp); },
    bild(sp) { alt.bild(sp); bild(sp); },
  };
  window.addEventListener('keydown', (e) => { const sp = R.spiel; if (e.code !== 'KeyG' || e.repeat || !sp || sp.zustand !== 'rennen') return; G.weiter(); if (sp._meldung) sp.huds.forEach((h) => h.meldung && h.meldung('Grafik: ' + G.NAMEN[G.stufe], 1200)); });
})();
