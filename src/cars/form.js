// ============================================================
// Formen-Baukasten (23.12.2026): runde Körper mit glatten Normalen für Motorräder, Monstertrucks und LKW – alles nur Geometrie, keine Materialien.
//   haut(stationen, opt)      Karosserie-Körper aus Querschnitten entlang z: [z, y, halbeBreite, hoch, runter, Ecken(2 = rund … 6 = kantig)]
//   rohr(punkte, r, opt)      gebogenes Rohr durch Punkte        rund(profil, opt)   Drehkörper um x: [[x, radius], …]
//   kiste(b, h, l, r, n)      Quader mit runden Kanten           platte(umriss, d, r) Platte aus [[z, y], …] mit gerundetem Rand, Dicke d in x
//   bogen(opt)                gewölbtes Schutzblech um die x-Achse
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (typeof THREE === 'undefined') return;
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  function gitter(P, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }

  /** opt: seg = Ecken je Ring, teil = Unterteilungen je Abschnitt, hart = true: gerade statt geschwungen zwischen den Stationen. */
  function haut(st, opt) {
    const o = opt || {}, seg = o.seg || 16, teil = o.hart ? 1 : o.teil || 3, P = [], I = [], ringe = [];
    for (let i = 0; i < st.length - 1; i++) {
      const a = st[Math.max(0, i - 1)], b = st[i], c = st[i + 1], d = st[Math.min(st.length - 1, i + 2)];
      for (let k = 0; k < teil + (i === st.length - 2 ? 1 : 0); k++) { const t = k / teil, w = []; for (let j = 0; j < 6; j++) { const f = (s) => (s[j] === undefined ? 2 : s[j]); w.push(j === 0 ? b[0] + (c[0] - b[0]) * t : cr(f(a), f(b), f(c), f(d), t)); } for (let j = 2; j < 5; j++) w[j] = Math.max(0.0005, w[j]); ringe.push(w); }
    }
    ringe.forEach(([z, y, br, ho, ru, ec]) => { const e = 2 / Math.max(1, ec); for (let j = 0; j < seg; j++) { const w = (j + 0.5) / seg * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w); P.push(br * Math.sign(c) * Math.pow(Math.abs(c), e), y + (s > 0 ? ho : ru) * Math.sign(s) * Math.pow(Math.abs(s), e), z); } });
    const n = ringe.length; for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; I.push(a, b, c, b, d, c); }
    // Deckel mit eigenen Punkten (scharfe Kante)
    [[0, 1], [n - 1, -1]].forEach(([r, v]) => { const m = P.length / 3, w = ringe[r]; if (w[2] < 0.002) return; for (let j = 0; j < seg; j++) { const q = (r * seg + j) * 3; P.push(P[q], P[q + 1], P[q + 2]); } P.push(0, w[1], w[0]); for (let j = 0; j < seg; j++) { const a = m + j, b = m + (j + 1) % seg; if (v > 0) I.push(a, m + seg, b); else I.push(a, b, m + seg); } });
    return gitter(P, I);
  }
  const vek = (p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2]));
  function rohr(pkt, r, opt) { const o = opt || {}; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pkt.map(vek), !!o.zu, 'centripetal'), o.laengs || Math.max(4, (pkt.length - 1) * 4), r, o.seg || 7, !!o.zu); }
  function rund(profil, opt) { const o = opt || {}, g = new THREE.LatheGeometry(profil.map((q) => new THREE.Vector2(Math.max(0, q[1]), q[0])), o.seg || 24); g.rotateZ(-Math.PI / 2); return g; }
  function kiste(b, h, l, r, n) {
    n = n || 1; const g = new THREE.BoxGeometry(1, 1, 1, 2 * n + 1, 2 * n + 1, 2 * n + 1), p = g.attributes.position, q = g.attributes.normal, H = [b / 2, h / 2, l / 2], v = new THREE.Vector3(); r = Math.min(r, H[0], H[1], H[2]);
    for (let i = 0; i < p.count; i++) { const d = [], k = []; for (let j = 0; j < 3; j++) { const u = Math.round((p.getComponent(i, j) + 0.5) * (2 * n + 1)); if (u <= n) { k.push(-(H[j] - r)); d.push(-(1 - u / n)); } else { k.push(H[j] - r); d.push((u - n - 1) / n); } }
      v.set(d[0], d[1], d[2]).normalize(); q.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, k[0] + v.x * r, k[1] + v.y * r, k[2] + v.z * r); }
    return g;
  }
  function platte(pkt, d, r, weich, stufen) {
    const s = new THREE.Shape(), v = pkt.map((q) => new THREE.Vector2(q[0], q[1]));
    if (weich) { const c = new THREE.SplineCurve(v.concat([v[0]])).getPoints(pkt.length * 4); c.pop(); s.setFromPoints(c); } else s.setFromPoints(v);
    r = r === undefined ? d * 0.4 : r; const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: r > 0, bevelSize: r, bevelThickness: r, bevelOffset: -r, bevelSegments: stufen || 2, curveSegments: 6 });
    g.translate(0, 0, -(d - 2 * r) / 2); g.rotateY(-Math.PI / 2); return g;
  }
  /** Winkel ab +z (hinten) über +y (oben) nach −z (vorn). opt: r, b (halbe Breite), von, bis, woelb (Rand tiefer als Mitte), spitz (Breite am Ende, Anteil), seg, quer, auf (Ende hebt sich um … m) */
  function bogen(o) {
    const n = o.seg || 14, m = o.quer || 6, P = [], I = [];
    for (let i = 0; i <= n; i++) { const t = i / n, w = o.von + (o.bis - o.von) * t, q = 1 - (1 - (o.spitz === undefined ? 0.7 : o.spitz)) * Math.pow(Math.max(0, (t - 0.45) / 0.55), 2) - (1 - (o.spitzVon === undefined ? 0.85 : o.spitzVon)) * Math.pow(Math.max(0, (0.4 - t) / 0.4), 2), heb = (o.auf || 0) * t * t;
      for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1, r = o.r - (o.woelb === undefined ? 0.04 : o.woelb) * Math.pow(Math.abs(u), 2.4) + heb; P.push(u * o.b * q, r * Math.sin(w), r * Math.cos(w)); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + 1, c = a + m + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    return gitter(P, I);
  }
  R.Form = { haut, rohr, rund, kiste, platte, bogen };
})();
