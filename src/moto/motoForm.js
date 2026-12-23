// ============================================================
// Motorrad-Formen (23.12.2026): schöne, runde Geometrien für alle Motorräder und den Fahrer – ersetzt nur das Aussehen.
// Maße, Drehpunkte, Griffe, Sitzpose und Bauteil-Namen bleiben wie in motoModell.js / motoTypen.js; fehlt diese Datei, gelten die alten einfachen Formen.
//   R.Moto.form.geo(schluessel) → Geometrie oder undefined (aus memo() in motoModell.js)     reifen(R, breite, art) · felge(R, art)     typ(typ) → { teile, karo }
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (!R || !R.Moto || !R.Moto.modell || !R.Moto.modell.verfuegbar || !R.Form) return;
  const M = R.Moto.modell, W = M.werkzeug, F = W.F, V = W.V, Fo = R.Form, PV = M.PV, PH = M.PH, AX = M.AX, RAKE = M.RAKE;
  const CHROM = 0xd3d8de, ALU = F.alu, SCHWARZ = F.schwarz, MATT = 0x26292e, MOTOR = F.motor, GRAU = 0x80868d, GOLD = F.gold, WEISS = 0xffffff, GLAS = 0x18222c, PI = Math.PI, HALB = PI / 2;
  const cache = {}, einmal = (k, fn) => cache[k] || (cache[k] = fn());
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  /** Sammler mit kurzen Befehlen; c = Farbe, gl = [Metall, Rauheit] (Vorgabe für Stufe Schön/Ultra). */
  function bau() {
    const S = W.sammler();
    const lege = (g, c, x, y, z, rx, ry, rz, gl) => { _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0)); _m.compose(V(x || 0, y || 0, z || 0), _q, V(1, 1, 1)); S.add(g, _m, c, gl); };
    return { S, lege, haut: (st, c, o, gl) => lege(Fo.haut(st, Object.assign({ teil: 2 }, o, st.every((q) => q[2] < 0.066) ? { seg: 10, teil: 1 } : null)), c, 0, 0, 0, 0, 0, 0, gl), rohr: (p, r, c, o, gl) => lege(Fo.rohr(p, r, Object.assign({}, o, { laengs: Math.round(((o && o.laengs) || Math.max(4, (p.length - 1) * 4)) * (r < 0.01 ? 0.6 : 0.75)), seg: r < 0.01 ? 4 : r < 0.02 ? 6 : 8 })), c, 0, 0, 0, 0, 0, 0, gl),
      kiste: (c, b, h, l, x, y, z, rx, ry, rz, r) => lege(Math.min(b, h, l) < 0.026 || Math.max(b, h, l) < 0.06 ? new THREE.BoxGeometry(b, h, l) : Fo.kiste(b, h, l, r === undefined ? Math.min(b, h, l) * 0.3 : r), c, x, y, z, rx, ry, rz),
      rund: (p, c, x, y, z, seg, gl) => lege(Fo.rund(p, { seg: seg || 18 }), c, x, y, z, 0, 0, 0, gl), platte: (p, d, c, x, ry, rz, r) => lege(Fo.platte(p, d, r, false, 1), c, x, 0, 0, 0, ry, rz), bogen: (o, c, y, z, x) => lege(Fo.bogen(o), c, x || 0, y || 0, z || 0),
      ei: (c, rx, ry, rz, x, y, z, a, gl, ws, hs) => { const g = new THREE.SphereGeometry(1, ws || 14, hs || 10); g.scale(rx, ry, rz); lege(g, c, x, y, z, a || 0, 0, 0, gl); },
      stab: (a, b, r1, r2, c, seg) => W.tube(S, a, b, r1, r2, Math.min(seg || 8, r1 < 0.012 ? 5 : 10), c) };
  }
  const paar = (fn) => { fn(-1); fn(1); };
  const achse = (s, x, y, z) => V(PV.x + AX.x * s + (x || 0), PV.y + AX.y * s + (y || 0), PV.z + AX.z * s + (z || 0));

  // ---------- Räder ----------
  /** art: 'cross' = Stollen, sonst Straßenreifen mit Profilrillen. */
  function reifen(R_, b, art) {
    const cross = !art || art === 'quad';
    return einmal('rf' + R_ + '_' + b + (cross ? 'c' : 's'), () => {
      const B = bau(), h = b / 2, a = R_ - (cross ? 0.03 : 0), i = R_ - Math.min(0.105, R_ * 0.34), t = a - i;
      B.rund([[-h * 0.62, i], [-h * 0.86, i + t * 0.2], [-h, i + t * 0.5], [-h * 0.93, i + t * 0.76], [-h * 0.66, a - t * 0.07], [-h * 0.34, a - t * 0.015], [0, a], [h * 0.34, a - t * 0.015], [h * 0.66, a - t * 0.07], [h * 0.93, i + t * 0.76], [h, i + t * 0.5], [h * 0.86, i + t * 0.2], [h * 0.62, i], [-h * 0.62, i]], F.gummi, 0, 0, 0, 28);
      if (cross) for (let k = 0; k < 22; k++) { const w = k / 22 * 2 * PI, w2 = w + PI / 22; paar((s) => B.kiste(F.gummi, b * 0.27, 0.04, 0.042, s * b * 0.17, (R_ - 0.02) * Math.cos(w), (R_ - 0.02) * Math.sin(w), w, 0, 0, 0.006)); paar((s) => B.S.add(new THREE.BoxGeometry(b * 0.2, 0.045, 0.036), _m.compose(V(s * b * 0.42, (R_ - 0.038) * Math.cos(w2), (R_ - 0.038) * Math.sin(w2)), _q.setFromEuler(_e.set(w2, 0, 0)), V(1, 1, 1)), F.gummi)); }
      else for (let k = 0; k < 18; k++) { const w = k / 18 * 2 * PI; paar((s) => B.S.add(new THREE.BoxGeometry(b * 0.36, 0.004, 0.012), _m.compose(V(s * b * 0.22, (a - 0.004) * Math.cos(w + s * 0.06), (a - 0.004) * Math.sin(w + s * 0.06)), _q.setFromEuler(_e.set(w, s * 0.5, s * -0.14)), V(1, 1, 1)), 0x2a2c30)); }
      return B.S.geo();
    });
  }
  /** art: undefined/chopper = Speichenrad, superbike/roller/quad = Gussrad. Bremsscheibe links und rechts. */
  function felge(R_, art) {
    const guss = art && art !== 'chopper';
    return einmal('fg' + R_ + (guss ? art : 's'), () => {
      const B = bau(), r = R_ - Math.min(0.105, R_ * 0.34) + 0.006, h = 0.044, nr = guss ? 0.046 : 0.036;
      B.rund([[-h, r + 0.006], [-h, r - 0.012], [-h * 0.6, r - 0.02], [0, r - 0.03], [h * 0.6, r - 0.02], [h, r - 0.012], [h, r + 0.006], [-h, r + 0.006]], guss ? ALU : CHROM, 0, 0, 0, 30);
      B.rund([[-0.085, 0], [-0.085, 0.02], [-0.06, nr], [0.06, nr], [0.085, 0.02], [0.085, 0]], MOTOR, 0, 0, 0, 14);
      if (guss) { const n = art === 'superbike' ? 5 : 6; for (let k = 0; k < n; k++) { const w = k / n * 2 * PI; paar((s) => { const a = w + s * (art === 'superbike' ? 0.16 : 0.03); B.stab(V(0, Math.cos(w + s * 0.25) * nr * 0.8, Math.sin(w + s * 0.25) * nr * 0.8), V(0, Math.cos(a) * (r - 0.015), Math.sin(a) * (r - 0.015)), 0.014, 0.011, ALU, 6); }); } }
      else for (let k = 0; k < 18; k++) { const w = k / 18 * 2 * PI, s = k % 2 ? 1 : -1; B.stab(V(s * 0.045, Math.cos(w + 0.35) * nr, Math.sin(w + 0.35) * nr), V(0, Math.cos(w) * (r - 0.018), Math.sin(w) * (r - 0.018)), 0.0036, 0.0036, CHROM, 4); }
      const br = Math.min(0.125, r * 0.62); paar((s) => { B.rund([[-0.0025, br * 0.66], [-0.0025, br], [0.0025, br], [0.0025, br * 0.66], [-0.0025, br * 0.66]], CHROM, s * 0.066, 0, 0, 22); for (let k = 0; k < 5; k++) { const w = k / 5 * 2 * PI; B.stab(V(s * 0.066, Math.cos(w) * nr * 0.7, Math.sin(w) * nr * 0.7), V(s * 0.066, Math.cos(w) * br * 0.7, Math.sin(w) * br * 0.7), 0.006, 0.006, MOTOR, 4); } });
      B.kiste(GOLD, 0.02, 0.022, 0.05, 0, r - 0.032, 0);                 // Ventil/Markierung: man sieht das Rollen
      return B.S.geo();
    });
  }

  // ---------- wiederkehrende Baugruppen ----------
  /** Zylinder mit Kühlrippen von a nach b. */
  function zylinder(B, a, b, r, farbe, n) {
    const d = b.clone().sub(a), l = d.length(); d.normalize(); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), leg = (g, s, c) => B.S.add(g, _m.compose(a.clone().addScaledVector(d, s), q, V(1, 1, 1)), c);
    leg(new THREE.CylinderGeometry(r * 0.78, r * 0.78, l, 12).translate(0, l / 2, 0), 0, MOTOR);
    for (let i = 0; i < n; i++) leg(new THREE.CylinderGeometry(r, r, l / n * 0.42, 14), l * (i + 0.6) / n, farbe);
    leg(Fo.kiste(r * 1.9, r * 0.75, r * 1.9, r * 0.25), l + r * 0.3, farbe); leg(Fo.kiste(r * 1.5, r * 0.3, r * 1.3, r * 0.12), l + r * 0.8, MATT);
  }
  function federbein(B, a, b, r, farbe) { B.stab(a, b, r * 0.45, r * 0.45, CHROM, 7); const d = b.clone().sub(a), u = V(1, 0, 0), v = V(0, 0, 0).crossVectors(d, u).normalize(), p = []; for (let i = 0; i <= 36; i++) { const t = i / 36, w = t * 6 * 2 * PI; p.push(a.clone().addScaledVector(d, 0.1 + t * 0.7).addScaledVector(u, Math.cos(w) * r).addScaledVector(v, Math.sin(w) * r)); } B.rohr(p, r * 0.24, farbe, { laengs: 56 }); }
  /** Motorgehäuse mit runden Deckeln: Mitte (y, z), Größe. */
  function gehaeuse(B, y, z, l, h, br) {
    B.haut([[z - l / 2, y, br * 0.36, h * 0.3, h * 0.34, 3.4], [z - l * 0.3, y, br * 0.46, h * 0.46, h * 0.48, 3.6], [z + l * 0.2, y - h * 0.03, br * 0.48, h * 0.44, h * 0.47, 3.6], [z + l / 2, y - h * 0.02, br * 0.38, h * 0.3, h * 0.36, 3.2]], MOTOR, { seg: 16, teil: 2 });
    const d = (x, yy, zz, r, c) => B.rund([[0, 0], [0, r], [x * 0.018, r], [x * 0.03, r * 0.86], [x * 0.036, r * 0.5], [x * 0.037, 0]].map((q) => (x < 0 ? q : q)), c, x * br * 0.46, yy, zz, 20);
    d(1, y - h * 0.04, z + l * 0.14, h * 0.33, GRAU); d(1, y - h * 0.08, z - l * 0.24, h * 0.2, GRAU); d(-1, y - h * 0.04, z - l * 0.14, h * 0.29, GRAU); d(-1, y - h * 0.02, z + l * 0.24, h * 0.17, MATT);
    for (let k = 0; k < 6; k++) { const w = k / 6 * 2 * PI; B.kiste(CHROM, 0.008, 0.011, 0.011, br * 0.46 + 0.018, y - h * 0.04 + Math.cos(w) * h * 0.29, z + l * 0.14 + Math.sin(w) * h * 0.29, w); }
  }
  /** Kette um Ritzel (y1, z1) und Kettenrad (Hinterachse). */
  function kette(B, x, y1, z1, y2, z2) { B.rohr([V(x, y1 + 0.032, z1), V(x, y2 + 0.075, z2 - 0.01), V(x, y2, z2 + 0.076), V(x, y2 - 0.075, z2 - 0.01), V(x, y1 - 0.032, z1), V(x, y1, z1 - 0.032)], 0.0065, MATT, { zu: true, laengs: 34, seg: 4 }); B.rund([[-0.003, 0.03], [-0.003, 0.073], [0.003, 0.073], [0.003, 0.03]], GOLD, x, y2, z2, 20); }
  const raste = (B, y, z, x0) => paar((s) => { B.stab(V(s * (x0 || 0.1), y, z), V(s * 0.2, y, z), 0.011, 0.011, ALU, 6); B.kiste(MATT, 0.1, 0.018, 0.055, s * 0.245, y, z, 0, 0, 0, 0.006); });
  /** Lenkerhebel, Griffe, Spiegel … am Griffpunkt */
  function griff(B, s, x, y, z, innen, farbe) { B.stab(V(s * (x - innen), y, z), V(s * (x + 0.075), y, z + 0.006), 0.0185, 0.0185, SCHWARZ, 9); B.rund([[-0.008, 0], [-0.008, 0.024], [0.008, 0.024], [0.008, 0]], SCHWARZ, s * (x + 0.075), y, z + 0.006, 10); B.rund([[-0.004, 0.012], [-0.004, 0.03], [0.004, 0.03], [0.004, 0.012]], SCHWARZ, s * (x - innen), y, z, 12); B.rohr([V(s * (x - innen - 0.02), y - 0.004, z - 0.02), V(s * (x - innen + 0.03), y - 0.008, z - 0.05), V(s * (x + 0.06), y - 0.012, z - 0.045)], 0.006, farbe || CHROM, { seg: 5, laengs: 7 }); }
  const spiegel = (B, s, x, y, z, hx, hy, c) => { B.rohr([V(s * x, y, z), V(s * (x + hx * 0.5), y + hy * 0.8, z - 0.02), V(s * (x + hx), y + hy, z - 0.01)], 0.006, c, { seg: 5, laengs: 6 }); B.ei(c, 0.052, 0.034, 0.018, s * (x + hx), y + hy + 0.012, z - 0.012); B.ei(GLAS, 0.045, 0.028, 0.012, s * (x + hx), y + hy + 0.012, z + 0.001); };

  // ---------- Crossmaschine ----------
  const GEO = {
    teile() {
      const B = bau();
      paar((s) => {
        B.rohr([V(s * 0.035, 0.98, -0.46), V(s * 0.095, 0.9, -0.24), V(s * 0.115, 0.76, 0.1), V(s * 0.105, 0.58, 0.32), V(s * 0.09, 0.4, 0.36)], 0.025, ALU, { seg: 8, laengs: 16 });      // Brückenrahmen
        B.rohr([V(s * 0.02, 0.88, -0.45), V(s * 0.05, 0.6, -0.37), V(s * 0.085, 0.34, -0.26), V(s * 0.09, 0.3, 0.02), V(s * 0.09, 0.4, 0.36)], 0.017, ALU, { laengs: 16 });                // Unterzug
        B.rohr([V(s * 0.1, 0.66, 0.28), V(s * 0.075, 0.84, 0.55), V(s * 0.06, 0.93, 0.82)], 0.014, ALU, { laengs: 8 }); B.stab(V(s * 0.1, 0.84, 0.1), V(s * 0.06, 0.92, 0.7), 0.013, 0.013, ALU);      // Heckrahmen
        B.platte([[0.3, 0.47], [0.44, 0.445], [0.66, 0.375], [0.75, 0.355], [0.75, 0.305], [0.66, 0.3], [0.44, 0.365], [0.3, 0.41]], 0.026, ALU, s * 0.098);                                   // Schwinge
        B.rund([[-0.012, 0], [-0.012, 0.028], [0.012, 0.028], [0.012, 0]], CHROM, s * 0.115, PH.y, PH.z, 6);
        B.kiste(MATT, 0.045, 0.23, 0.13, s * 0.115, 0.79, -0.37, -0.2, s * 0.18, 0, 0.012); for (let i = 0; i < 7; i++) B.kiste(0x4b5058, 0.05, 0.007, 0.118, s * 0.116, 0.71 + i * 0.027, -0.37 + i * -0.0035, -0.2, s * 0.18, 0, 0.002);     // Kühler mit Lamellen
      });
      raste(B, 0.39, 0.16); gehaeuse(B, 0.46, 0.02, 0.44, 0.3, 0.27); zylinder(B, V(0, 0.58, -0.09), V(0, 0.79, -0.17), 0.082, MOTOR, 6);
      B.platte([[-0.3, 0.36], [-0.2, 0.275], [0.24, 0.275], [0.24, 0.29], [-0.18, 0.295], [-0.27, 0.37]], 0.22, GRAU, 0);                                                                   // Motorschutz
      B.stab(V(0, 0.84, -0.47), V(0, 1.02, -0.45), 0.034, 0.034, ALU, 12); federbein(B, V(0, 0.84, 0.3), V(0, 0.5, 0.42), 0.04, F.feder); kette(B, -0.075, 0.46, 0.3, PH.y, PH.z);
      B.haut([[-0.2, 0.99, 0.055, 0.03, 0.05, 2.6], [-0.05, 0.955, 0.085, 0.045, 0.06, 3], [0.2, 0.935, 0.12, 0.045, 0.05, 3.4], [0.45, 0.95, 0.125, 0.045, 0.05, 3.4], [0.66, 0.975, 0.1, 0.035, 0.04, 3], [0.7, 0.98, 0.07, 0.02, 0.03, 2.6]], SCHWARZ, { seg: 16 }, [0, 0.62]);                 // Sitzbank
      for (let i = 0; i < 6; i++) B.haut([[0.02 + i * 0.1, 0.94, 0.116, 0.049, 0.02, 3.2], [0.035 + i * 0.1, 0.94, 0.118, 0.05, 0.02, 3.2]], MATT, { seg: 12, hart: true });
      B.rohr([V(0.0, 0.77, -0.24), V(0.03, 0.74, -0.38), V(0.1, 0.62, -0.39), V(0.15, 0.55, -0.2), V(0.15, 0.6, 0.06), V(0.145, 0.72, 0.3)], 0.022, CHROM, { seg: 9, laengs: 24 });       // Krümmer
      B.haut([[0, 0, 0.03, 0.03, 0.03, 2], [0.05, 0, 0.055, 0.062, 0.062, 2.4], [0.4, 0, 0.055, 0.062, 0.062, 2.4], [0.47, 0, 0.036, 0.04, 0.04, 2]].map((q) => [q[0] + 0.3, 0.73 + q[0] * 0.36, q[2], q[3], q[4], q[5]]), ALU, { seg: 14 });
      const v = B.S; void v; B.haut([[0.735, 0.885, 0.05, 0.055, 0.055, 2.4], [0.79, 0.905, 0.034, 0.038, 0.038, 2]], MATT, { seg: 14, hart: true }); B.stab(V(0, 0.9, 0.79), V(0, 0.905, 0.81), 0.02, 0.02, SCHWARZ);
      return B.S.geo();
    },
    karo() {
      const B = bau();
      B.haut([[-0.44, 1.02, 0.035, 0.03, 0.05, 2.4], [-0.36, 1.035, 0.075, 0.05, 0.08, 2.6], [-0.22, 1.045, 0.115, 0.07, 0.12, 2.8], [-0.06, 1.015, 0.115, 0.055, 0.12, 2.8], [0.06, 0.975, 0.085, 0.03, 0.07, 2.6]], WEISS, { seg: 18 });       // Tank
      paar((s) => {
        B.platte([[-0.52, 0.99], [-0.49, 0.86], [-0.41, 0.72], [-0.3, 0.66], [-0.2, 0.74], [0.0, 0.86], [0.12, 0.93], [0.02, 0.99], [-0.16, 1.04], [-0.36, 1.07]], 0.022, WEISS, s * 0.165, s * 0.13, s * -0.06);                                        // Kühlerverkleidung
        B.platte([[0.1, 0.9], [0.2, 0.8], [0.42, 0.79], [0.62, 0.85], [0.8, 0.98], [0.6, 1.03], [0.24, 1.02]], 0.02, WEISS, s * 0.146);                                                                                                                          // Seitenteil
      });
      B.haut([[0.52, 0.97, 0.085, 0.018, 0.018, 3], [0.7, 0.985, 0.095, 0.02, 0.016, 3], [0.9, 1.02, 0.085, 0.018, 0.012, 3], [1.06, 1.065, 0.06, 0.012, 0.01, 2.6], [1.1, 1.08, 0.03, 0.006, 0.006, 2.4]], WEISS, { seg: 14 });         // Heckfender
      return B.S.geo();
    },
    lenkTeile() {
      const B = bau();
      paar((s) => {
        B.stab(achse(0.0, s * 0.088), achse(0.4, s * 0.088), 0.019, 0.019, CHROM, 10); B.stab(achse(0.33, s * 0.088), achse(0.8, s * 0.088), 0.028, 0.028, GOLD, 12); B.stab(achse(0.32, s * 0.088), achse(0.345, s * 0.088), 0.032, 0.032, MATT, 12);
        B.kiste(ALU, 0.034, 0.09, 0.05, s * 0.088, PV.y + 0.015, PV.z, RAKE, 0, 0, 0.01);
        B.platte([[PV.z - 0.035, PV.y + 0.02], [PV.z - 0.045, PV.y + 0.24], [PV.z + 0.02, PV.y + 0.36], [PV.z + 0.06, PV.y + 0.33], [PV.z + 0.02, PV.y + 0.02]], 0.01, MATT, s * 0.122);        // Gabelschutz
        B.rohr([V(s * 0.05, 1.115, -0.375), V(s * 0.12, 1.12, -0.37), V(s * 0.2, 1.165, -0.355), V(s * 0.43, 1.172, -0.325)], 0.0125, ALU, { laengs: 14 }); griff(B, s, 0.35, 1.168, -0.342, 0.06);
        B.rohr([V(s * 0.26, 1.165, -0.36), V(s * 0.33, 1.165, -0.44), V(s * 0.44, 1.165, -0.4), V(s * 0.44, 1.172, -0.33)], 0.01, ALU, { laengs: 12 });      // Handschutz-Bügel
        B.platte([[-0.44, 1.12], [-0.45, 1.23], [-0.42, 1.24], [-0.41, 1.12]], 0.15, MATT, s * 0.365, s * -0.1);
      });
      [0.6, 0.79].forEach((s) => { const p = achse(s); B.kiste(ALU, 0.25, 0.034, 0.075, p.x, p.y, p.z, RAKE, 0, 0, 0.012); }); B.stab(V(-0.16, 1.17, -0.37), V(0.16, 1.17, -0.37), 0.009, 0.009, ALU); B.lege(Fo.rund([[-0.09, 0], [-0.09, 0.024], [0.09, 0.024], [0.09, 0]]), F.feder, 0, 1.17, -0.37);
      B.rohr([V(0.27, 1.15, -0.37), V(0.16, 1.1, -0.48), V(0.1, 0.8, -0.62), V(0.1, 0.45, -0.76)], 0.005, SCHWARZ, { seg: 4, laengs: 14 });              // Bremsleitung
      return B.S.geo(-PV.x, -PV.y, -PV.z);
    },
    fender() { const B = bau(); B.bogen({ r: 0.405, b: 0.082, von: 0.95, bis: 2.75, woelb: 0.035, spitz: 0.45, spitzVon: 0.75, auf: 0.05, seg: 18, quer: 8 }, WEISS); return B.S.geo(); },
    scheinwerfer() { const p = achse(0.72, 0, 0, -0.09), u = V(AX.x, AX.y, AX.z).multiplyScalar(0.128), g = new THREE.SphereGeometry(1, 14, 8); g.scale(0.06, 0.034, 0.022); g.rotateX(RAKE); g.translate(p.x + u.x, p.y + u.y, p.z + u.z - 0.012); return g; },
    hand() { const g = new THREE.SphereGeometry(1, 12, 9); g.scale(0.052, 0.046, 0.055); return g; },
  };

  // ---------- Fahrer ----------
  /** Glieder: Kegelstumpf mit runden Enden zwischen a und b. */
  function glied(B, a, b, r1, r2, c, bauch, gl) {
    const d = b.clone().sub(a), l = d.length(); d.normalize(); const p = [[0, -r1 * 0.75], [r1 * 0.62, -r1 * 0.5], [r1, 0.02], [Math.max(r1, r2) * (bauch || 1), l * 0.35], [r2, l], [r2 * 0.62, l + r2 * 0.45], [0, l + r2 * 0.7]].map((q) => new THREE.Vector2(q[0], q[1]));
    B.S.add(new THREE.LatheGeometry(p, 12), _m.compose(a, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(1, 1, 1)), c, gl);
  }
  const heller = (hex, f) => { const c = new THREE.Color(hex); c.lerp(new THREE.Color(f > 0 ? 0xffffff : 0x000000), Math.abs(f)); return c.getHex(); };
  function fahrer(jersey, hose, helm) {
    const B = bau(), zweit = W.lum(helm) > W.lum(jersey) + 40 || W.lum(helm) < W.lum(jersey) - 60 ? helm : W.lum(jersey) < 120 ? 0xe8eaee : 0x23262d, LEDER = [0, 0.5];
    // Rumpf: Becken → Schultern, leicht gekrümmt (Körper entlang z gebaut, dann aufgerichtet)
    const A = V(0, 1.0, 0.21), E = V(0, 1.5, -0.075), d = E.clone().sub(A).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d);
    const rumpf = (st, c, gl) => B.S.add(Fo.haut(st, { seg: 16, teil: 2 }), _m.compose(A, q, V(1, 1, 1)), c, gl);      // y im Querschnitt = nach vorn/hinten
    rumpf([[-0.07, 0, 0.1, 0.07, 0.07, 2.6], [0.0, 0, 0.15, 0.115, 0.11, 2.6], [0.1, 0.005, 0.145, 0.105, 0.105, 2.5]], hose, LEDER);
    rumpf([[0.06, 0.005, 0.146, 0.106, 0.106, 2.5], [0.18, 0.012, 0.15, 0.105, 0.105, 2.4], [0.34, 0.02, 0.182, 0.118, 0.11, 2.5], [0.46, 0.015, 0.196, 0.1, 0.1, 2.5], [0.54, 0.0, 0.14, 0.066, 0.07, 2.3], [0.58, 0, 0.066, 0.045, 0.045, 2]], jersey, [0, 0.62]);
    rumpf([[0.25, 0.016, 0.171, 0.115, 0.11, 2.5], [0.32, 0.02, 0.182, 0.121, 0.113, 2.5]], zweit, [0, 0.62]); rumpf([[0.045, 0.004, 0.151, 0.112, 0.112, 2.6], [0.075, 0.004, 0.151, 0.112, 0.112, 2.6]], SCHWARZ);      // Brustring, Gürtel
    paar((s) => B.ei(jersey, 0.075, 0.07, 0.075, s * 0.18, 1.455, -0.05, 0, [0, 0.62])); B.ei(SCHWARZ, 0.05, 0.16, 0.03, 0, 1.3, 0.132, -0.5);           // Schultern, Rückenprotektor
    B.stab(V(0, 1.47, -0.07), V(0, 1.57, -0.11), 0.055, 0.05, SCHWARZ, 10);
    // Helm: Schale, Kinnbügel, Schirm, Brille
    const H = V(0, 1.645, -0.125), GL = [0.12, 0.16], hf = (st, c, gl, o) => B.S.add(Fo.haut(st, Object.assign({ seg: 16, teil: 2 }, o || {})), _m.compose(H, _q.setFromEuler(_e.set(0.06, 0, 0)), V(1, 1, 1)), c, gl);
    hf([[-0.135, 0.045, 0.04, 0.04, 0.03, 2], [-0.12, 0.045, 0.085, 0.072, 0.03, 2], [-0.06, 0.03, 0.125, 0.108, 0.06, 2], [0.03, 0.015, 0.137, 0.127, 0.125, 2], [0.11, 0.015, 0.112, 0.1, 0.105, 2], [0.155, 0.02, 0.06, 0.055, 0.06, 2], [0.168, 0.02, 0.01, 0.01, 0.01, 2]], helm, GL);
    hf([[-0.215, -0.082, 0.025, 0.022, 0.018, 2.4], [-0.2, -0.08, 0.052, 0.034, 0.026, 2.4], [-0.13, -0.075, 0.094, 0.04, 0.035, 2.8], [-0.03, -0.065, 0.124, 0.06, 0.05, 3], [0.05, -0.05, 0.125, 0.06, 0.055, 2.6]], helm, GL);                                          // Kinnbügel
    hf([[-0.219, -0.08, 0.02, 0.014, 0.012, 3], [-0.206, -0.08, 0.032, 0.018, 0.014, 3]], SCHWARZ); hf([[0.0, 0.118, 0.045, 0.028, 0.02, 3], [0.09, 0.105, 0.045, 0.024, 0.02, 3], [0.15, 0.06, 0.03, 0.02, 0.02, 3]], zweit === helm ? jersey : zweit, GL);
    hf([[-0.128, 0.0, 0.082, 0.05, 0.045, 3.2], [-0.08, 0.0, 0.117, 0.052, 0.046, 3], [0.0, 0.0, 0.137, 0.03, 0.03, 2.4], [0.1, 0.0, 0.12, 0.018, 0.018, 2.2]], SCHWARZ);                                                                                              // Gesichtsöffnung + Brillenband
    hf([[-0.158, 0.0, 0.06, 0.034, 0.032, 3], [-0.146, 0.0, 0.082, 0.044, 0.04, 3], [-0.118, 0.0, 0.093, 0.048, 0.044, 3]], zweit === helm ? F.weiss : zweit, GL); hf([[-0.166, 0.0, 0.045, 0.022, 0.021, 3], [-0.157, 0.0, 0.069, 0.034, 0.031, 3], [-0.14, 0.0, 0.08, 0.036, 0.033, 3]], F.glas, [0.75, 0.05]);
    hf([[-0.31, 0.088, 0.05, 0.004, 0.004, 3], [-0.27, 0.1, 0.082, 0.007, 0.006, 3], [-0.16, 0.11, 0.1, 0.012, 0.01, 3], [-0.06, 0.112, 0.092, 0.02, 0.014, 2.6], [0.0, 0.11, 0.06, 0.02, 0.02, 2.4]], helm, GL);                                                          // Schirm
    // Beine
    const knie = [];
    paar((s) => {
      const hu = V(s * 0.1, 1.0, 0.2), kn = new THREE.Vector3(), fu = V(s * 0.245, 0.52, 0.19); W.gelenk(hu, fu, 0.43, 0.43, V(s * 0.25, 0.3, -1), kn); knie.push(kn.clone());
      glied(B, hu, kn, 0.088, 0.066, hose, 1.02, LEDER); const m = kn.clone().lerp(fu, 0.22); glied(B, kn, m, 0.067, 0.064, hose, 1, LEDER);
      const dir = fu.clone().sub(kn).normalize(); B.S.add(new THREE.SphereGeometry(1, 12, 8).scale(0.062, 0.095, 0.05), _m.compose(kn.clone().lerp(fu, 0.05).add(V(0, 0.005, -0.035)), new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), dir), V(1, 1, 1)), zweit, [0, 0.4]);      // Knieschoner
      glied(B, m, fu, 0.067, 0.05, F.stiefel, 1.1, [0, 0.42]);
      B.lege(Fo.haut([[-0.21, -0.018, 0.022, 0.02, 0.02, 2.4], [-0.18, -0.01, 0.042, 0.036, 0.03, 2.6], [-0.09, 0.0, 0.048, 0.055, 0.04, 2.8], [0.0, 0.02, 0.046, 0.08, 0.06, 2.6], [0.06, 0.01, 0.034, 0.06, 0.05, 2.4]], { seg: 12 }), F.stiefel, fu.x, 0.455, fu.z, 0, 0, 0, [0, 0.42]);
      B.kiste(SCHWARZ, 0.092, 0.022, 0.27, fu.x, 0.408, fu.z - 0.07, 0, 0, 0, 0.01); [0.35, 0.6, 0.85].forEach((t) => { const p = m.clone().lerp(fu, t); B.kiste(CHROM, 0.012, 0.018, 0.035, p.x + s * 0.062, p.y, p.z - 0.01); });
    });
    return { geo: B.S.geo(), knie };
  }
  function stab(r1, r2) { const r = Math.max(r1, r2); const p = [[0, -0.12], [r1 * 0.72, -0.09], [r1, 0.0], [r * 1.06, 0.35], [r2, 1], [r2 * 0.7, 1.07], [0, 1.1]].map((q) => new THREE.Vector2(q[0], q[1])); return new THREE.LatheGeometry(p, 12); }

  // ---------- die anderen Typen (Maße aus motoTypen.js) ----------
  const TYP = {
    superbike(B, K) {
      paar((s) => {
        B.platte([[-0.5, 0.98], [-0.5, 0.88], [-0.2, 0.72], [0.12, 0.5], [0.3, 0.36], [0.38, 0.42], [0.32, 0.62], [0.12, 0.8], [-0.2, 0.92]], 0.034, ALU, s * 0.125, s * 0.05);                               // Brückenrahmen
        B.platte([[0.26, 0.46], [0.42, 0.45], [0.7, 0.36], [0.72, 0.29], [0.6, 0.29], [0.4, 0.33], [0.26, 0.38]], 0.032, ALU, s * 0.108); B.rund([[-0.012, 0], [-0.012, 0.026], [0.012, 0.026], [0.012, 0]], CHROM, s * 0.127, 0.32, 0.66, 6);
        B.kiste(MATT, 0.012, 0.13, 0.05, s * 0.17, 0.37, 0.2, 0.3); spiegel(B, s, 0.13, 0.95, -0.6, 0.15, 0.09, SCHWARZ);
        B.platte([[-0.14, 0.66], [0.02, 0.7], [0.12, 0.66], [0.06, 0.6], [-0.08, 0.57]], 0.012, MATT, s * 0.172, 0, 0); B.platte([[-0.34, 0.46], [-0.12, 0.53], [0.04, 0.51], [-0.02, 0.45], [-0.22, 0.4]], 0.012, MATT, s * 0.168, 0, 0);         // Luftschlitze
      });
      raste(B, 0.33, 0.15, 0.12); gehaeuse(B, 0.44, 0.0, 0.5, 0.3, 0.27); zylinder(B, V(0, 0.55, -0.13), V(0, 0.76, -0.24), 0.1, GRAU, 5); kette(B, -0.08, 0.42, 0.28, 0.32, 0.66); federbein(B, V(0, 0.72, 0.3), V(0, 0.42, 0.42), 0.036, 0xd9a626);
      B.haut([[0.02, 0.86, 0.07, 0.03, 0.05, 3], [0.14, 0.85, 0.11, 0.035, 0.05, 3.2], [0.32, 0.86, 0.13, 0.035, 0.05, 3.2], [0.42, 0.9, 0.1, 0.04, 0.05, 3]], SCHWARZ, { seg: 16 }, [0, 0.6]);                                                  // Sitz
      B.rohr([V(0, 0.68, -0.34), V(0.03, 0.48, -0.4), V(0.07, 0.29, -0.26), V(0.1, 0.27, 0.1), V(0.14, 0.34, 0.36)], 0.028, CHROM, { seg: 9, laengs: 20 });
      B.haut([[0.32, 0.33, 0.03, 0.03, 0.03, 2], [0.38, 0.35, 0.05, 0.06, 0.06, 2.6], [0.7, 0.445, 0.05, 0.062, 0.062, 2.6], [0.78, 0.465, 0.04, 0.05, 0.05, 2.4]].map((q) => q), ALU, { seg: 14 });
      B.haut([[-0.62, 0.98, 0.07, 0.012, 0.02, 2.4], [-0.52, 1.03, 0.1, 0.03, 0.04, 2.3], [-0.4, 1.09, 0.105, 0.02, 0.09, 2.2]], GLAS, { seg: 16 });                                                                                            // Scheibe
      B.kiste(SCHWARZ, 0.17, 0.05, 0.03, 0, 1.0, -0.42, 0.6); paar((s) => B.ei(GLAS, 0.055, 0.03, 0.05, s * 0.07, 0.85, -0.845, 0.2));
      B.platte([[0.7, 0.95], [0.78, 0.94], [0.95, 0.76], [0.93, 0.74], [0.76, 0.86]], 0.1, SCHWARZ, 0);                                                                                                                                                    // Kennzeichenhalter
      // Verkleidung, Tank, Höcker
      K.haut([[-0.9, 0.82, 0.03, 0.02, 0.02, 2.2], [-0.86, 0.83, 0.09, 0.055, 0.06, 2.4], [-0.74, 0.85, 0.15, 0.1, 0.13, 2.6], [-0.58, 0.85, 0.178, 0.14, 0.19, 2.7], [-0.44, 0.83, 0.178, 0.15, 0.2, 2.8], [-0.34, 0.82, 0.16, 0.1, 0.18, 2.8]], WEISS, { seg: 20 });
      K.haut([[-0.56, 0.66, 0.1, 0.12, 0.1, 2.6], [-0.46, 0.62, 0.155, 0.17, 0.17, 3], [-0.25, 0.57, 0.17, 0.2, 0.27, 3.4], [0.0, 0.53, 0.172, 0.17, 0.28, 3.4], [0.2, 0.46, 0.162, 0.12, 0.22, 3.2], [0.36, 0.38, 0.13, 0.05, 0.13, 3], [0.46, 0.34, 0.07, 0.02, 0.06, 2.6]], WEISS, { seg: 20 });
      K.haut([[-0.4, 0.93, 0.08, 0.07, 0.08, 2.4], [-0.3, 0.95, 0.135, 0.1, 0.12, 2.6], [-0.14, 0.95, 0.15, 0.11, 0.13, 2.7], [0.02, 0.91, 0.12, 0.07, 0.1, 2.6], [0.12, 0.87, 0.075, 0.035, 0.06, 2.4]], WEISS, { seg: 18 });
      K.haut([[0.24, 0.84, 0.1, 0.02, 0.06, 3], [0.4, 0.9, 0.12, 0.05, 0.075, 2.8], [0.6, 0.945, 0.105, 0.05, 0.06, 2.6], [0.8, 0.97, 0.07, 0.028, 0.035, 2.4], [0.93, 0.985, 0.03, 0.01, 0.014, 2.2]], WEISS, { seg: 16 });
      B.haut([[-0.8, 0.905, 0.028, 0.03, 0.02, 3], [-0.66, 0.955, 0.03, 0.022, 0.02, 3], [-0.56, 0.99, 0.03, 0.016, 0.02, 3]], F.weiss, { seg: 10 }, [0.1, 0.25]); B.haut([[-0.34, 1.03, 0.028, 0.012, 0.02, 3], [-0.14, 1.054, 0.03, 0.012, 0.02, 3], [0.03, 0.976, 0.026, 0.012, 0.02, 3]], F.weiss, { seg: 10 }, [0.1, 0.25]);        // Rallyestreifen
    },
    roller(B, K) {
      B.haut([[-0.42, 0.27, 0.16, 0.02, 0.03, 4], [-0.3, 0.265, 0.22, 0.02, 0.035, 5], [0.2, 0.265, 0.22, 0.02, 0.035, 5], [0.34, 0.28, 0.17, 0.02, 0.03, 4]], MATT, { seg: 16 }); for (let i = 0; i < 6; i++) B.kiste(GRAU, 0.38, 0.008, 0.022, 0, 0.288, -0.26 + i * 0.09);
      paar((s) => { B.rohr([V(s * 0.19, 0.3, 0.3), V(s * 0.225, 0.275, 0.1), V(s * 0.225, 0.275, -0.25), V(s * 0.2, 0.36, -0.43), V(s * 0.215, 0.62, -0.5), V(s * 0.17, 0.88, -0.44)], 0.011, CHROM, { laengs: 26 }); spiegel(B, s, 0.24, 1.02, -0.42, 0.06, 0.2, CHROM); B.ei(0xff9a1f, 0.025, 0.02, 0.014, s * 0.15, 0.78, -0.53); });
      gehaeuse(B, 0.27, 0.42, 0.36, 0.18, 0.2); B.rohr([V(0.08, 0.24, 0.3), V(0.13, 0.2, 0.42), V(0.15, 0.25, 0.52)], 0.018, CHROM); B.haut([[0.44, 0.25, 0.03, 0.03, 0.03, 2], [0.5, 0.26, 0.05, 0.055, 0.055, 2.4], [0.7, 0.29, 0.05, 0.055, 0.055, 2.4], [0.76, 0.3, 0.03, 0.03, 0.03, 2]].map((q) => q), CHROM, { seg: 14 });
      B.haut([[0.08, 0.83, 0.07, 0.035, 0.04, 3], [0.16, 0.84, 0.115, 0.045, 0.05, 3.2], [0.36, 0.845, 0.135, 0.05, 0.05, 3.2], [0.56, 0.865, 0.13, 0.05, 0.05, 3.2], [0.66, 0.87, 0.09, 0.035, 0.04, 3]], 0x6b3f24, { seg: 18 }, [0, 0.5]); B.haut([[0.1, 0.805, 0.1, 0.014, 0.014, 3], [0.36, 0.81, 0.143, 0.014, 0.014, 3.2], [0.64, 0.83, 0.12, 0.014, 0.014, 3.2]], CHROM, { seg: 16 });
      B.rohr([V(-0.09, 0.83, 0.66), V(-0.12, 0.93, 0.76), V(-0.1, 0.94, 0.86), V(0.1, 0.94, 0.86), V(0.12, 0.93, 0.76), V(0.09, 0.83, 0.66)], 0.009, CHROM, { laengs: 24 }); B.rohr([V(-0.1, 0.94, 0.8), V(0.1, 0.94, 0.8)], 0.007, CHROM);
      B.haut([[-0.548, 1.0, 0.075, 0.066, 0.066, 2], [-0.52, 1.0, 0.078, 0.07, 0.07, 2]], CHROM, { seg: 20, hart: true }); B.stab(V(0, 0.32, 0.18), V(0.0, 0.2, 0.14), 0.012, 0.012, CHROM);
      // Beinschild (gewölbt, oben schmaler), Tunnel, Heck, Lenkerkopf
      const P = [], I = [], n = 12, m = 12; for (let i = 0; i <= n; i++) { const t = i / n, y = 0.29 + t * 0.62, br = 0.225 * (1 - 0.28 * Math.pow(t, 3)) * (0.86 + 0.14 * Math.min(1, t * 4)), z0 = -0.4 - 0.13 * Math.sin(Math.min(1, t * 1.6) * HALB) + 0.07 * t * t; for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1; P.push(u * br, y, z0 + 0.075 * u * u); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + 1, c = a + m + 1, d = c + 1; I.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); K.lege(g, WEISS);
      K.haut([[-0.5, 0.7, 0.045, 0.2, 0.34, 3], [-0.54, 0.7, 0.03, 0.16, 0.28, 2.6]].reverse(), WEISS, { seg: 14 });
      K.haut([[0.02, 0.55, 0.1, 0.18, 0.24, 3], [0.1, 0.55, 0.14, 0.23, 0.25, 3], [0.24, 0.54, 0.185, 0.25, 0.22, 2.6], [0.4, 0.55, 0.208, 0.25, 0.22, 2.4], [0.58, 0.58, 0.185, 0.22, 0.2, 2.3], [0.76, 0.63, 0.115, 0.14, 0.12, 2.2], [0.86, 0.66, 0.05, 0.06, 0.05, 2]], WEISS, { seg: 22 });
      K.haut([[-0.53, 1.0, 0.075, 0.07, 0.07, 2], [-0.46, 1.0, 0.11, 0.075, 0.075, 2.2], [-0.39, 0.99, 0.1, 0.06, 0.07, 2.2], [-0.34, 0.985, 0.05, 0.03, 0.04, 2]], WEISS, { seg: 20 });
      paar((s) => B.platte([[0.26, 0.42], [0.36, 0.4], [0.62, 0.45], [0.6, 0.47], [0.36, 0.43]], 0.02, CHROM, s * 0.2));
    },
    chopper(B, K) {
      paar((s) => {
        B.rohr([V(s * 0.03, 1.0, -0.57), V(s * 0.05, 0.9, -0.3), V(s * 0.075, 0.76, 0.1), V(s * 0.1, 0.5, 0.42), V(s * 0.115, 0.34, 0.66)], 0.02, ALU, { seg: 8, laengs: 18 }); B.rohr([V(s * 0.03, 0.94, -0.56), V(s * 0.08, 0.5, -0.4), V(s * 0.1, 0.33, -0.28), V(s * 0.1, 0.31, 0.2), V(s * 0.115, 0.34, 0.66)], 0.018, ALU, { laengs: 18 });
        B.rund([[-0.014, 0], [-0.014, 0.034], [0.014, 0.034], [0.014, 0]], CHROM, s * 0.135, 0.34, 0.66, 8); B.rohr([V(s * 0.12, 0.6, 0.5), V(s * 0.13, 0.88, 0.58), V(s * 0.1, 1.13, 0.64), V(0, 1.18, 0.655)], 0.012, CHROM, { laengs: 16 });
        // zwei lange Rohre je Seite, hinten schräg angeschnitten
        B.rohr([V(s * 0.05, 0.82, s > 0 ? -0.33 : 0.24), V(s * 0.17, 0.76, s > 0 ? -0.38 : 0.2), V(s * 0.2, 0.5, s > 0 ? -0.3 : 0.05), V(s * 0.205, 0.43, 0.1), V(s * 0.21, 0.41, 0.5)], 0.03, CHROM, { seg: 10, laengs: 26 });
        B.haut([[0.32, 0.415, 0.032, 0.032, 0.032, 2], [0.42, 0.412, 0.048, 0.05, 0.05, 2], [0.95, 0.42, 0.052, 0.054, 0.054, 2], [1.0, 0.42, 0.045, 0.047, 0.047, 2]], CHROM, { seg: 16 }); B.S; });
      raste(B, 0.42, 0.45, 0.11); gehaeuse(B, 0.44, 0.0, 0.52, 0.28, 0.27);
      zylinder(B, V(0, 0.52, -0.06), V(0, 0.8, -0.28), 0.088, CHROM, 7); zylinder(B, V(0, 0.52, -0.02), V(0, 0.8, 0.2), 0.088, CHROM, 7); B.rund([[0, 0], [0, 0.085], [0.03, 0.085], [0.045, 0.07], [0.05, 0]], CHROM, 0.1, 0.72, -0.04, 22); B.rund([[0, 0], [0, 0.05], [0.006, 0.05], [0.006, 0]], SCHWARZ, 0.15, 0.72, -0.04, 18);      // V2 und Luftfilter
      B.stab(V(0, 0.92, -0.6), V(0, 1.1, -0.565), 0.034, 0.034, CHROM, 12);
      B.haut([[0.04, 0.84, 0.07, 0.03, 0.04, 2.6], [0.14, 0.815, 0.12, 0.03, 0.05, 3], [0.3, 0.805, 0.155, 0.035, 0.05, 3], [0.44, 0.86, 0.14, 0.05, 0.06, 2.8], [0.52, 0.93, 0.1, 0.05, 0.05, 2.6], [0.56, 0.95, 0.06, 0.03, 0.03, 2.4]], SCHWARZ, { seg: 18 }, [0, 0.45]); B.haut([[0.6, 1.04, 0.075, 0.1, 0.1, 2.8], [0.63, 1.045, 0.08, 0.105, 0.105, 2.8], [0.65, 1.05, 0.06, 0.09, 0.09, 2.6]], SCHWARZ, { seg: 16 }, [0, 0.45]);
      B.haut([[-0.835, 0.92, 0.082, 0.082, 0.082, 2], [-0.79, 0.92, 0.086, 0.086, 0.086, 2], [-0.72, 0.92, 0.06, 0.06, 0.06, 2], [-0.68, 0.92, 0.02, 0.02, 0.02, 2]], CHROM, { seg: 20 }); B.stab(V(0, 0.92, -0.72), V(0, 0.93, -0.6), 0.014, 0.014, CHROM);
      paar((s) => { B.haut([[0, 0, 0.02, 0.02, 0.02, 2], [0.02, 0, 0.022, 0.022, 0.022, 2]].map((q) => [q[0] + 0.86, 0.66, q[2], q[3], q[4], 2]), 0xff9a1f, { seg: 10, hart: true }); B.kiste(CHROM, 0.012, 0.16, 0.03, s * 0.15, 0.52, 0.72, -0.5); });
      B.haut([[-0.3, 1.105, 0.018, 0.02, 0.02, 2], [-0.2, 1.125, 0.03, 0.02, 0.02, 2.4], [-0.08, 1.1, 0.02, 0.018, 0.02, 2]], CHROM, { seg: 12 });                                                                            // Tankkonsole
      K.haut([[-0.53, 1.02, 0.04, 0.03, 0.04, 2.2], [-0.45, 1.01, 0.1, 0.075, 0.075, 2.3], [-0.3, 0.99, 0.163, 0.12, 0.1, 2.3], [-0.16, 0.965, 0.168, 0.12, 0.095, 2.3], [-0.02, 0.91, 0.115, 0.08, 0.07, 2.2], [0.09, 0.865, 0.04, 0.03, 0.03, 2]], WEISS, { seg: 22 });
      K.bogen({ r: 0.405, b: 0.148, von: 0.12, bis: 2.25, woelb: 0.06, spitz: 0.8, spitzVon: 0.72, seg: 22, quer: 10 }, WEISS, 0.34, 0.66);
      B.bogen({ r: 0.409, b: 0.022, von: 0.2, bis: 2.2, woelb: 0.001, spitz: 1, spitzVon: 1, seg: 20, quer: 2 }, F.weiss, 0.34, 0.66);
    },
    quad(B, K) {
      paar((s) => {
        B.rohr([V(s * 0.12, 0.62, -0.72), V(s * 0.2, 0.42, -0.6), V(s * 0.2, 0.38, 0.0), V(s * 0.2, 0.42, 0.5), V(s * 0.15, 0.62, 0.66)], 0.022, ALU, { laengs: 20 }); B.rohr([V(s * 0.12, 0.62, -0.72), V(s * 0.14, 0.7, -0.2), V(s * 0.14, 0.66, 0.3), V(s * 0.15, 0.62, 0.66)], 0.018, ALU, { laengs: 14 });
        [-0.62, 0.52].forEach((z) => { B.stab(V(s * 0.18, 0.4, z - 0.11), V(s * 0.38, 0.3, z), 0.016, 0.014, SCHWARZ); B.stab(V(s * 0.18, 0.4, z + 0.11), V(s * 0.38, 0.3, z), 0.016, 0.014, SCHWARZ); B.stab(V(s * 0.16, 0.52, z), V(s * 0.38, 0.35, z), 0.012, 0.012, CHROM); federbein(B, V(s * 0.17, 0.66, z + (z < 0 ? 0.05 : -0.05)), V(s * 0.34, 0.36, z), 0.032, F.feder); });
        B.haut([[-0.3, 0.29, 0.08, 0.02, 0.02, 4], [-0.22, 0.285, 0.1, 0.02, 0.02, 4], [0.14, 0.285, 0.1, 0.02, 0.02, 4], [0.22, 0.3, 0.08, 0.02, 0.02, 4]].map((q) => q), MATT, { seg: 12 }); B.kiste(MATT, 0.17, 0.025, 0.42, s * 0.32, 0.3, -0.05); for (let i = 0; i < 6; i++) B.kiste(ALU, 0.14, 0.008, 0.014, s * 0.32, 0.317, -0.2 + i * 0.06);
        B.haut([[-0.015, 0, 0.055, 0.04, 0.04, 2.6], [0.012, 0, 0.066, 0.05, 0.05, 2.6]].map((q) => [q[0] - 0.79, 0.7, q[2], q[3], q[4], q[5]]), SCHWARZ, { seg: 12, hart: true });
        [0.09, -0.02, -0.13].forEach((d) => B.stab(V(s * 0.27, 0.84, 0.62 + d), V(0, 0.84, 0.62 + d), 0.008, 0.008, SCHWARZ)); B.rohr([V(s * 0.27, 0.84, 0.45), V(s * 0.28, 0.84, 0.74), V(0, 0.84, 0.78)], 0.012, SCHWARZ); B.stab(V(s * 0.2, 0.7, 0.55), V(s * 0.22, 0.84, 0.55), 0.01, 0.01, SCHWARZ);
        B.rohr([V(s * 0.16, 0.42, -0.72), V(s * 0.2, 0.5, -0.88), V(s * 0.16, 0.66, -0.9), V(0, 0.69, -0.91)], 0.016, ALU, { laengs: 14 }); B.stab(V(s * 0.19, 0.5, -0.88), V(0, 0.5, -0.89), 0.013, 0.013, ALU);
      });
      B.stab(V(-0.4, 0.3, 0.52), V(0.4, 0.3, 0.52), 0.02, 0.02, GRAU, 10); gehaeuse(B, 0.46, 0.0, 0.46, 0.28, 0.3); zylinder(B, V(0, 0.56, -0.06), V(0, 0.68, -0.09), 0.08, MOTOR, 4);
      B.haut([[-0.04, 0.8, 0.07, 0.03, 0.05, 2.8], [0.06, 0.785, 0.11, 0.035, 0.06, 3], [0.26, 0.775, 0.14, 0.035, 0.06, 3.2], [0.42, 0.8, 0.14, 0.04, 0.06, 3], [0.5, 0.81, 0.09, 0.03, 0.05, 2.8]], SCHWARZ, { seg: 18 }, [0, 0.5]);
      B.rohr([V(0.05, 0.62, -0.15), V(0.18, 0.56, -0.12), V(0.21, 0.5, 0.15), V(0.2, 0.55, 0.45)], 0.02, CHROM, { laengs: 16 }); B.stab(V(0.2, 0.55, 0.42), V(0.2, 0.62, 0.78), 0.045, 0.045, ALU, 14); B.stab(V(0.2, 0.62, 0.78), V(0.2, 0.628, 0.82), 0.04, 0.026, SCHWARZ, 14);
      K.haut([[-0.82, 0.66, 0.1, 0.05, 0.06, 3], [-0.76, 0.69, 0.17, 0.08, 0.1, 3], [-0.6, 0.73, 0.21, 0.1, 0.12, 2.8], [-0.42, 0.78, 0.18, 0.1, 0.12, 2.6], [-0.22, 0.81, 0.14, 0.09, 0.12, 2.5], [-0.04, 0.79, 0.1, 0.05, 0.08, 2.5]], WEISS, { seg: 20 }); K.haut([[0.3, 0.71, 0.14, 0.03, 0.05, 3], [0.5, 0.725, 0.18, 0.045, 0.06, 3], [0.7, 0.73, 0.17, 0.045, 0.06, 3], [0.82, 0.72, 0.1, 0.02, 0.04, 2.8]], WEISS, { seg: 16 });
      paar((s) => { K.bogen({ r: 0.385, b: 0.165, von: 0.5, bis: 2.5, woelb: 0.05, spitz: 0.75, spitzVon: 0.9, seg: 16, quer: 7 }, WEISS, 0.32, -0.62, s * 0.4); K.bogen({ r: 0.385, b: 0.165, von: 0.55, bis: 2.6, woelb: 0.05, spitz: 0.9, spitzVon: 0.75, seg: 16, quer: 7 }, WEISS, 0.32, 0.52, s * 0.4); K.haut([[-0.02, 0, 0.09, 0.03, 0.03, 3], [0.02, 0, 0.09, 0.03, 0.03, 3]].map((q) => [q[0] - 0.62, 0.69, q[2], q[3], q[4], 3]), WEISS, { seg: 10, hart: true }); });
    },
  };
  /** Lenkgruppen der anderen Typen; relativ zum Ursprung gebaut (motoTypen.js verschiebt). */
  function lenk(typ, t, achT, S, K) {
    const B = bau(), gr = t.grip; void S;
    if (typ === 'quad') {
      B.stab(V(0, 0.62, -0.46), V(0, gr.y - 0.02, -0.4), 0.022, 0.022, SCHWARZ, 10); B.rohr([V(-gr.x - 0.05, gr.y, gr.z), V(-0.16, gr.y + 0.005, gr.z - 0.01), V(-0.07, gr.y - 0.03, gr.z - 0.01), V(0.07, gr.y - 0.03, gr.z - 0.01), V(0.16, gr.y + 0.005, gr.z - 0.01), V(gr.x + 0.05, gr.y, gr.z)], 0.0125, ALU, { laengs: 26 });
      paar((s) => griff(B, s, gr.x, gr.y, gr.z, 0.06)); B.haut([[-0.5, gr.y + 0.01, 0.07, 0.03, 0.03, 2.6], [-0.46, gr.y + 0.04, 0.095, 0.045, 0.04, 2.6], [-0.4, gr.y + 0.05, 0.085, 0.03, 0.04, 2.6]], SCHWARZ, { seg: 16 }); B.haut([[-0.405, gr.y + 0.055, 0.05, 0.022, 0.022, 2], [-0.392, gr.y + 0.055, 0.05, 0.022, 0.022, 2]], GLAS, { seg: 14, hart: true });
      return { S: B.S, K };
    }
    const ch = typ === 'chopper', sp = ch ? 0.1 : 0.085, rake = Math.atan2(t.ach[1], t.ach[0]);
    paar((s) => {
      B.stab(achT(t, -0.01, s * sp), achT(t, t.gabel * 0.55, s * sp), 0.019, 0.019, CHROM, 10); if (ch) B.stab(achT(t, -0.03, s * sp), achT(t, t.gabel * 0.4, s * sp), 0.028, 0.028, CHROM, 12); else B.stab(achT(t, t.gabel * (typ === 'roller' ? 0.5 : 0.42), s * sp), achT(t, t.gabel, s * sp), 0.028, 0.028, typ === 'roller' ? ALU : GOLD, 12);
      B.stab(achT(t, t.gabel * 0.4, s * sp), achT(t, t.gabel, s * sp), ch ? 0.021 : 0.02, ch ? 0.021 : 0.02, CHROM, 10); const u = achT(t, 0.0, s * sp); B.kiste(ALU, 0.036, 0.08, 0.05, u.x, u.y, u.z, rake, 0, 0, 0.01);
      const bz = achT(t, 0.12, s * (sp - 0.002), 0, 0.045); if (!ch) B.kiste(typ === 'superbike' ? GOLD : MOTOR, 0.034, 0.085, 0.045, bz.x, bz.y, bz.z, rake, 0, 0, 0.01);        // Bremszange
    });
    const plat = (s) => { const p = achT(t, s); B.kiste(ch ? CHROM : ALU, sp * 2 + 0.07, 0.03, 0.07, p.x, p.y, p.z, rake, 0, 0, 0.011); }; plat(t.gabel); plat(t.gabel * 0.76); const top = achT(t, t.gabel);
    if (typ === 'superbike') paar((s) => { B.rohr([achT(t, t.gabel * 0.96, s * sp), V(s * 0.13, gr.y, gr.z - 0.01), V(s * 0.29, gr.y - 0.006, gr.z + 0.012)], 0.013, ALU); griff(B, s, gr.x + 0.01, gr.y, gr.z, 0.05); });
    if (typ === 'roller') { B.stab(top, V(0, gr.y, gr.z - 0.02), 0.024, 0.024, SCHWARZ); B.stab(V(-0.36, gr.y, gr.z), V(0.36, gr.y, gr.z), 0.013, 0.013, CHROM); paar((s) => griff(B, s, gr.x, gr.y, gr.z, 0.05)); }
    if (ch) paar((s) => { B.rohr([achT(t, t.gabel, s * 0.05, 0.02), achT(t, t.gabel, s * 0.12, 0.1), V(s * 0.24, gr.y - 0.08, gr.z - 0.09), V(s * 0.29, gr.y - 0.01, gr.z - 0.04), V(s * 0.42, gr.y, gr.z + 0.01)], 0.0135, CHROM, { laengs: 24, seg: 9 }); griff(B, s, gr.x + 0.02, gr.y - 0.002, gr.z - 0.012, 0.04); spiegel(B, s, 0.28, gr.y, gr.z - 0.03, 0.09, 0.12, CHROM); });
    const f = (o) => { const p = t.pv, b = bau(); b.bogen(Object.assign({ r: t.radV + 0.035, b: t.bV / 2 + 0.018, von: 0.75, bis: 2.7, woelb: 0.05, spitz: 0.6, spitzVon: 0.8, seg: 18, quer: 8 }, o), WEISS, p[0], p[1]); return b.S; };
    return { S: B.S, K: typ === 'roller' ? f({ r: t.radV + 0.03, b: 0.09, von: 0.3, bis: 2.8, woelb: 0.08 }) : typ === 'superbike' ? f({}) : f({ von: 0.9, bis: 2.2, b: 0.062, r: t.radV + 0.025 }) };
  }
  function lichtTyp(typ, t) { const g = new THREE.SphereGeometry(1, 16, 8), m = { superbike: [0.045, 0.026, 0.03], roller: [0.066, 0.058, 0.022], chopper: [0.074, 0.074, 0.02], quad: [0.05, 0.036, 0.02] }[typ]; g.scale(m[0], m[1], m[2]); const L = t.licht;
    const zwei = typ === 'superbike' || typ === 'quad'; if (!zwei) { g.translate(L[0], L[1], L[2]); return g; }
    const B = W.sammler(), x = typ === 'quad' ? 0.1 : 0.07; [-1, 1].forEach((s) => B.add(g.clone(), new THREE.Matrix4().makeTranslation(s * x, L[1], L[2]), WEISS)); return B.geo(); }

  R.Moto.form = { geo: (k) => (GEO[k] ? einmal(k, GEO[k]) : undefined), reifen, felge, fahrer, stab, lenk, lichtTyp, typ: (n) => { if (!TYP[n]) return null; const B = bau(), K = bau(); TYP[n](B, K); return { teile: B.S, karo: K.S }; } };
})();
