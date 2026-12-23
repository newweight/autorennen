// ============================================================
// Grafik – Natur (23.12.2026): schöne Pflanzen und Felsen für „Schön“ und „Ultra“ in allen vier Spielen. Normal bleibt unberührt.
//   Bäume bekommen Äste und Blätter aus einer selbst gemalten Blatt-Textur (Karten mit Durchsicht), weiche Rundung im Licht und Wind.
//   Nur die Optik wird getauscht (Geometrie/Material der InstancedMeshes nach Name); Plätze, Größen und Zusammenstöße bleiben.
//   Je Pflanze zwei Fassungen: nah = Blätter, fern = glatte Ballen (undurchsichtig, wenig Dreiecke). bild() schaltet nach Kamera-Abstand um (auch zu zweit).
//   G.Natur.tauschen(sp, stufe, st) / zurueck(st) / bild(sp, st, zeit) – gerufen aus umgebung.js
// ============================================================
(function () {
  const R = window.Rennspiel, G = R && R.Grafik;
  if (!G || typeof THREE === 'undefined') return;
  const NAH = { schoen: 75, ultra: 140 };                  // m Abstand zur Kamera, ab dem die einfache Fassung reicht (je Pflanze)
  function zufall(a) { a >>>= 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const V = (x, y, z) => new THREE.Vector3(x, y, z), PI2 = Math.PI * 2;

  // ---------- Bildtafel: Laub, Tannenzweig, Wedel, Rinde, Fels, Stroh, Weiß ----------
  const N = 1024;
  const FLD = { laub: [0, 0, 512, 512], zweig: [512, 0, 512, 512], wedel: [0, 512, 512, 512], rinde: [520, 520, 240, 240], fels: [776, 520, 240, 240], stroh: [520, 776, 112, 240], ring: [648, 776, 112, 112], weiss: [800, 800, 200, 200] };
  let _tafel = null;
  function tafel(renderer) {
    if (_tafel) return _tafel;
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = zufall(4711);
    const grau = (v, w) => { const k = Math.max(0, Math.min(255, v)); return `rgb(${Math.min(255, k * (w ? 1.06 : 0.97)) | 0},${k | 0},${(k * 0.86) | 0})`; };
    // Laub: viele spitze Blätter, innen dunkler, außen hell
    const blatt = (x, y, l, b, w, v) => { g.save(); g.translate(x, y); g.rotate(w); g.fillStyle = grau(v, r() > 0.6); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(b, l * 0.45, 0, l); g.quadraticCurveTo(-b, l * 0.45, 0, 0); g.fill(); g.strokeStyle = grau(v * 0.72); g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, l * 0.06); g.lineTo(0, l * 0.9); g.stroke(); g.fillStyle = 'rgba(255,255,240,.13)'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(b, l * 0.45, 0, l); g.fill(); g.restore(); };
    for (let i = 0; i < 7; i++) { const w = i / 7 * PI2 + r(); g.strokeStyle = '#5a4a34'; g.lineWidth = 5; g.beginPath(); g.moveTo(256, 256); g.quadraticCurveTo(256 + Math.cos(w) * 90, 256 + Math.sin(w) * 90, 256 + Math.cos(w + 0.3) * 175, 256 + Math.sin(w + 0.3) * 175); g.stroke(); }
    for (let i = 0; i < 330; i++) { const t = i / 330, w = r() * PI2, d = Math.sqrt(r()) * (80 + 118 * Math.min(1, t * 1.3)), x = 256 + Math.cos(w) * d, y = 256 + Math.sin(w) * d; blatt(x, y, 34 + r() * 20, 15 + r() * 7, w - Math.PI / 2 + (r() - 0.5) * 1.9, 118 + t * 95 + r() * 42); }
    // Tannenzweig: Stiel unten Mitte → Spitze oben, Seitenzweige mit Nadeln
    g.save(); g.translate(512, 0); const nadel = (x, y, w, l, v) => { g.strokeStyle = grau(v); g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(w) * l, y + Math.sin(w) * l); g.stroke(); };
    const ast = (x0, y0, w, l, v0) => { const n = Math.max(6, l / 5 | 0); g.strokeStyle = '#6b5236'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(w) * l, y0 + Math.sin(w) * l); g.stroke(); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + Math.cos(w) * l * t, y = y0 + Math.sin(w) * l * t; [-1, 1].forEach((s) => { nadel(x, y, w + s * (0.72 - t * 0.25) + (r() - 0.5) * 0.24, 20 + r() * 11, v0 + t * 62 + r() * 36); }); if (i % 2) nadel(x, y, w + (r() - 0.5) * 0.5, 22, v0 + t * 70 + 30); } };
    for (let i = 0; i < 12; i++) { const t = i / 12, y = 494 - t * 430, l = 40 + (1 - Math.pow(t, 1.5)) * 170; [-1, 1].forEach((s) => ast(256, y, -Math.PI / 2 + s * (1.08 - t * 0.32), Math.min(l, 225), 100)); } ast(256, 500, -Math.PI / 2, 470, 112); g.restore();
    // Wedel (Palme/Farn): Rippe mit langen Fiedern
    g.save(); g.translate(0, 512); for (let i = 0; i < 40; i++) { const t = i / 40, y = 500 - t * 470, l = (0.35 + 0.65 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.86)) * 218; [-1, 1].forEach((s) => { g.save(); g.translate(256, y); g.rotate(s * (1.0 - t * 0.45) + (r() - 0.5) * 0.08); const v = 135 + t * 60 + r() * 40; g.fillStyle = grau(v, r() > 0.7); g.beginPath(); g.moveTo(-5, 0); g.quadraticCurveTo(-12, -l * 0.5, 0, -l); g.quadraticCurveTo(12, -l * 0.5, 5, 0); g.fill(); g.strokeStyle = grau(v * 1.2); g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * 0.9); g.stroke(); g.restore(); }); } g.strokeStyle = '#b9ac7a'; g.lineWidth = 7; g.beginPath(); g.moveTo(256, 510); g.lineTo(256, 40); g.stroke(); g.restore();
    // Rinde, Fels, Stroh, Strohring, Weiß
    const feld = (n, f) => { const [x, y, b, h] = FLD[n]; g.save(); g.beginPath(); g.rect(x - 8, y - 8, b + 16, h + 16); g.clip(); g.translate(x, y); f(b, h); g.restore(); };
    feld('rinde', (b, h) => { g.fillStyle = '#c4bcb0'; g.fillRect(-8, -8, b + 16, h + 16); for (let i = 0; i < 260; i++) { const x = r() * b, y = r() * h - 30, l = 25 + r() * 80; g.strokeStyle = r() > 0.45 ? `rgba(50,40,32,${0.2 + r() * 0.4})` : `rgba(255,250,240,${0.15 + r() * 0.3})`; g.lineWidth = 1.5 + r() * 4; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 7 - r() * 14, y + l * 0.3, x + 7 - r() * 14, y + l * 0.6, x + 4 - r() * 8, y + l); g.stroke(); } });
    feld('fels', (b, h) => { g.fillStyle = '#d6d2cc'; g.fillRect(-8, -8, b + 16, h + 16); for (let i = 0; i < 1500; i++) { const v = r() > 0.5; g.fillStyle = v ? `rgba(255,255,250,${r() * 0.3})` : `rgba(60,55,50,${r() * 0.26})`; const s = 1 + r() * r() * 12; g.beginPath(); g.ellipse(r() * b, r() * h, s, s * (0.4 + r() * 0.6), r() * 3, 0, 7); g.fill(); } for (let i = 0; i < 16; i++) { g.strokeStyle = 'rgba(50,45,42,.4)'; g.lineWidth = 1 + r() * 2; let x = r() * b, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += (r() - 0.3) * 40; g.lineTo(x, y); } g.stroke(); } });
    feld('stroh', (b, h) => { g.fillStyle = '#cfc6b0'; g.fillRect(-8, -8, b + 16, h + 16); for (let i = 0; i < 900; i++) { const v = r(); g.strokeStyle = v > 0.5 ? `rgba(255,250,225,${0.2 + r() * 0.5})` : `rgba(110,84,40,${0.2 + r() * 0.4})`; g.lineWidth = 1 + r() * 1.6; const x = r() * b, y = r() * h, l = 10 + r() * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 7, y + l); g.stroke(); } });
    feld('ring', (b, h) => { g.fillStyle = '#cbbf9f'; g.fillRect(-8, -8, b + 16, h + 16); g.translate(b / 2, h / 2); for (let i = 0; i < 26; i++) { g.strokeStyle = i % 2 ? 'rgba(110,84,40,.5)' : 'rgba(255,250,225,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 2 + i * 2.6, r() * 6, r() * 6 + 5); g.stroke(); } });
    feld('weiss', (b, h) => { g.fillStyle = '#fff'; g.fillRect(-8, -8, b + 16, h + 16); });
    // durchsichtige Stellen mit mittlerem Grün-Grau füllen (sonst dunkle Ränder in der Ferne)
    const d = g.getImageData(0, 0, N, N), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 8) { a[i] = 165; a[i + 1] = 172; a[i + 2] = 145; a[i + 3] = 0; }
    const t = new THREE.DataTexture(new Uint8Array(a.buffer), N, N, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = renderer && renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4; t.needsUpdate = true;
    return (_tafel = t);
  }

  // ---------- Sammler: Position, Normale, Farbe, UV, Wind ----------
  function sammler() {
    const P = [], Nn = [], C = [], U = [], W = [];
    const eck = (p, n, c, u, v, w) => { P.push(p.x, p.y, p.z); Nn.push(n.x, n.y, n.z); C.push(c[0], c[1], c[2]); U.push(u, v); W.push(w); };
    const S = {
      /** Viereck a b c d (gegen den Uhrzeigersinn), Normalen je Ecke oder eine, Ausschnitt [u0,v0,u1,v1] des Feldes. */
      viereck(a, b, c, d, n, farbe, feld, aus, wind) { const F = FLD[feld], q = aus || [0, 0, 1, 1], uv = (x, y) => [(F[0] + 3 + (F[2] - 6) * x) / N, (F[1] + 3 + (F[3] - 6) * y) / N], nn = Array.isArray(n) ? n : [n, n, n, n], cc = Array.isArray(farbe[0]) ? farbe : [farbe, farbe, farbe, farbe], e = [[a, uv(q[0], q[3])], [b, uv(q[2], q[3])], [c, uv(q[2], q[1])], [d, uv(q[0], q[1])]], ww = Array.isArray(wind) ? wind : [wind, wind, wind, wind]; [0, 1, 2, 0, 2, 3].forEach((i) => eck(e[i][0], nn[i], cc[i], e[i][1][0], e[i][1][1], ww[i] || 0)); },
      /** Fertige Geometrie anhängen; fn(x,y,z,nx,ny,nz) → [r,g,b]; Feld für die Oberfläche (Zylinder-UV oder Kasten-UV). */
      netz(g, fn, feld, kachel) { const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, uv = q.attributes.uv, F = FLD[feld || 'weiss'], k = kachel || 0.25, a = V(), b = V(); const drei = (x) => { x = Math.abs(x % 2); return x > 1 ? 2 - x : x; };
        for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(n, i); let u, v; if (feld === 'fels') { const j = i - i % 3, m = V().fromBufferAttribute(n, j), ax = Math.abs(m.x), ay = Math.abs(m.y), az = Math.abs(m.z); [u, v] = ay > ax && ay > az ? [a.x, a.z] : ax > az ? [a.z, a.y] : [a.x, a.y]; u = drei(u * k + 9); v = drei(v * k + 9); } else if (uv) { u = drei(uv.getX(i) * (feld === 'rinde' ? 2 : 1)); v = drei(uv.getY(i) * 1); } else u = v = 0.5; eck(a, b, fn(a.x, a.y, a.z, b.x, b.y, b.z), (F[0] + 3 + (F[2] - 6) * u) / N, (F[1] + 3 + (F[3] - 6) * v) / N, 0); }
        g.dispose(); if (q !== g) q.dispose(); },
      geo() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', P, 3); f('normal', Nn, 3); f('color', C, 3); f('uv', U, 2); f('aWind', W, 1); g.computeBoundingSphere(); g.computeBoundingBox(); return g; },
    };
    return S;
  }
  const mal = (c, f) => [c[0] * f, c[1] * f, c[2] * f], RINDE = [0.36, 0.25, 0.165];
  const stab = (a, b, r0, r1, seg) => { const g = new THREE.CylinderGeometry(r1, r0, 1, seg || 7, 1, true), d = V().subVectors(b, a), l = d.length(); g.translate(0, 0.5, 0); g.scale(1, l, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); return g; };
  const weich = (r, det, sy, un, sd) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, n = g.attributes.normal, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const f = 1 + (un || 0) * (Math.sin(v.x * 5 + sd) * Math.sin(v.y * 4 + sd * 2) + 0.6 * Math.sin(v.z * 7 + sd * 3 + v.x * 3)); n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, v.x * r * f, v.y * r * f * (sy || 1), v.z * r * f); } return g; };

  /** Laubkrone: Ballen [[x,y,z,r],…]; Karten auf der Oberfläche jedes Ballens, dunkler Kern innen. karten = 0 → nur glatte Ballen (fern). */
  function krone(S, B, farbe, karten, sd, mitte, wind, gross) {
    const r = zufall(sd), y0 = Math.min(...B.map((b) => b[1] - b[3])), y1 = Math.max(...B.map((b) => b[1] + b[3])), hell = (y, q) => 0.72 + 0.72 * Math.max(0, Math.min(1, (y - y0) / (y1 - y0))) + (q || 0), up = V(0, 1, 0);
    B.forEach((b, bi) => {
      const ton = 0.9 + r() * 0.24, gelb = 1 + (r() - 0.35) * 0.2, f = [farbe[0] * ton * gelb, farbe[1] * ton, farbe[2] * ton], z = V(b[0], b[1], b[2]);
      const g = weich(b[3] * (karten ? 0.78 : 0.98), karten ? 0 : 1, 0.92, karten ? 0 : 0.07, bi + sd); g.translate(b[0], b[1], b[2]);
      if (!karten) { const n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < n.count; i++) { const v = V().fromBufferAttribute(p, i).sub(mitte).normalize().multiplyScalar(0.55).add(V().fromBufferAttribute(n, i).multiplyScalar(0.6)).add(V(0, 0.35, 0)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
      S.netz(g, (x, y, zz, nx, ny) => mal(f, hell(y) * (karten ? 0.5 : 0.82 + ny * 0.1)), 'weiss');
      for (let i = 0; i < karten; i++) {
        const h = 1 - 2 * (i + 0.5) / karten, q = Math.sqrt(1 - h * h), w = i * 2.39996 + bi, d = V(Math.cos(w) * q, h, Math.sin(w) * q); if (h < -0.75) continue;
        const p = z.clone().addScaledVector(d, b[3] * (0.8 + r() * 0.16)), n = d.clone().add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.75)).normalize(), t = V().crossVectors(n, Math.abs(n.y) > 0.9 ? V(1, 0, 0) : up).normalize().applyAxisAngle(n, r() * PI2), u = V().crossVectors(n, t), s = b[3] * (gross || 0.62) * (0.85 + r() * 0.35);
        const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => p.clone().addScaledVector(t, x * s).addScaledVector(u, y * s)), nn = e.map((k) => k.clone().sub(mitte).normalize().multiplyScalar(0.7).addScaledVector(d, 0.35).add(V(0, 0.42, 0)).normalize()), v = 0.92 + r() * 0.22;
        S.viereck(e[0], e[1], e[2], e[3], nn, e.map((k) => mal(f, hell(k.y, 0.1) * v)), 'laub', null, wind);
      }
    });
  }
  function stammUndAeste(S, h, r0, r1, aeste, farbe, seg) { const c = farbe || RINDE; const g = stab(V(0, -0.3, 0), V(0.05, h, 0), r0, r1, seg || 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.3) { p.setX(i, p.getX(i) * 1.45); p.setZ(i, p.getZ(i) * 1.45); } S.netz(g, (x, y) => mal(c, 0.75 + 0.5 * Math.min(1, y / h)), 'rinde'); aeste.forEach(([a, b, q]) => S.netz(stab(V(...a), V(...b), q, q * 0.45, 5), () => c, 'rinde')); }

  const LAUB = [[0, 4.5, 0, 1.95], [1.35, 5.2, 0.5, 1.4], [-1.35, 4.9, -0.6, 1.42], [0.2, 6.1, -0.3, 1.4], [0.35, 4.3, 1.45, 1.25], [-0.75, 4.3, -1.35, 1.2], [1.25, 4.5, -1.2, 1.15], [-1.0, 5.5, 0.9, 1.15]];
  const BAU = {
    laub(f, P, fern, sd) { const S = sammler(), B = LAUB.slice(0, fern ? 5 : P.laub); stammUndAeste(S, 3.9, 0.36, 0.2, fern ? [] : [[[0.03, 2.5, 0], [1.2, 4.6, 0.5], 0.13], [[0.03, 2.7, 0], [-1.2, 4.5, -0.6], 0.12], [[0.04, 3.1, 0], [0.4, 4.6, 1.2], 0.1]], null, fern ? 5 : 8); krone(S, B, f, fern ? 0 : P.karten, sd || 5, V(0, 4.6, 0), 1); return S.geo(); },
    /** Krone der einfachen „Baeume“ in Einheitsgröße (der Stamm ist dort ein eigenes Mesh). */
    laubkrone(f, P, fern) { const S = sammler(), B = [[0, -0.05, 0, 0.72], [0.48, 0.22, 0.15, 0.5], [-0.5, 0.08, -0.2, 0.52], [0.08, 0.5, -0.12, 0.5], [0.12, -0.08, 0.5, 0.47], [-0.25, 0.28, 0.45, 0.42], [0.42, -0.02, -0.48, 0.43], [-0.2, 0.1, -0.6, 0.38]].slice(0, fern ? 5 : P.laub); krone(S, B, f, fern ? 0 : P.karten, 9, V(0, 0, 0), 0.3); return S.geo(); },
    busch(f, P, fern) { const S = sammler(), B = [[0, 0.15, 0, 0.66], [0.5, 0.05, 0.2, 0.5], [-0.48, 0.08, -0.15, 0.52], [0.05, 0.0, -0.52, 0.45], [-0.1, 0.02, 0.52, 0.45]].slice(0, fern ? 3 : 5); krone(S, B, f, fern ? 0 : 9, 21, V(0, -0.2, 0), 0.12, 0.72); return S.geo(); },
    /** Tanne/Fichte: hängende Zweige in Lagen, dunkler Kern. h0 = Höhe der untersten Lage, h = Höhe, r = Radius. */
    tanne(f, P, fern, sd, mass) {
      const M = mass || { h0: 1.1, h: 7.4, r: 2.15, stamm: true }, S = sammler(), r = zufall(sd || 31), n = fern ? 5 : P.lagen, H = M.h - M.h0, up = V(0, 1, 0);
      if (M.stamm) stammUndAeste(S, M.h * 0.9, 0.3, 0.05, [], null, fern ? 5 : 7);
      const kegel = (y, h, q, seg, k, ung) => { const g = new THREE.ConeGeometry(q, h, seg, 1, true), p = g.attributes.position; if (ung) for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const z = i % 2 ? 0.8 : 1.08; p.setX(i, p.getX(i) * z); p.setZ(i, p.getZ(i) * z); } g.translate(0, y + h / 2, 0); const no = g.attributes.normal; for (let i = 0; i < no.count; i++) { const v = V().fromBufferAttribute(no, i).add(V(0, 0.45, 0)).normalize(); no.setXYZ(i, v.x, v.y, v.z); } S.netz(g, (x, yy) => mal(f, k * (0.62 + 0.6 * (yy - M.h0) / H)), 'weiss'); };
      if (fern) { for (let i = 0; i < n; i++) { const t = i / n; kegel(M.h0 + t * H, H / n * 1.75, M.r * (1 - t * 0.82), 10, 1.15, true); } return S.geo(); }
      kegel(M.h0 + 0.1 * H, H * 0.86, M.r * 0.5, 7, 0.62);
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), y = M.h0 + (0.07 + t * 0.86) * H, l = M.r * (1.06 - t * 0.86), k = Math.max(4, Math.round((P.zweige) * (1 - t * 0.45))), dreh = r() * 6;
        for (let j = 0; j < k; j++) {
          const w = dreh + (j + (r() - 0.5) * 0.35) / k * PI2, d = V(Math.cos(w), 0, Math.sin(w)), q = V(-Math.sin(w), 0, Math.cos(w)), L = l * (0.86 + r() * 0.24), fall = L * (0.34 - t * 0.2), br = L * 0.52, a = V(0, y, 0).addScaledVector(d, L * 0.02), b = V(0, y - fall, 0).addScaledVector(d, L), na = d.clone().multiplyScalar(0.55).add(up).normalize(), v = 0.88 + r() * 0.26;
          const hell = (yy, s) => mal(f, (0.95 + 0.75 * (yy - M.h0) / H) * v * s); [-1, 1].forEach((s) => { const a2 = a.clone().addScaledVector(q, s * br).add(V(0, -br * 0.42, 0)), b2 = b.clone().addScaledVector(q, s * br).add(V(0, -br * 0.42, 0)), nn = na.clone().addScaledVector(q, s * 0.45).normalize(), nb = d.clone().multiplyScalar(0.8).add(V(0, 0.62, 0)).addScaledVector(q, s * 0.3).normalize(); S.viereck(a, a2, b2, b, [na, nn, nb, nb], [hell(y, 0.7), hell(y, 0.85), hell(y, 1.28), hell(y, 1.3)], 'zweig', [0.5, 0.02, s > 0 ? 1 : 0, 0.98], [0, 0.35 * M.r, M.r * 0.5, M.r * 0.5]); });
        }
      }
      kegel(M.h0 + H * 0.86, H * 0.16, M.r * 0.1, 5, 1.15);
      return S.geo();
    },
    tannkrone(f, P, fern) { return BAU.tanne(f, P, fern, 37, { h0: 0.0, h: 1.04, r: 1.0 }); },
    palme(f, P, fern) {
      const S = sammler(), r = zufall(8), T = []; let x = 0, y = -0.2, w = 0; for (let i = 0; i <= 7; i++) { T.push(V(x, y, 0)); x += Math.sin(w) * 1.22; y += Math.cos(w) * 1.22; w += 0.062; } const k = T[7];
      for (let i = 0; i < 7; i++) S.netz(stab(T[i], T[i + 1].clone().add(V(0, 0.03, 0)), 0.34 - i * 0.022, 0.29 - i * 0.022, fern ? 5 : 8), (px, py) => mal([0.5, 0.37, 0.23], 0.75 + ((py * 3.3) % 1) * 0.4), 'rinde');
      const wedel = (d, l, steig, br, v) => { const n = fern ? 2 : 4, q = V(-d.z, 0, d.x), pt = []; for (let i = 0; i <= n; i++) { const t = i / n; pt.push(k.clone().addScaledVector(d, l * t * (1 - 0.14 * t)).add(V(0, l * (steig * t - (0.42 + steig * 0.75) * t * t * 1.15), 0))); } for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; [-1, 1].forEach((s) => { const a = pt[i], b = pt[i + 1], a2 = a.clone().addScaledVector(q, s * br).add(V(0, -br * 0.4, 0)), b2 = b.clone().addScaledVector(q, s * br).add(V(0, -br * 0.4, 0)), nn = V(0, 1, 0).addScaledVector(d, 0.25 + t0 * 0.5).addScaledVector(q, s * 0.35).normalize(); S.viereck(a, a2, b2, b, nn, mal(f, v * (0.85 + t1 * 0.3)), 'wedel', [0.5, 1 - t1 * 0.98 - 0.01, s > 0 ? 1 : 0, 1 - t0 * 0.98 - 0.01], [t0 * 0.9, t0 * 0.9, t1 * 0.9, t1 * 0.9]); }); } };
      const n = fern ? 7 : 13; for (let i = 0; i < n; i++) { const a = i * 2.39996, st = 0.75 - (i / n) * 0.85; wedel(V(Math.cos(a), 0, Math.sin(a)), 4.0 + r() * 0.8, st, 0.78, 0.8 + (1 - i / n) * 0.42); }
      if (!fern) for (let i = 0; i < 5; i++) { const g = weich(0.2, 1, 1.15, 0, 1); g.translate(k.x + Math.cos(i * 1.26) * 0.3, k.y - 0.28, Math.sin(i * 1.26) * 0.3); S.netz(g, (a, b, c, nx, ny) => mal([0.3, 0.2, 0.09], 0.8 + ny * 0.4), 'weiss'); } return S.geo();
    },
    /** Farn in Einheitsgröße (Original: Ikosaeder, r = 1): überhängende Wedel. */
    farn(f, P, fern) { const S = sammler(), r = zufall(77), n = fern ? 6 : 11; for (let i = 0; i < n; i++) { const a = i * 2.39996, d = V(Math.cos(a), 0, Math.sin(a)), q = V(-d.z, 0, d.x), l = 0.95 + r() * 0.35, hh = 0.75 + (i % 3) * 0.22, seg = fern ? 2 : 3, pt = []; for (let k = 0; k <= seg; k++) { const t = k / seg; pt.push(V(0, -0.35, 0).addScaledVector(d, l * t).add(V(0, hh * Math.sin(t * 2.3) * 1.25, 0))); } for (let k = 0; k < seg; k++) { const t0 = k / seg, t1 = (k + 1) / seg; [-1, 1].forEach((s) => { const br = 0.3, a0 = pt[k], b0 = pt[k + 1]; S.viereck(a0, a0.clone().addScaledVector(q, s * br).add(V(0, -0.08, 0)), b0.clone().addScaledVector(q, s * br).add(V(0, -0.08, 0)), b0, V(0, 1, 0).addScaledVector(d, 0.45).normalize(), [mal(f, 0.6 + t0 * 0.6), mal(f, 0.65 + t0 * 0.6), mal(f, 0.7 + t1 * 0.65), mal(f, 0.65 + t1 * 0.65)], 'wedel', [0.5, 1 - t1 * 0.98, s > 0 ? 1 : 0, 1 - t0 * 0.98], [t0 * 0.1, t0 * 0.1, t1 * 0.1, t1 * 0.1]); }); } } return S.geo(); },
    fels(f, P, fern, sd) {
      const S = sammler(), g = new THREE.IcosahedronGeometry(1, fern ? 1 : 3), p = g.attributes.position, v = V(), E = []; const r = zufall(sd || 3); for (let i = 0; i < 15; i++) { const d = V(r() - 0.5, (r() - 0.45) * 0.9, r() - 0.5).normalize(); E.push([d, 0.7 + r() * 0.24]); }
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let l = 1.12; E.forEach(([d, h]) => { const c = v.dot(d); if (c > 0.05) l = Math.min(l, h / c); }); l *= 1 + 0.025 * Math.sin(v.x * 13 + v.y * 9) + 0.02 * Math.sin(v.z * 17 + v.x * 5); p.setXYZ(i, v.x * l, v.y * l, v.z * l); } g.computeVertexNormals();
      S.netz(g, (x, y, z, nx, ny) => { const k = 0.72 + 0.34 * Math.max(0, Math.min(1, (y + 0.7) / 1.5)) + ny * 0.1, m = Math.max(0, ny - 0.55) * 0.5 * (f.moos || 0); return [f[0] * k * (1 - m), f[1] * k * (1 - m * 0.25), f[2] * k * (1 - m)]; }, 'fels', 0.55); return S.geo();
    },
    kaktus(f, P, fern) {
      const S = sammler(), rippen = fern ? 5 : 11, saeule = (pkt, rad) => { const seg = rippen * 2, n = pkt.length, Pp = [], I = []; for (let i = 0; i < n; i++) { const a = pkt[Math.max(0, i - 1)], b = pkt[Math.min(n - 1, i + 1)], d = V().subVectors(b, a).normalize(), u = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), s = V().crossVectors(d, u).normalize(), t = V().crossVectors(d, s); for (let j = 0; j < seg; j++) { const w = j / seg * PI2, q = rad[i] * (j % 2 ? 0.8 : 1.08), e = pkt[i].clone().addScaledVector(s, Math.cos(w) * q).addScaledVector(t, Math.sin(w) * q); Pp.push(e.x, e.y, e.z); } } for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; I.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setIndex(I); g.computeVertexNormals(); const q = g.toNonIndexed(), Co = [], ix = g.index.array; for (let i = 0; i < ix.length; i++) Co.push(ix[i] % seg % 2 ? 0.62 : 1.18); let z = 0; S.netz(q, (x, y) => mal(f, Co[z++] * (0.8 + 0.05 * y)), 'weiss'); g.dispose(); };
      saeule([V(0, -0.2, 0), V(0, 1.5, 0), V(0, 3.5, 0), V(0, 5.4, 0), V(0, 6.05, 0), V(0, 6.32, 0), V(0, 6.42, 0)], [0.4, 0.44, 0.46, 0.43, 0.34, 0.17, 0.01]);
      saeule([V(0.3, 2.5, 0), V(0.85, 2.52, 0), V(1.2, 2.75, 0), V(1.32, 3.2, 0), V(1.33, 4.2, 0), V(1.33, 4.6, 0), V(1.33, 4.8, 0)], [0.26, 0.27, 0.28, 0.29, 0.28, 0.2, 0.01]); saeule([V(-0.3, 3.3, 0), V(-0.75, 3.33, 0), V(-1.03, 3.55, 0), V(-1.12, 3.95, 0), V(-1.12, 4.7, 0), V(-1.12, 5.0, 0), V(-1.12, 5.12, 0)], [0.23, 0.24, 0.25, 0.26, 0.25, 0.17, 0.01]);
      if (!fern) for (let i = 0; i < 6; i++) { const w = i / 6 * PI2, g = weich(0.1, 1, 0.7, 0, 1); g.translate(Math.cos(w) * 0.16, 6.38, Math.sin(w) * 0.16); S.netz(g, () => [0.95, 0.62, 0.72], 'weiss'); } return S.geo();
    },
    kugelkaktus(f, P, fern) { const S = sammler(), k = (x, y, z, r) => { const n = fern ? 7 : 13, g = new THREE.SphereGeometry(r, n * 2, fern ? 5 : 9), p = g.attributes.position, no = g.attributes.normal; for (let i = 0; i < p.count; i++) { const w = Math.round(((Math.atan2(p.getZ(i), p.getX(i)) / PI2 + 1) % 1) * n * 2) % 2, q = w ? 0.86 : 1.06; p.setXYZ(i, p.getX(i) * q, p.getY(i) * 0.9, p.getZ(i) * q); no.setX(i, no.getX(i) * 0.9); } g.computeVertexNormals(); g.translate(x, y, z); S.netz(g, (a, b, c) => { const d = Math.hypot(a - x, c - z) / (r * Math.sqrt(Math.max(0.05, 1 - Math.pow((b - y) / (r * 0.9), 2)))); return mal(f, d > 0.97 ? 1.3 : 0.72); }, 'weiss'); }; k(0, 0.38, 0, 0.5); k(0.55, 0.22, 0.2, 0.3); for (let i = 0; i < 6 && !fern; i++) { const g = weich(0.075, 1, 0.8, 0, 1), w = i / 6 * PI2; g.translate(Math.cos(w) * 0.11, 0.84, Math.sin(w) * 0.11); S.netz(g, () => [1, 0.22, 0.45], 'weiss'); } return S.geo(); },
    /** Zuckerwattebaum: geringelter Stiel, flauschige Krone (Farbe je Baum über die Instanz). M = Maße des Originals. */
    zucker(f, P, fern, sd, M) { const S = sammler(), h = M.max.y, r = (M.max.x - M.min.x) / 2, st = h * 0.46; for (let i = 0; i < (fern ? 2 : 8); i++) { const n = fern ? 2 : 8; S.netz(stab(V(0, st * i / n, 0), V(0, st * (i + 1.05) / n, 0), 0.12 * r, 0.115 * r, fern ? 6 : 10), () => (i % 2 ? [1, 0.55, 0.72] : [1, 0.98, 0.97]), 'weiss'); } const c = V(0, h * 0.68, 0), B = [[0, h * 0.62, 0, r * 0.66], [r * 0.42, h * 0.72, r * 0.15, r * 0.47], [-r * 0.42, h * 0.7, -r * 0.12, r * 0.48], [0.04 * r, h * 0.82, -r * 0.1, r * 0.45], [0.1 * r, h * 0.66, r * 0.45, r * 0.42], [-0.12 * r, h * 0.68, -r * 0.46, r * 0.42]]; krone(S, B.slice(0, fern ? 4 : 6), [0.86, 0.84, 0.88], fern ? 0 : P.karten + 2, 41, c, 0.8); return S.geo(); },
    riesenpilz(f, P, fern, sd, M) { const S = sammler(), h = M.max.y, r = (M.max.x - M.min.x) / 2, L = (q, seg) => new THREE.LatheGeometry(q.map((a) => new THREE.Vector2(a[0] * r, a[1] * h)), seg), n = fern ? 12 : 28; S.netz(L([[0, 0], [0.36, 0], [0.3, 0.12], [0.22, 0.35], [0.21, 0.62]], fern ? 8 : 18), (x, y, z) => mal([1, 0.94, 0.85], (0.7 + 0.42 * y / h) * (0.96 + 0.05 * Math.sin(Math.atan2(z, x) * 9))), 'weiss'); if (!fern) S.netz(L([[0.2, 0.56], [0.36, 0.5], [0.38, 0.47], [0.24, 0.52]], 18), () => [1, 0.97, 0.9], 'weiss'); S.netz(L([[0.18, 0.62], [0.6, 0.56], [0.96, 0.54]], n), (x, y, z) => mal([0.98, 0.9, 0.8], 0.62 + 0.2 * ((Math.atan2(z, x) * 14 / 3.1416) % 1 > 0.5 ? 1 : 0)), 'weiss'); S.netz(L([[0.96, 0.54], [1.0, 0.575], [0.97, 0.66], [0.83, 0.8], [0.58, 0.92], [0.3, 0.98], [0, 1]], n), (x, y) => mal(f, 0.72 + 0.62 * (y / h - 0.54)), 'weiss'); for (let i = 0; i < (fern ? 6 : 17); i++) { const t = i < 5 ? 0.33 : i < 11 ? 0.66 : 0.88, w = i * 2.39996, q = V(Math.cos(w) * Math.sin(t * 1.5), Math.cos(t * 1.5), Math.sin(w) * Math.sin(t * 1.5)), g = weich(r * (0.07 + (i % 3) * 0.022), 1, 0.5, 0, 1); g.translate(q.x * r * 1.0, h * (0.555 + q.y * 0.445), q.z * r * 1.0); S.netz(g, () => [1, 1, 0.97], 'weiss'); } return S.geo(); },
    heu() { const S = sammler(), g = new THREE.CylinderGeometry(0.75, 0.75, 1.2, 28, 1, true); g.rotateZ(Math.PI / 2); S.netz(g, (x, y) => mal([0.86, 0.66, 0.27], 0.85 + y * 0.25), 'stroh'); [-1, 1].forEach((s) => { const c = new THREE.CircleGeometry(0.75, 28); c.rotateY(s * Math.PI / 2); c.translate(s * 0.6, 0, 0); S.netz(c, () => [0.84, 0.66, 0.3], 'ring'); }); [-0.32, 0, 0.32].forEach((x) => { const t = new THREE.TorusGeometry(0.752, 0.012, 4, 26); t.rotateY(Math.PI / 2); t.translate(x, 0, 0); S.netz(t, () => [0.5, 0.36, 0.16], 'weiss'); }); return S.geo(); },
    stumpf() { const S = sammler(), g = new THREE.CylinderGeometry(0.44, 0.52, 0.6, 14, 2, true), p = g.attributes.position; g.translate(0, 0.27, 0); for (let i = 0; i < p.count; i++) { const w = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.06 * Math.sin(w * 5) + (p.getY(i) < 0.1 ? 0.28 + 0.24 * Math.sin(w * 4 + 1) : 0); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); S.netz(g, (x, y) => mal([0.36, 0.25, 0.16], 0.7 + y * 0.6), 'rinde'); const c = new THREE.CircleGeometry(0.46, 14); c.rotateX(-Math.PI / 2); c.translate(0, 0.57, 0); S.netz(c, () => [0.86, 0.66, 0.4], 'ring'); return S.geo(); },
    pilz() { const S = sammler(), st = new THREE.LatheGeometry([[0.0, 0], [0.17, 0], [0.15, 0.1], [0.1, 0.3], [0.1, 0.5]].map((q) => new THREE.Vector2(q[0], q[1])), 12); S.netz(st, (x, y) => mal([0.95, 0.9, 0.8], 0.75 + y * 0.5), 'weiss'); const ring = new THREE.ConeGeometry(0.17, 0.08, 12, 1, true); ring.translate(0, 0.37, 0); S.netz(ring, () => [0.97, 0.94, 0.86], 'weiss'); const hut = new THREE.LatheGeometry([[0.08, 0.46], [0.3, 0.43], [0.43, 0.43], [0.44, 0.48], [0.38, 0.6], [0.26, 0.72], [0.12, 0.78], [0, 0.79]].map((q) => new THREE.Vector2(q[0], q[1])), 20); S.netz(hut, (x, y) => (y < 0.44 ? [0.92, 0.86, 0.74] : mal([0.8, 0.07, 0.05], 0.7 + (y - 0.4) * 1.1)), 'weiss'); for (let i = 0; i < 12; i++) { const h = i < 4 ? 0.3 : 0.72, w = i * 2.39996, r = 0.44 * Math.sin(h * 1.45), y = 0.44 + 0.35 * Math.cos(h * 1.45), g = weich(0.045 + (i % 3) * 0.012, 1, 0.45, 0, 1); g.translate(Math.cos(w) * r, y + 0.012, Math.sin(w) * r); S.netz(g, () => [1, 0.97, 0.92], 'weiss'); } return S.geo(); },
  };

  // ---------- Material (eines je Grundfarbe) mit Wind ----------
  function material(st, orig, tex) {
    const hex = orig && !orig.vertexColors ? orig.color.getHex() : 0xffffff, k = 'm' + hex; if (st.natMat[k]) return st.natMat[k];
    const m = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, color: 0xffffff });
    // Karten von hinten nicht verdunkeln: die weiche Normale gilt für beide Seiten
    m.onBeforeCompile = (sh) => { sh.uniforms.uT = st.natT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;\nattribute float aWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nif (aWind > 0.0) { vec4 nw = instanceMatrix * vec4(position, 1.0); float ph = nw.x * 0.31 + nw.z * 0.23; transformed.x += aWind * (sin(uT * 1.3 + ph) * 0.045 + sin(uT * 3.7 + nw.y * 1.9 + ph * 3.0) * 0.022); transformed.z += aWind * (cos(uT * 1.1 + ph * 1.3) * 0.035 + sin(uT * 4.3 + nw.x * 2.3) * 0.018); transformed.y += aWind * sin(uT * 2.9 + nw.z * 1.7 + ph) * 0.015; }\n#endif');
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;'); };
    m.customProgramCacheKey = () => 'natur1'; return (st.natMat[k] = m);
  }

  /** Mittlere Farbe der Krone (für Jahreszeiten und Themen): Punkte in der oberen Hälfte der Original-Geometrie. */
  function mittel(g, ab) { const c = g.attributes.color, p = g.attributes.position; if (!c) return null; g.boundingBox || g.computeBoundingBox(); const y = g.boundingBox.min.y + (g.boundingBox.max.y - g.boundingBox.min.y) * ab; let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < c.count; i++) if (p.getY(i) > y) { r += c.getX(i); gg += c.getY(i); b += c.getZ(i); n++; } return n ? [r / n, gg / n, b / n] : null; }
  /** Kräftigste Farbe einer Geometrie (z. B. Pilzhut trotz weißer Punkte). */
  function satt(g) { const c = g.attributes.color; let b = [0.8, 0.1, 0.1], best = -1; for (let i = 0; i < c.count; i += 3) { const r = c.getX(i), q = c.getY(i), l = c.getZ(i), s = Math.max(r, q, l) - Math.min(r, q, l); if (s > best) { best = s; b = [r, q, l]; } } return b; }
  const linear = (m) => [m.color.r, m.color.g, m.color.b];

  /** Zu welcher Bauart gehört dieses Mesh? → { art, farbe } */
  function bestimmen(o) {
    const n = o.name, g = o.geometry, c = g.attributes.color, m = o.material, H = 1.5;
    if (n === 'Tannen' && c) return { art: 'tanne', f: mal(mittel(g, 0.35), H) };
    if ((n === 'Laubbaeume') && c) return { art: 'laub', f: mal(mittel(g, 0.55), g.userData.jzNeutral ? 1.0 : H) };
    if (n === 'Baeume' && g.type === 'IcosahedronGeometry') return { art: 'laubkrone', f: mal(linear(m), H) };
    if (n === 'Baeume' && g.type === 'ConeGeometry') return { art: 'tannkrone', f: mal(linear(m), H * 1.15) };
    if (n === 'Palmen' && c) return { art: 'palme', f: mal(mittel(g, 0.93) || [0.1, 0.35, 0.08], 1.7) };
    if ((n === 'Buesche' || n === 'Gestruepp') && g.type === 'IcosahedronGeometry') return { art: 'busch', f: mal(linear(m), H * 1.05) };
    if (n === 'Farne' && g.type === 'IcosahedronGeometry') return { art: 'farn', f: mal(linear(m), 1.9) };
    if (n === 'Felsen' && g.type === 'DodecahedronGeometry') { const f = mal(linear(m), 1.25); f.moos = linear(m)[0] > 0.4 && linear(m)[2] < 0.3 ? 0 : 1; return { art: 'fels', f }; }
    if (n === 'Kakteen' && c) return { art: 'kaktus', f: mal(mittel(g, 0.3), 1.25) };
    if ((n === 'MondFelsen' || n === 'OzeanFelsen') ) return { art: 'fels', f: mal((c && mittel(g, 0)) || linear(m), 1.1) };
    if (n === 'Zuckerbaeume' && c) { g.computeBoundingBox(); return { art: 'zucker', f: [1, 1, 1], M: g.boundingBox.clone() }; }
    if (n === 'Riesenpilze' && c) { g.computeBoundingBox(); return { art: 'riesenpilz', f: mal(satt(g), 1.05), M: g.boundingBox.clone() }; }
    if (n === 'Kugelkakteen' && c) return { art: 'kugelkaktus', f: mal(mittel(g, 0.1), 1.2) };
    if (n === 'Heuballen') return { art: 'heu', f: [1, 1, 1], ein: true }; if (n === 'Baumstuempfe') return { art: 'stumpf', f: [1, 1, 1], ein: true }; if (n === 'Pilze' && c) return { art: 'pilz', f: [1, 1, 1], ein: true };
    return null;
  }
  const P = { schoen: { laub: 6, karten: 11, lagen: 9, zweige: 7 }, ultra: { laub: 8, karten: 15, lagen: 12, zweige: 9 } };

  /** Fern-Fassung in den vorhandenen Meshes (mit Sichtkegel-Auswahl je Region); Pflanzen in Kameranähe wandern in EIN Nah-Mesh je Bauart. */
  function tauschen(sp, stufe, st) {
    st.natMat = {}; st.natT = { value: 0 }; st.natGeo = {}; st.natur = []; st.natNah = {}; const tex = tafel(sp.renderer), pp = P[stufe], liste = [], m4 = new THREE.Matrix4(), v = V();
    try { huegel(sp, st); } catch (e) { console.warn('Natur Hügel:', e); }
    try { zusatz(sp, stufe, st); } catch (e) { console.warn('Natur Zusatz:', e); }
    sp.szene.traverse((o) => { if (o.isInstancedMesh && o.geometry && !o.userData.nat && o.count) { const b = bestimmen(o); if (b && b.f) liste.push([o, b]); } });
    liste.forEach(([o, b]) => {
      const k = b.art + b.f.map((x) => x.toFixed(3)).join(), hole = (fern) => { const s = k + (fern ? 'F' : 'N'); return st.natGeo[s] || (st.natGeo[s] = BAU[b.art](b.f, pp, fern, undefined, b.M)); }, mat = material(st, null, tex), wirft = b.art !== 'busch' && b.art !== 'farn' && b.art !== 'pilz';
      o.userData.nat = { geo: o.geometry, mat: o.material, cast: o.castShadow }; o.material = mat; o.castShadow = wirft;
      if (b.ein) { o.geometry = hole(false); o.computeBoundingSphere(); st.natur.push({ o }); return; }
      o.geometry = hole(true); o.computeBoundingSphere(); o.updateMatrixWorld(true);
      const n = o.count, basis = o.instanceMatrix.array.slice(0, n * 16), x = new Float32Array(n), z = new Float32Array(n), y = new Float32Array(n);
      for (let q = 0; q < n; q++) { m4.fromArray(basis, q * 16); v.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld); x[q] = v.x; y[q] = v.y; z[q] = v.z; }
      const nk = k + o.parent.id; let N0 = st.natNah[nk]; if (!N0) N0 = st.natNah[nk] = { geo: hole(false), mat, eltern: o.parent, liste: [], mesh: null, wirft, neu: false };
      const e = { o, basis, x, y, z, nah: new Uint8Array(n), n, N0 }; N0.liste.push(e); st.natur.push(e);
    });
    // Mittelinsel der Gabelungen: gleiche Plätze, schöne Pflanzen
    st.natInsel = []; sp.szene.traverse((o) => { if (o.name === 'GabeldekoPflanzen' && o.visible && o.userData.plan) st.natInsel.push(o); });
    const FI = { laub: ['laub', [0.075, 0.33, 0.045]], busch: ['busch', [0.05, 0.27, 0.035]], fels: ['fels', Object.assign([0.5, 0.49, 0.46], { moos: 1 })], sandfels: ['fels', [0.62, 0.38, 0.17]], dunkelfels: ['fels', [0.17, 0.15, 0.13]], kaktus: ['kaktus', [0.08, 0.34, 0.08]], kugelkaktus: ['kugelkaktus', [0.1, 0.38, 0.1]], palme: ['palme', [0.12, 0.4, 0.06]], farn: ['farn', [0.08, 0.34, 0.05]] };
    st.natExtra = []; st.natInsel.forEach((o) => { const je = {}; o.userData.plan.forEach((e) => (je[e.art] || (je[e.art] = [])).push(e)); o.visible = false; Object.keys(je).forEach((a) => { const [art, f] = FI[a], k = 'insel' + a, g = st.natGeo[k] || (st.natGeo[k] = BAU[art](f, pp, false)), l = je[a], m = new THREE.InstancedMesh(g, material(st, null, tex), l.length), d = new THREE.Object3D(); l.forEach((e, i) => { d.position.set(e.x, e.y, e.z); d.rotation.set(0, e.w, 0); d.scale.set(e.sx, e.sy, e.sx); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.name = 'NaturInsel'; m.castShadow = art !== 'farn' && art !== 'busch'; m.computeBoundingSphere(); o.parent.add(m); m.updateMatrixWorld(true); st.natExtra.push(m); }); });
    Object.values(st.natNah).forEach((q) => { const n = Math.min(900, q.liste.reduce((a, e) => a + e.n, 0)), m = q.mesh = new THREE.InstancedMesh(q.geo, q.mat, n); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0; m.name = 'NaturNah'; m.frustumCulled = false; m.castShadow = q.wirft; m.userData.nat = null; q.eltern.add(m); m.updateMatrixWorld(true); });
    st.natNr = 0;
  }
  /** Ferne Hügelketten am Horizont (wandern mit der Kamera, 1 Draw-Call): der Horizont ist keine gerade Linie mehr. */
  function huegel(sp, st) {
    const th = sp.strecke && sp.strecke.daten && sp.strecke.daten.thema, F = { wiese: [0x4f8f3c, 1], wald: [0x2f5a34, 1.1], dino: [0x3f6a3a, 1.5], wueste: [0xc58a55, 0.9] }[th]; if (!F || !sp.szene.fog) return;
    const nebel = sp.szene.fog.color, fern = Math.min(sp.szene.fog.far || 900, 1400), n = 160, P = [], C = [], I = [], c = new THREE.Color(), gr = new THREE.Color(F[0]), kante = th === 'wueste'; gr.multiplyScalar(Math.max(0.06, Math.min(1, (0.2126 * nebel.r + 0.7152 * nebel.g + 0.0722 * nebel.b) * 2.2)));
    [[0.985, 0.052, 0.9, 1], [0.93, 0.036, 0.8, 5], [0.87, 0.02, 0.66, 9]].forEach(([rr, hh, dunst, sd]) => { const b = P.length / 3, R0 = fern * 0.92 * rr; for (let i = 0; i <= n; i++) { const w = i / n * PI2, a = i % n / n * PI2; let h = 0.5 + 0.3 * Math.sin(a * 3 + sd) + 0.22 * Math.sin(a * 7 + sd * 2.3) + 0.13 * Math.sin(a * 13 + sd * 4.1) + 0.06 * Math.sin(a * 29 + sd * 1.7); h = Math.max(0.03, h); if (kante) h = h > 0.62 ? 0.8 + (h - 0.62) * 0.1 : h * 0.35; h *= fern * hh * F[1]; [-fern * 0.03, h * 0.45, h].forEach((y, k) => { P.push(Math.cos(w) * R0, y, Math.sin(w) * R0); c.copy(gr).multiplyScalar(k === 2 ? 1.12 : 0.85).lerp(nebel, Math.min(0.97, dunst + (k ? 0 : 0.14))); C.push(c.r, c.g, c.b); }); if (i < n) for (let k = 0; k < 2; k++) { const e = b + i * 3 + k; I.push(e, e + 1, e + 3, e + 3, e + 1, e + 4); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = st.natHuegel = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, depthWrite: false, toneMapped: false })); m.name = 'NaturHuegel'; m.frustumCulled = false; m.renderOrder = 101; m.onBeforeRender = (r, s, k) => { m.matrixWorld.makeTranslation(k.matrixWorld.elements[12], Math.min(0, k.matrixWorld.elements[13] - 4) , k.matrixWorld.elements[14]); }; sp.szene.add(m);
  }
  /** Wiese/Alpen: zusätzliche Baumgruppen und Büsche HINTER dem Zaun (nur Bild, dort fährt niemand). Tragen Original-Namen und laufen durch denselben Tausch. */
  function zusatz(sp, stufe, st) {
    st.natZus = []; const S = sp.strecke, D = S && S.daten, th = D && D.thema; if (!S || !S.spline || !S.bodenHoehe || !(th === 'wiese' || th === 'alpen') || D.formel1 || S.id === 'mega' || D.id === 'mega' || S.weltWechsel) return;
    const r = zufall(S.spline.laenge * 31 | 0), L = S.spline.laenge, zaun = (S.seitenabstandMax || S.breite / 2 + 8) + 4, viel = (stufe === 'ultra' ? 1.7 : 1) * (th === 'alpen' ? 0.35 : 1), baum = [], busch = [], tanne = [], voll = [];
    sp.szene.traverse((o) => { if (/^Tribuenen-Geruest$|^Wasser$|^Bergsee$|^Kuehe$|^Garage|^Ufo/.test(o.name) && o.geometry) { if (o.isInstancedMesh) { const m = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); voll.push([m.elements[12], m.elements[14], 5]); } } else if (o.name !== 'Tribuenen-Geruest') { const s = new THREE.Box3().setFromObject(o), c = s.getCenter(V()), g = s.getSize(V()); if (Math.max(g.x, g.z) < 90) voll.push([c.x, c.z, Math.max(g.x, g.z) / 2 + 4]); } } });
    (S.tribuenen && S.tribuenen.liste || S.tribuenen && S.tribuenen.length && S.tribuenen || []).forEach((t) => { if (t && Number.isFinite(t.x)) voll.push([t.x, t.z, 30]); });
    const geht = (x, z, rand) => { const n = S.spline.naechster(x, z); return Math.abs(n.seitenabstand) > zaun + rand && !(S.dekoSperre && S.dekoSperre(x, z, n)) && !voll.some((q) => (x - q[0]) * (x - q[0]) + (z - q[1]) * (z - q[1]) < q[2] * q[2]) && !(R.Tribuenen && R.Tribuenen.sperre && R.Tribuenen.sperre(S, x, z, 6)); };
    const n = Math.round(L / 15 * viel); for (let i = 0; i < n; i++) { const s = r() * L, p = S.spline.punktBei(s), sg = r() < 0.5 ? -1 : 1, d = zaun + 4 + r() * r() * 75, cx = p.x + p.nx * d * sg, cz = p.z + p.nz * d * sg, k = 1 + (r() * r() * 6 | 0), nadel = r() < (th === 'alpen' ? 0.8 : 0.25); for (let j = 0; j < k; j++) { const x = cx + (r() - 0.5) * 16, z = cz + (r() - 0.5) * 16; if (geht(x, z, 3)) (nadel ? tanne : baum).push([x, S.bodenHoehe(x, z), z, 0.8 + r() * 0.65]); } for (let j = 0; j < 2 + r() * 4; j++) { const x = cx + (r() - 0.5) * 24, z = cz + (r() - 0.5) * 24; if (geht(x, z, 1)) busch.push([x, S.bodenHoehe(x, z), z, 0.6 + r() * 0.9]); } }
    const dummy = new THREE.Object3D(), f = new THREE.Color(), bauen = (name, geo, mat, l, yo) => { const Z = {}; l.forEach((e) => { const k = Math.round(e[0] / 160) + ',' + Math.round(e[2] / 160); (Z[k] || (Z[k] = [])).push(e); }); Object.values(Z).forEach((q) => { const m = new THREE.InstancedMesh(geo, mat, q.length); q.forEach((e, i) => { dummy.position.set(e[0], e[1] + yo * e[3], e[2]); dummy.rotation.set(0, r() * 6.28, 0); dummy.scale.set(e[3], e[3] * (0.9 + r() * 0.25), e[3]); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, f.setHSL(0.22 + r() * 0.1, 0.45, 0.8 + r() * 0.2)); }); m.name = name; m.computeBoundingSphere(); sp.szene.add(m); m.updateMatrixWorld(true); st.natZus.push(m); }); };
    // Grundfarben von den vorhandenen Bäumen übernehmen (Jahreszeit)
    let lm = null, tm = null, bm = null; sp.szene.traverse((o) => { if (!o.isInstancedMesh || o.userData.nat) return; const t = o.geometry.type; if (o.name === 'Baeume' && t === 'IcosahedronGeometry') lm = o.material.color; else if (o.name === 'Baeume' && t === 'ConeGeometry') tm = o.material.color; else if (o.name === 'Buesche') bm = o.material.color; });
    const farbig = (g, c) => { const n2 = g.attributes.position.count, a = new Float32Array(n2 * 3); for (let i = 0; i < n2; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, lb = lm || new THREE.Color(0x3f7f2a), tb = tm || new THREE.Color(0x2c5a2e), W = new THREE.MeshLambertMaterial();
    bauen('Laubbaeume', farbig(new THREE.BoxGeometry(1, 1, 1), lb), W, baum, 0); bauen('Tannen', farbig(new THREE.BoxGeometry(1, 1, 1), tb), W, tanne, 0); bauen('Buesche', new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: bm || new THREE.Color(0x4d8f30) }), busch, 0.35);
  }
  function zurueck(st) {
    (st.natur || []).forEach(({ o, basis }) => { const e = o.userData.nat; if (!e) return; if (basis) { o.instanceMatrix.array.set(basis); o.instanceMatrix.needsUpdate = true; } o.geometry = e.geo; o.material = e.mat; o.castShadow = e.cast; delete o.userData.nat; o.computeBoundingSphere(); });
    Object.values(st.natNah || {}).forEach((q) => { if (q.mesh.parent) q.mesh.parent.remove(q.mesh); q.mesh.dispose(); });
    if (st.natHuegel) { if (st.natHuegel.parent) st.natHuegel.parent.remove(st.natHuegel); st.natHuegel.geometry.dispose(); st.natHuegel.material.dispose(); st.natHuegel = null; }
    (st.natZus || []).forEach((m) => { if (m.parent) m.parent.remove(m); m.dispose(); }); st.natZus = [];
    (st.natInsel || []).forEach((o) => { o.visible = true; }); (st.natExtra || []).forEach((m) => { if (m.parent) m.parent.remove(m); m.dispose(); }); st.natInsel = []; st.natExtra = [];
    Object.values(st.natGeo || {}).forEach((g) => g.dispose()); Object.values(st.natMat || {}).forEach((m) => m.dispose()); st.natur = []; st.natNah = {};
  }
  const NULL16 = new Float32Array(16), _w = new THREE.Vector3(); NULL16[15] = 1;
  function bild(sp, st, zeit) {
    if (!st.natur || !st.natur.length) return; st.natT.value = zeit % 1000; if ((st.natNr++) % 8 !== 0) return;
    const ks = (sp.kameras && sp.kameras.length ? sp.kameras.map((k) => k.kamera) : [sp.menueKamera]).filter(Boolean).map((k) => _w.setFromMatrixPosition(k.matrixWorld).clone()), W = NAH[st.stufe] || 60, a = W * W, b = (W + 8) * (W + 8);
    st.natur.forEach((e) => {
      if (!e.basis) return; const A = e.o.instanceMatrix.array; let neu = false;
      for (let i = 0; i < e.n; i++) { let d = 1e12; for (let k = 0; k < ks.length; k++) { const dx = e.x[i] - ks[k].x, dy = e.y[i] - ks[k].y, dz = e.z[i] - ks[k].z; d = Math.min(d, dx * dx + dy * dy + dz * dz); } const nah = d < (e.nah[i] ? b : a) ? 1 : 0; if (nah !== e.nah[i]) { e.nah[i] = nah; neu = true; if (nah) A.set(NULL16, i * 16); else A.set(e.basis.subarray(i * 16, i * 16 + 16), i * 16); } }
      if (neu) { e.o.instanceMatrix.needsUpdate = true; e.N0.neu = true; }
    });
    Object.values(st.natNah).forEach((q) => { if (!q.neu) return; q.neu = false; const m = q.mesh, max = m.instanceMatrix.count; let n = 0; q.liste.forEach((e) => { const C = e.o.instanceColor && e.o.instanceColor.array; for (let i = 0; i < e.n && n < max; i++) if (e.nah[i]) { m.instanceMatrix.array.set(e.basis.subarray(i * 16, i * 16 + 16), n * 16); if (C) m.instanceColor.array.set([C[i * 3], C[i * 3 + 1], C[i * 3 + 2]], n * 3); n++; } }); m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
  }
  G.Natur = { material, tauschen, zurueck, bild, BAU, tafel, sammler, FLD };
})();
