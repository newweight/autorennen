// ============================================================
// Jonas LKW-Rennen (L1) – die vier LKW-Modelle (eigene Entwürfe ohne Marke): Kipper, Paketwagen, Milchlaster, Holzlaster.
//   Front = −z, Ursprung = Bodenmitte. karosserie = Lack (Fahrerhaus, färbbar), teile = Rahmen/Glas/Chrom, aufbau = Ladefläche (neigt sich), 6 Räder.
//   userData: kippe (Gruppe für „zwei Räder in der Luft“), wiege (neigt sich in Kurven), glut (Bremsscheiben), auspuff/duesen (Stellen für Rauch und Dampf)
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (window.LKW !== true || !R || !R.Bau) return;
  const L = R.LKW, Bau = R.Bau, S = 0x17191c, GLAS = 0x22303d, CHROM = 0xc6ccd4, GRAU = 0x3a3f47, WEISS = 0xf4f6f8, ROT = 0xc81e1e, ORANGE = 0xff9a1f, RAD = 0.52;
  const cache = {}, memo = (k, fn) => cache[k] || (cache[k] = fn());
  /** Körper aus einem Seitenprofil [[z, y], …] mit gerundeten Kanten, Breite b (x). */
  function profil(b, farbe, pkt, breite, rund, x) {
    const s = new THREE.Shape(); pkt.forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1])));
    const r = rund === undefined ? 0.07 : rund, g = new THREE.ExtrudeGeometry(s, { depth: breite - 2 * r, bevelEnabled: r > 0, bevelSize: r, bevelThickness: r, bevelOffset: -r, bevelSegments: 3 });
    g.translate(0, 0, -(breite - 2 * r) / 2); g.rotateY(-Math.PI / 2); return b.add(g, farbe, x || 0, 0, 0);
  }
  const HAUS = [[-4.2, 0.86], [-4.24, 1.5], [-4.18, 2.0], [-3.92, 2.98], [-3.72, 3.16], [-2.1, 3.2], [-2.02, 3.1], [-2.02, 1.12], [-2.22, 1.12], [-2.42, 1.3], [-3.42, 1.3], [-3.6, 0.86]];
  function haus() {      // nur Lack
    const b = new Bau(); profil(b, 0xffffff, HAUS, 2.46, 0.09);
    profil(b, 0xffffff, [[-3.55, 3.16], [-2.95, 3.62], [-2.15, 3.74], [-2.1, 3.16]], 2.2, 0.08);      // Windabweiser
    b.paar((s) => { b.box(0xffffff, 0.1, 0.62, 1.3, s * 1.2, 0.95, -1.05, 0, 0, 0); b.box(0xffffff, 0.12, 0.1, 1.15, s * 1.21, 1.36, -2.92); });
    return b.geo();
  }
  function teile(kurz) {      // kurz = Sattelzugmaschine
    const b = new Bau(), Z = kurz ? -1.05 : 0;
    // Rahmen, Achsen, Unterfahrschutz
    b.paar((s) => { b.box(S, 0.14, 0.26, 7.6 + Z, s * 0.45, 0.88, 0.2 + Z / 2); }); [-2.92, 1.75 + Z, 3.05 + Z].forEach((z) => b.rohr(GRAU, 0.09, 2.0, 0, RAD, z, 0, 0, Math.PI / 2));
    // Stoßstange, Kühlergrill, Lampen
    profil(b, GRAU, [[-4.34, 0.36], [-4.38, 0.86], [-3.62, 0.86], [-3.55, 0.5], [-3.7, 0.36]], 2.48, 0.06);
    b.box(S, 1.5, 0.62, 0.05, 0, 1.36, -4.25, -0.03); for (let i = 0; i < 5; i++) b.box(CHROM, 1.42, 0.045, 0.07, 0, 1.13 + i * 0.115, -4.27);
    b.box(S, 1.0, 0.2, 0.05, 0, 0.6, -4.39); b.box(WEISS, 0.52, 0.12, 0.05, 0, 0.6, -4.41);
    b.paar((s) => { b.box(S, 0.5, 0.3, 0.08, s * 0.96, 0.72, -4.36); b.box(ORANGE, 0.1, 0.16, 0.1, s * 1.18, 0.98, -4.24); });
    // Scheiben
    const neig = Math.atan2(0.24, 0.94);
    b.box(GLAS, 2.12, 0.84, 0.05, 0, 2.5, -4.07, neig); b.box(S, 2.3, 0.1, 0.42, 0, 3.02, -4.02, 0.25);
    b.paar((s) => { b.box(S, 0.03, 0.03, 0.62, s * 0.5, 2.2, -4.17, neig + Math.PI / 2, 0, s * 0.9); b.box(GLAS, 0.04, 0.72, 0.95, s * 1.225, 2.42, -3.28); b.box(GLAS, 0.04, 0.5, 0.36, s * 1.225, 2.5, -2.48);
      b.box(S, 0.02, 1.62, 0.025, s * 1.236, 2.0, -2.72); b.box(CHROM, 0.05, 0.05, 0.2, s * 1.25, 1.86, -2.86);
      b.box(S, 0.34, 0.05, 0.05, s * 1.34, 2.78, -3.9); b.box(S, 0.12, 0.56, 0.26, s * 1.48, 2.5, -3.94); b.box(0x9fc4e0, 0.09, 0.46, 0.02, s * 1.48, 2.5, -3.8);      // Spiegel
      b.box(S, 0.2, 0.06, 0.5, s * 1.16, 0.62, -2.3); b.box(CHROM, 0.18, 0.04, 0.46, s * 1.17, 0.66, -2.3);
      b.rohr(CHROM, 0.33, 1.25, s * 0.86, 0.72, -1.05, Math.PI / 2, 0, 0, 18); b.rohr(S, 0.34, 0.07, s * 0.86, 0.72, -1.4, Math.PI / 2, 0, 0, 18); b.rohr(S, 0.34, 0.07, s * 0.86, 0.72, -0.7, Math.PI / 2, 0, 0, 18);      // Dieseltanks
      if (!kurz) { b.box(CHROM, 0.05, 0.08, 1.5, s * 1.2, 0.74, 0.45); b.box(CHROM, 0.05, 0.08, 1.5, s * 1.2, 0.5, 0.45); }      // Seitenschutz
      profil(b, S, [[0.98, 0.94], [1.16, 1.16], [3.64, 1.16], [3.82, 0.94], [3.76, 0.94], [3.6, 1.1], [1.2, 1.1], [1.04, 0.94]].map((q) => [q[0] + Z, q[1]]), 0.46, 0, s * 1.0);
      b.box(S, 0.42, 0.42, 0.03, s * 1.0, 0.5, 3.9 + Z); b.box(S, 0.44, 0.24, 0.1, s * 0.9, 0.82, 4.12 + Z); b.box(ORANGE, 0.1, 0.16, 0.12, s * 1.06, 0.82, 4.13 + Z); });
    if (kurz) { b.rohr(0x5b626b, 0.62, 0.1, 0, 1.08, 1.3, 0, 0, 0, 20); b.box(GRAU, 1.5, 0.06, 1.7, 0, 1.0, -0.6); b.rohr(ROT, 0.03, 0.9, -0.25, 1.75, -1.5, 0.9); b.rohr(0xffd23a, 0.03, 0.9, 0.0, 1.75, -1.5, 0.9); b.rohr(0x2f6fd0, 0.03, 0.9, 0.25, 1.75, -1.5, 0.9); }
    b.box(S, 2.4, 0.12, 0.12, 0, 0.5, 4.08 + Z); b.box(WEISS, 0.5, 0.12, 0.03, 0, 0.8, 4.17 + Z);
    // Auspuffrohre hinter dem Fahrerhaus, Dachlampen, Drucklufthörner
    b.paar((s) => { b.rohr(CHROM, 0.085, 2.6, s * 1.06, 2.2, -1.86, 0, 0, 0, 14); b.rohr(CHROM, 0.13, 1.1, s * 1.06, 1.9, -1.86, 0, 0, 0, 14); b.rohr(S, 0.07, 0.06, s * 1.06, 3.52, -1.86, 0, 0, 0, 12); b.kegel(CHROM, 0.1, 0.62, s * 0.86, 3.3, -3.2, -Math.PI / 2, 0, 0, 12); });
    b.box(S, 1.5, 0.05, 0.1, 0, 3.26, -3.74); for (let i = 0; i < 5; i++) b.box(ORANGE, 0.16, 0.1, 0.1, -0.6 + i * 0.3, 3.32, -3.74);
    return b.geo();
  }
  const HOLZ = 0x8a5a2b, SCHNITT = 0xe2b878;
  /** Auflieger, Ursprung = Sattelpunkt, Länge −2,3 … 6,9: Rahmen, Achsen, Stützen (rahmen) und Kasten mit Planen (kasten). */
  function rahmenAnh() {
    const b = new Bau(); b.paar((s) => { b.box(S, 0.14, 0.24, 8.8, s * 0.5, 1.2, 2.35); b.box(GRAU, 0.14, 0.95, 0.14, s * 0.85, 0.72, 1.35); b.box(GRAU, 0.32, 0.06, 0.32, s * 0.85, 0.26, 1.35); b.box(CHROM, 0.05, 0.09, 1.6, s * 1.2, 0.82, 2.7); b.box(CHROM, 0.05, 0.09, 1.6, s * 1.2, 0.56, 2.7);
      profil(b, S, [[3.85, 0.94], [4.03, 1.16], [6.5, 1.16], [6.68, 0.94], [6.62, 0.94], [6.46, 1.1], [4.07, 1.1], [3.91, 0.94]], 0.46, 0, s * 1.0); b.box(S, 0.42, 0.42, 0.03, s * 1.0, 0.5, 6.72); b.box(S, 0.44, 0.24, 0.1, s * 0.9, 0.86, 6.86); b.box(ORANGE, 0.1, 0.16, 0.12, s * 1.1, 0.86, 6.87); });
    [4.6, 5.9].forEach((z) => b.rohr(GRAU, 0.09, 2.0, 0, RAD, z, 0, 0, Math.PI / 2)); b.box(S, 2.4, 0.12, 0.12, 0, 0.5, 6.84); b.box(WEISS, 0.5, 0.12, 0.03, 0, 0.82, 6.9); b.rohr(S, 0.3, 1.1, 0, 0.8, 2.6, Math.PI / 2, 0, 0, 14); return b.geo();
  }
  function kastenAnh(f, f2) {
    const b = new Bau(); profil(b, f2, [[-2.3, 1.32], [-2.3, 3.86], [6.88, 3.86], [6.88, 1.32]], 2.5, 0.05);
    b.paar((s) => { b.box(f, 0.02, 0.62, 9.1, s * 1.258, 1.68, 2.29); b.box(0xffc21a, 0.02, 0.09, 9.1, s * 1.259, 2.06, 2.29); b.box(CHROM, 0.05, 0.1, 9.1, s * 1.25, 1.34, 2.29); b.box(CHROM, 0.06, 0.08, 9.1, s * 1.24, 3.82, 2.29); for (let i = 0; i < 10; i++) { b.box(0xdfe3e8, 0.03, 1.6, 0.05, s * 1.256, 2.94, -1.9 + i * 0.93); b.box(S, 0.03, 0.2, 0.05, s * 1.27, 1.42, -1.9 + i * 0.93); } [-2.0, 0.4, 2.8, 5.2, 6.7].forEach((z) => b.box(ORANGE, 0.03, 0.07, 0.14, s * 1.28, 1.36, z)); b.box(CHROM, 0.05, 2.45, 0.06, s * 1.22, 2.6, 6.9); });
    b.box(CHROM, 0.05, 2.4, 0.05, 0, 2.6, 6.91); [-0.35, 0.35].forEach((x) => { b.rohr(CHROM, 0.025, 2.4, x, 2.6, 6.94); b.box(S, 0.2, 0.05, 0.05, x, 2.0, 6.96); }); b.box(0xd9dde2, 1.7, 0.9, 0.42, 0, 3.1, -2.48); b.box(S, 1.3, 0.5, 0.05, 0, 3.1, -2.7); return b.geo();
  }
  const AUFBAU = {
    'lkw-sattel'(b) { b.box(GRAU, 0.9, 0.5, 0.5, 0, 1.3, -1.7); },
    'lkw-kipper'(b, f) {
      const M = 0x4a5058, K = 0x9a8f80; profil(b, M, [[-1.7, 1.16], [-1.75, 2.5], [3.95, 2.5], [4.2, 1.28], [4.1, 1.16]], 2.5, 0.05);
      b.box(M, 2.5, 0.12, 1.1, 0, 2.62, -2.2, 0.0); b.box(M, 2.5, 0.5, 0.1, 0, 2.6, -1.72);
      b.paar((s) => { for (let i = 0; i < 7; i++) b.box(0x5b626b, 0.09, 1.24, 0.13, s * 1.28, 1.84, -1.45 + i * 0.86); b.box(0x5b626b, 0.12, 0.12, 5.75, s * 1.28, 2.5, 1.1); });
      b.box(0x3a3f47, 2.3, 0.06, 5.4, 0, 1.3, 1.1); b.paar((s) => b.rohr(CHROM, 0.09, 1.3, s * 0.5, 1.7, -1.62)); void f; void K;
    },
    'lkw-koffer'(b, f, f2) {
      profil(b, f2, [[-1.7, 1.16], [-1.7, 3.72], [4.15, 3.72], [4.15, 1.16]], 2.52, 0.05);
      b.paar((s) => { b.box(f, 0.02, 0.5, 5.7, s * 1.268, 1.55, 1.22); b.box(f, 0.02, 0.1, 5.7, s * 1.268, 1.92, 1.22); b.box(CHROM, 0.05, 2.5, 0.06, s * 1.24, 2.44, 4.17); b.box(ORANGE, 0.03, 0.07, 0.14, s * 1.27, 1.24, -1.3); b.box(ORANGE, 0.03, 0.07, 0.14, s * 1.27, 1.24, 1.2); b.box(ORANGE, 0.03, 0.07, 0.14, s * 1.27, 1.24, 3.8); });
      b.box(CHROM, 0.05, 2.45, 0.05, 0, 2.44, 4.18); [-0.35, 0.35].forEach((x) => { b.rohr(CHROM, 0.025, 2.4, x, 2.44, 4.21); b.box(S, 0.2, 0.05, 0.05, x, 1.9, 4.23); }); b.box(0xd9dde2, 1.7, 0.6, 0.55, 0, 3.0, -1.95);
    },
    'lkw-tank'(b, f, f2) {
      const g = new THREE.CapsuleGeometry(1, 4.1, 8, 28); g.rotateX(Math.PI / 2); b.add(g, 0xdfe4ea, 0, 2.24, 1.22, 0, 0, 0, 1.22, 1.02, 0.96);
      [-0.95, 0.5, 1.95, 3.4].forEach((z) => { const t = new THREE.TorusGeometry(1, 0.03, 6, 32); b.add(t, CHROM, 0, 2.24, z, 0, 0, 0, 1.225, 1.025, 1); });
      b.box(0x4a5058, 1.9, 0.14, 5.6, 0, 1.14, 1.2); [-0.6, 1.2, 3.0].forEach((z) => b.box(0x4a5058, 1.8, 0.36, 0.14, 0, 1.36, z));
      [0, 1.25, 2.5].forEach((z) => { b.rohr(CHROM, 0.27, 0.16, 0, 3.3, z, 0, 0, 0, 18); b.box(S, 0.3, 0.05, 0.06, 0, 3.4, z); });
      b.paar((s) => { b.box(CHROM, 0.035, 0.035, 3.6, s * 0.52, 3.5, 1.25); [-0.4, 1.25, 2.95].forEach((z) => b.box(CHROM, 0.03, 0.32, 0.03, s * 0.52, 3.35, z)); b.rohr(CHROM, 0.025, 2.0, s * 0.22 + 0.55, 2.2, 4.12, 0.12); });
      for (let i = 0; i < 6; i++) b.box(CHROM, 0.44, 0.03, 0.04, 0.55, 1.4 + i * 0.32, 4.21 - i * 0.038); void f; void f2;
    },
    'lkw-holz'(b, f) {
      b.box(0x4a5058, 2.3, 0.14, 5.9, 0, 1.18, 1.2); b.box(0x4a5058, 2.45, 1.9, 0.12, 0, 2.15, -1.75); for (let i = 0; i < 4; i++) b.box(0x5b626b, 0.12, 1.8, 0.16, -0.9 + i * 0.6, 2.15, -1.68);
      [-0.9, 1.1, 3.1].forEach((z) => { b.box(0x5b626b, 2.5, 0.16, 0.2, 0, 1.3, z); b.paar((s) => b.box(0x5b626b, 0.11, 1.75, 0.16, s * 1.2, 2.2, z)); });
      [0.1, 2.2].forEach((z) => { b.paar((s) => b.box(ROT, 0.04, 1.25, 0.09, s * 0.62, 2.88, z, 0, 0, s * 0.86)); }); void f;
    },
  };
  /** Fracht, die weniger werden kann: Kies (wird flacher), Stämme (oberster fällt zuerst, 10 gleich große Teile). */
  const FRACHT = {
    'lkw-kipper'(b) { const K = 0x9a8f80;
      const z = [[-0.9, 0.78, 1.3], [0.7, 0.98, 1.5], [2.4, 0.8, 1.35]]; z.forEach((q) => b.kegel(K, q[2], q[1], 0, 2.42 + q[1] / 2, q[0], 0, 0.3, 0, 9)); b.box(K, 2.3, 0.1, 5.4, 0, 2.48, 1.1);
      for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 0.25 + (i % 9) * 0.1; b.add(new THREE.DodecahedronGeometry(0.07 + (i % 4) * 0.028), [0x8b8174, 0xaaa092, 0x776e62][i % 3], Math.cos(a) * r, 3.12 - r * 0.62, -0.9 + (i % 5) * 0.86 + Math.sin(a) * r * 0.5, a, a, 0); }
    },
    'lkw-holz'(b) {
      [[-0.84, 1.66, 0.29], [-0.27, 1.67, 0.3], [0.31, 1.66, 0.28], [0.86, 1.65, 0.27], [-0.56, 2.16, 0.28], [0.02, 2.18, 0.3], [0.6, 2.16, 0.29], [-0.3, 2.67, 0.29], [0.3, 2.66, 0.28], [0.0, 3.13, 0.25]].forEach((q, i) => { const l = 5.5 - (i % 3) * 0.16, z = 1.25 + (i % 2) * 0.1;
        b.rohr([HOLZ, 0x7a4e24, 0x94643a][i % 3], q[2], l, q[0], q[1], z, Math.PI / 2, i, 0, 14); b.rohr(SCHNITT, q[2] * 0.86, l + 0.03, q[0], q[1], z, Math.PI / 2, 0, 0, 14); b.rohr(0xc08e4e, q[2] * 0.42, l + 0.05, q[0], q[1], z, Math.PI / 2, 0, 0, 10); });
    },
  };
  /** Rad außen bei +x: Reifen, Felge mit Löchern, Nabe. zwilling = Doppelreifen hinten. */
  function rad(zwilling) {
    const b = new Bau(), w = 0.3, n = zwilling ? 2 : 1;
    for (let i = 0; i < n; i++) { const x = -i * 0.34; b.rohr(0x1b1d20, RAD, w, x, 0, 0, 0, 0, Math.PI / 2, 28); b.rohr(0x2a2d31, RAD * 0.93, w + 0.03, x, 0, 0, 0, 0, Math.PI / 2, 28); for (let j = 0; j < 22; j++) { const a = j / 22 * 6.2832; b.box(0x101214, w * 0.9, 0.03, 0.05, x, Math.cos(a) * RAD, Math.sin(a) * RAD, a); } }
    b.rohr(CHROM, RAD * 0.58, 0.05, w / 2 + 0.01, 0, 0, 0, 0, Math.PI / 2, 24); b.rohr(0x8d949d, RAD * 0.5, 0.05, w / 2 + 0.02, 0, 0, 0, 0, Math.PI / 2, 24);
    for (let j = 0; j < 8; j++) { const a = j / 8 * 6.2832; b.rohr(S, 0.05, 0.03, w / 2 + 0.035, Math.cos(a) * RAD * 0.38, Math.sin(a) * RAD * 0.38, 0, 0, Math.PI / 2, 8); }
    b.rohr(CHROM, 0.1, 0.12, w / 2 + 0.05, 0, 0, 0, 0, Math.PI / 2, 12); for (let j = 0; j < 8; j++) { const a = (j + 0.5) / 8 * 6.2832; b.box(0xe8ecf0, 0.05, 0.03, 0.03, w / 2 + 0.04, Math.cos(a) * 0.16, Math.sin(a) * 0.16); }
    return b.geo();
  }
  const mat = () => memo('mat', () => new THREE.MeshLambertMaterial({ vertexColors: true }));
  function schrift(text, unter, farbe) {
    return memo('t' + text, () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.textAlign = 'center'; x.fillStyle = farbe; x.font = 'italic 900 132px Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText(text, 512, unter ? 100 : 128, 980); if (unter) { x.font = '700 56px Arial, sans-serif'; x.fillText(unter, 512, 208, 940); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.FrontSide }); });
  }
  const ST = { 'lkw-koffer': ['JONAS EXPRESS', 'Pakete · blitzschnell · heil', '#1f4fa8', 5.0, 1.25, 1.285, 2.85, 1.2], 'lkw-tank': ['FRISCHE MILCH', '', '#1c7a43', 3.6, 0.9, 1.255, 2.3, 1.2], 'lkw-kipper': ['JONAS BAU', '', '#f2a90f', 3.4, 0.85, 1.335, 1.86, 1.1] };

  R.sonderbauten = R.sonderbauten || {};
  R.sonderbauten.lkw = function (auto, opt) {
    const o = Object.assign({}, auto.optionen || {}, opt || {}), farbe = o.farbe !== undefined && o.farbe !== null ? o.farbe : auto.farbe, g = new THREE.Group(), kippe = new THREE.Group(), wiege = new THREE.Group(), auf = new THREE.Group(); g.name = auto.id; g.add(kippe); kippe.add(wiege); wiege.add(auf);
    const mesh = (geo, m, name, e) => { const x = new THREE.Mesh(geo, m); x.name = name; (e || wiege).add(x); return x; };
    mesh(memo('haus' + farbe, () => { const h = haus(), c = new THREE.Color(farbe), a = h.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b); return h; }), mat(), 'karosserie');
    const kurz = auto.id === 'lkw-sattel', ZZ = kurz ? -1.05 : 0; mesh(memo(kurz ? 'teileK' : 'teile', () => teile(kurz)), mat(), 'teile');
    mesh(memo('auf' + auto.id, () => { const b = new Bau(); AUFBAU[auto.id](b, auto.farbe, auto.farbe2); return b.geo(); }), mat(), 'ladung', auf);
    let fracht = null; if (FRACHT[auto.id]) { const g0 = memo('fr' + auto.id, () => { const b = new Bau(); FRACHT[auto.id](b); return b.geo(); }), g1 = new THREE.BufferGeometry(); Object.keys(g0.attributes).forEach((k) => g1.setAttribute(k, g0.attributes[k])); g1.boundingSphere = g0.boundingSphere; fracht = mesh(g1, mat(), 'fracht', auf); }
    /** Anteil 0..1 der Ladung zeigen. */
    const frachtZeigen = (q) => { if (!fracht) return; fracht.visible = q > 0.01; if (auto.id === 'lkw-holz') { const n = fracht.geometry.attributes.position.count; fracht.geometry.setDrawRange(0, Math.round(n / 10) * Math.round(q * 10)); } else { fracht.scale.y = 0.25 + 0.75 * q; fracht.position.y = 1.3 * (1 - fracht.scale.y) - (1 - q) * 0.4; } };
    let anh = null, kasten = null; if (kurz) { anh = new THREE.Group(); anh.name = 'anhaenger'; anh.position.set(0, 0, 1.3); anh.rotation.order = 'YXZ'; kippe.add(anh); kasten = new THREE.Group(); anh.add(kasten); mesh(memo('anhR', rahmenAnh), mat(), 'teile', anh); mesh(memo('anhK' + farbe, () => kastenAnh(farbe, auto.farbe2)), mat(), 'ladung', kasten);
      [-1, 1].forEach((s) => { const m = mesh(memo('sgA', () => new THREE.PlaneGeometry(6.6, 1.65)), schrift('JONAS TRANSPORTE', 'groß · stark · pünktlich', '#0f6d73'), 'schrift', kasten); m.position.set(s * 1.29, 2.98, 2.3); m.rotation.y = s * Math.PI / 2; }); }
    const t = ST[auto.id]; if (t) [-1, 1].forEach((s) => { const m = mesh(memo('sg' + auto.id, () => new THREE.PlaneGeometry(t[3], t[4])), schrift(t[0], t[1], t[2]), 'schrift', auf); m.position.set(s * t[5], t[6], t[7]); m.rotation.y = s * Math.PI / 2; });
    // Lampen: vorn (Scheinwerfer) und hinten (Bremslicht je LKW eigenes Material)
    const sm = memo('licht', () => new THREE.MeshBasicMaterial({ color: 0xfff6d8 })), bm = new THREE.MeshBasicMaterial({ color: 0x5a0000 });
    const vorn = mesh(memo('lv', () => { const b = new Bau(); b.paar((s) => { b.box(WEISS, 0.2, 0.18, 0.03, s * 0.85, 0.73, -4.41); b.box(WEISS, 0.16, 0.14, 0.03, s * 1.06, 0.73, -4.41); }); return b.geo(); }), sm, 'scheinwerfer');
    const hint = mesh(memo('lh', () => { const b = new Bau(); b.paar((s) => b.box(WEISS, 0.26, 0.17, 0.03, s * 0.84, 0.82, 4.18)); return b.geo(); }), bm, 'bremslicht'); if (kurz) hint.position.z = ZZ; let hint2 = null; if (kurz) { hint2 = mesh(memo('lh', null), bm, 'bremslicht', anh); hint2.position.set(0, 0.04, 2.73); }
    // Räder + glühende Bremsen
    const raeder = [], lenk = [], gm = new THREE.MeshBasicMaterial({ color: 0xff4a10, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const gg = memo('glut', () => { const q = new THREE.RingGeometry(0.12, RAD * 0.56, 24); q.rotateY(Math.PI / 2); return q; }), fak = 0.34 / RAD;
    [-2.92, 1.75 + ZZ, 3.05 + ZZ].concat(kurz ? [4.6, 5.9] : []).forEach((z, a) => [-1, 1].forEach((s) => { const h = new THREE.Group(); h.name = a > 2 ? 'anhrad' : a ? 'radhalter' : 'lenkhalter'; h.position.set(s * 1.05, RAD, z); const dr = new THREE.Group(); dr.rotation.y = s < 0 ? Math.PI : 0; h.add(dr);
      const m = new THREE.Mesh(memo('rad' + (a ? 2 : 1), () => rad(a > 0)), mat()); m.name = 'rad'; dr.add(m); const gl = new THREE.Mesh(gg, gm); gl.name = 'glut'; gl.position.x = 0.205; gl.visible = false; dr.add(gl); (a > 2 ? anh : kippe).add(h);
      const st = { rotation: {} }; Object.defineProperty(st.rotation, 'x', { set(w) { m.rotation.x = s * w * fak; }, get() { return s * m.rotation.x / fak; } }); raeder.push(st); if (!a) lenk.push(h); }));
    const sg = memo('schattenG', () => { const q = new THREE.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); q.scale(3.3, 1, 9.3); return q; }), schatten = new THREE.Mesh(sg.clone(), memo('schatten', () => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(7px)'; x.fillStyle = 'rgba(0,0,0,.62)'; x.fillRect(11, 14, 42, 100); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); })); schatten.name = 'schatten'; schatten.position.y = 0.06; g.add(schatten); if (kurz) { schatten.scale.z = 0.85; schatten.position.z = -0.6; const s2 = new THREE.Mesh(sg.clone(), schatten.material); s2.name = 'schatten'; s2.position.set(0, 0.06, 2.4); s2.scale.z = 1.08; anh.add(s2); }
    g.userData = { autoId: auto.id, karosserie: 'lkw', lackFarbe: farbe, raeder, vorderraeder: [], lenkObjekte: lenk, bremslichter: hint2 ? [hint, hint2] : [hint], anhaenger: anh, anhKasten: kasten, scheinwerfer: [vorn], bremslichtMaterial: bm, blaulicht: [], dach: null, lkw: true, frachtZeigen, kippe, wiege, aufbau: auf, schatten, glut: gm,
      glutRinge: kippe.children.filter((h) => /halter/.test(h.name)).map((h) => h.children[0].children[1]), auspuff: [[-1.06, 3.6, -1.86], [1.06, 3.6, -1.86]], duesen: [[-1.2, 0.5, 1.75], [1.2, 0.5, 1.75], [-1.2, 0.5, -2.92], [1.2, 0.5, -2.92]] };
    return g;
  };
})();
