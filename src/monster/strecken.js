// ============================================================
// Monster Show – Rennen auf den Strecken des Autorennens. Straße und Landschaft bleiben, die Hindernisse sind eigene:
//   PLATT     Schrottautos, Busse (werden flach, geben Turbo) · KAPUTT  Kisten und ein Themen-Hindernis je Strecke (Heuballen, Kaktus, Dino-Ei …), zerspringen sofort
//   SPRUNG    Erdrampen (mit Autos dahinter), Bodenwellen, dicke Baumstämme quer über die Straße · SCHLAMM  spritzt, bremst kaum
//   Grundregel: nichts hält einen Truck auf. Computer-Trucks fahren mit derselben Physik.
// Rechnen: arena.js schritt() mit eigener Welt (huegel/autos in Weltkoordinaten, frei = keine Arenawand); k.y = Höhe ÜBER der Straße, kommt nach dem normalen Fahrschritt dazu.
// Verteilung: fest je Strecke (kein Zufall zur Laufzeit), hält Abstand zu Start, Looping, Kreuzung, Gabelung; Rampen nur auf Geraden und nicht in Tunneln.
// ============================================================
(function () {
  const R = window.Rennspiel;
  if (window.MONSTER !== true || !R || !R.Spiel || !R.Monster || !R.Monster.festBau) return;
  const M = R.Monster, A = M.arena, P = R.Spiel.prototype, F = M.festBau, Bau = M.Bau, MASS = M.BAHN_MASS, X = R.Grafik && R.Grafik.Effekte;
  const huelle = (n, fn) => { const alt = P[n]; P[n] = function (...a) { return fn.call(this, (...b) => alt.apply(this, b.length ? b : a), ...a); }; };
  let saat = 5; const z = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, zw = (a, b) => a + (b - a) * z();

  // ---------- Hindernis-Arten ----------
  const ART = {
    auto: { L: 4.5 * MASS, B: 1.85 * MASS, H: 1.48 * MASS, punkte: 100 }, bus: { L: 11 * MASS, B: 2.55 * MASS, H: 3.0 * MASS, punkte: 300 },      // gleicher Maßstab wie die Trucks (Stadion : Strecke = 1 : MASS)
    kiste: { L: 1.5, B: 3.4, H: 2.4, punkte: 80, bricht: true, teile: [0xb9814a, 0x8a5a2c, 0xd9a566] },
    stamm: { L: 1.1, B: 11, H: 0.95, punkte: 0, hart: true, hopp: 6.2 }, schlamm: { L: 7, B: 5, H: 0, punkte: 0, flach: true },
  };
  // Themen-Hindernis: Maße, Trümmerfarben, Bau
  const THEMA = {
    wiese: [{ L: 1.9, B: 2.4, H: 1.9 }, [0xe8c65a, 0xc99f36], (b) => { b.rohr(0xe2bd4e, 0.95, 2.3, 0, 0.95, 0, 0, 0, Math.PI / 2, 14); b.paar((s) => { b.rohr(0xc79a35, 0.7, 0.04, s * 1.16, 0.95, 0, 0, 0, Math.PI / 2, 12); b.rohr(0xf1d57c, 0.35, 0.06, s * 1.17, 0.95, 0, 0, 0, Math.PI / 2, 10); }); }],
    wald: [{ L: 1.8, B: 3.2, H: 1.8 }, [0x8a5a2f, 0xd8a868], (b) => { [[-0.55, 0.42], [0.55, 0.42], [0, 1.28]].forEach(([q, y]) => { b.rohr(0x6b4526, 0.46, 3.0, 0, y, q, 0, 0, Math.PI / 2, 10); b.paar((s) => b.rohr(0xe0b67c, 0.38, 0.04, s * 1.51, y, q, 0, 0, Math.PI / 2, 10)); }); }],
    wueste: [{ L: 1.4, B: 2.4, H: 3.2 }, [0x3f9448, 0x6cc06a, 0xff6fa8], (b) => { b.rohr(0x3f9448, 0.45, 2.8, 0, 1.4, 0, 0, 0, 0, 10); b.kugel(0x3f9448, 0.45, 0, 2.8, 0); b.paar((s) => { b.rohr(0x3f9448, 0.26, 0.8, s * 0.7, 1.4 + s * 0.2, 0, 0, 0, Math.PI / 2, 8); b.rohr(0x3f9448, 0.26, 1.0, s * 1.05, 1.9 + s * 0.2, 0, 0, 0, 0, 8); b.kugel(0x3f9448, 0.26, s * 1.05, 2.4 + s * 0.2, 0); }); b.kugel(0xff6fa8, 0.24, 0, 3.25, 0); }],
    fantasie: [{ L: 2.2, B: 2.2, H: 2.2 }, [0xff4d8d, 0xffd23a, 0x4da6ff], (b) => { b.box(0xff4d8d, 2.1, 1.9, 2.1, 0, 0.95, 0); b.box(0xffd23a, 2.16, 1.94, 0.4, 0, 0.96, 0); b.box(0xffd23a, 0.4, 1.95, 2.16, 0, 0.965, 0); b.paar((s) => b.kugel(0xffd23a, 0.4, s * 0.38, 2.15, 0, 1.2, 0.7, 0.6)); }],
    dino: [{ L: 1.9, B: 1.9, H: 2.5 }, [0xf4ead0, 0xb7d58a, 0xffd23a], (b) => { b.kugel(0xf4ead0, 0.95, 0, 1.2, 0, 1, 1.3, 1); [[0.6, 1.6, 0.55], [-0.7, 1.1, 0.5], [0.1, 0.7, -0.85], [0.3, 1.9, -0.6], [-0.5, 1.8, -0.45], [0.8, 0.9, -0.2]].forEach((q) => b.kugel(0x7fae52, 0.27, q[0], q[1], q[2])); }],
    alpen: [{ L: 1.8, B: 1.8, H: 2.9 }, [0xffffff, 0xe6f0fa, 0xff8a2a], (b) => { b.kugel(0xffffff, 0.92, 0, 0.8, 0); b.kugel(0xffffff, 0.66, 0, 1.95, 0); b.kugel(0xffffff, 0.46, 0, 2.75, 0); b.kegel(0xff8a2a, 0.1, 0.6, 0, 2.75, 0.65, Math.PI / 2, 0, 0, 6); b.paar((s) => b.kugel(0x17181a, 0.07, s * 0.17, 2.9, 0.42)); b.rohr(0x17181a, 0.5, 0.08, 0, 3.12, 0); b.rohr(0x17181a, 0.33, 0.5, 0, 3.38, 0); b.rohr(0xe23b2e, 0.5, 0.18, 0, 2.38, 0); }],
    formel1: [{ L: 1.5, B: 3.4, H: 1.9 }, [0x26292e, 0xe23b2e, 0xffffff], (b) => { for (let i = 0; i < 4; i++) for (let y = 0; y < 4; y++) b.rohr((i + y) % 2 ? 0xe23b2e : 0xffffff, 0.44, 0.44, -1.32 + i * 0.88, 0.23 + y * 0.46, 0, 0, 0, 0, 12); }],
    mond: [{ L: 1.8, B: 2.2, H: 2.8 }, [0x7dffe0, 0xb07bff, 0xffffff], (b) => { b.kegel(0x7dffe0, 0.55, 2.8, 0, 1.4, 0, 0, 0, 0, 6); b.kegel(0xb07bff, 0.4, 2.0, 0.65, 0.95, 0.2, 0, 0, -0.3, 6); b.kegel(0x6fd0ff, 0.4, 1.8, -0.65, 0.85, -0.1, 0, 0, 0.35, 6); }],
    ozean: [{ L: 1.7, B: 2.4, H: 1.8 }, [0xffd23a, 0x8a5a2c, 0xffe98a], (b) => { b.box(0x8a5a2c, 2.3, 1.0, 1.5, 0, 0.5, 0); b.rohr(0x9c6a36, 0.74, 2.3, 0, 1.0, 0, 0, 0, Math.PI / 2, 14); b.paar((s) => b.box(0xffd23a, 0.18, 1.06, 1.56, s * 0.7, 0.53, 0)); b.box(0xffd23a, 0.4, 0.5, 0.1, 0, 0.95, 0.76); }],
    regenbogen: [{ L: 1.4, B: 2.0, H: 3.2 }, [0xff4d6d, 0xffe14a, 0x4da6ff, 0x4cd97b], (b) => { b.rohr(0xffffff, 0.12, 2.0, 0, 1.0, 0); [0xff4d6d, 0xffe14a, 0x4cd97b, 0x4da6ff].forEach((f, i) => b.rohr(f, 0.98 - i * 0.24, 0.3 + i * 0.05, 0, 2.3, 0, Math.PI / 2, 0, 0, 18)); }],
  };
  const NAME = { wiese: 'Heuballen', wald: 'Holzstapel', wueste: 'Kaktus', fantasie: 'Geschenk', dino: 'Dino-Ei', alpen: 'Schneemann', formel1: 'Reifenstapel', mond: 'Kristall', ozean: 'Schatzkiste', regenbogen: 'Lutscher' };
  const STAUB = { wueste: [[0.9, 0.76, 0.52], [0.96, 0.88, 0.7]], alpen: [[0.9, 0.93, 0.97], [1, 1, 1]], mond: [[0.7, 0.7, 0.74], [0.85, 0.85, 0.9]], ozean: [[0.7, 0.9, 0.95], [0.9, 1, 1]], regenbogen: [[1, 0.8, 0.95], [1, 1, 1]] }, STAUB_STD = [[0.68, 0.55, 0.38], [0.84, 0.76, 0.62]];
  const themaVon = (st) => (st.daten.formel1 ? 'formel1' : st.daten.thema);

  // ---------- Verteilen ----------
  function verteilen(st) {
    const sp = st.spline, L = sp.laenge, th = themaVon(st), T = THEMA[th] || THEMA.wiese, B = Object.assign({ punkte: 120, bricht: true, teile: T[1] }, T[0]);
    ART.thema = B;
    const w = { autos: [], huegel: [], schlamm: [], zeit: 0, rest: 1, vorbei: false, ereignisse: [], frei: 55, rad: { x: A.rad.x * MASS, z: A.rad.z * MASS } };
    let n = 17 + Math.round(L); const rnd = () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
    const kopfBei = (s) => { const p = sp.punktBei(s); return Math.atan2(-p.tx, -p.tz); }, drehung = (a, b) => Math.abs(R.Vehicle.winkelDiff(kopfBei(b), kopfBei(a)));
    const breit = (s) => (st.breiteBei ? st.breiteBei(s) : st.breite), nahe = (l, s, d) => (l || []).some((q) => Math.abs(sp.differenzS(s, q.s !== undefined ? q.s : (q.s0 + q.s1) / 2)) < d + (q.s1 !== undefined ? Math.abs(sp.differenzS(q.s1, q.s0)) / 2 : 0));
    const frei = (s) => !nahe(st.loopings, s, 75) && !st.kreuzungNah(s, 28) && !nahe(st.gabelungen, s, 22) && !nahe(st.ueberfuehrungen, s, 30) && !nahe(st.dinos, s, 14);
    const ding = (typ, s, q, dreh) => { const D = ART[typ], p = sp.punktBei(s), k = kopfBei(s) + (dreh || 0); w.autos.push({ nr: w.autos.length, typ, s, q, x: p.x + p.nx * q, z: p.z + p.nz * q, y: st.hoeheBeiS(sp.wrapS(s), q), neig: Math.atan2(st.hoeheBeiS(sp.wrapS(s + 2), q) - st.hoeheBeiS(sp.wrapS(s - 2), q), 4), kopf: k, dreh: dreh || 0, L: D.L, B: D.B, H: D.H, punkte: D.punkte, hart: D.hart, hopp: D.hopp, bricht: D.bricht, p: 0, platt: false, zeit: 0, fall: 0 }); return w.autos[w.autos.length - 1]; };
    const huegel = (H, s, q) => { const p = sp.punktBei(s); w.huegel.push(Object.assign({ x: p.x + p.nx * q, z: p.z + p.nz * q, kopf: kopfBei(s), s, q, weit: H.laenge / 2 + H.breite + 4 }, H)); };
    const quer = () => Math.PI / 2 + zw2(-0.15, 0.15), zw2 = (a, b) => a + (b - a) * rnd();
    const BAUEN = {
      rampe(s) { const b = breit(s), S = rnd() < 0.5 ? -1 : 1, bus = rnd() < 0.35; huegel({ typ: 'rampe', laenge: 11, hinten: 2.5, breite: Math.min(7, b * 0.52), h: 2.5 }, s, S * b * 0.22);
        if (bus) ding('bus', s + 12, S * b * 0.2, Math.PI / 2); else for (let i = 0; i < 3; i++) ding('auto', s + 10 + i * 4.2, S * b * 0.22, quer());
        ding('thema', s + 6, -S * b * 0.28); return 62; },
      wellen(s) { const b = breit(s); for (let i = 0; i < 4; i++) huegel({ typ: 'tisch', laenge: 7, flach: 0.6, breite: b - 1.5, h: 0.75 }, s + i * 8.5, 0); ding('thema', s + 40, 0); return 58; },
      stamm(s) { const b = breit(s), a = ding('stamm', s, 0); a.B = b * 0.94; if (rnd() < 0.55) { const c = ding('stamm', s + 24, 0); c.B = b * 0.94; } return 56; },
      autos(s) { const b = breit(s); for (let i = 0; i < 4; i++) ding('auto', s + i * 7, (i % 2 ? 1 : -1) * zw2(0.1, 0.32) * b, zw2(-1.2, 1.2)); return 48; },
      bus(s) { const b = breit(s), S = rnd() < 0.5 ? -1 : 1; ding('bus', s, S * b * 0.2, zw2(-0.3, 0.3)); ding('thema', s + 11, -S * b * 0.26); ding('auto', s + 17, S * b * 0.1, quer()); return 48; },
      kisten(s) { const b = breit(s), m = Math.floor((b - 1) / 3.6); for (let i = 0; i < m; i++) ding('kiste', s, (i - (m - 1) / 2) * 3.6); return 40; },
      thema(s) { const b = breit(s); for (let i = 0; i < 5; i++) ding('thema', s + i * 6, (i % 2 ? 1 : -1) * zw2(0.05, 0.34) * b); return 50; },
      schlamm(s) { const b = breit(s), S = rnd() < 0.5 ? -1 : 1; ding('schlamm', s, S * b * 0.2); ding('schlamm', s + 9, -S * b * 0.18); ding('auto', s + 20, S * b * 0.15, quer()); return 46; },
    };
    // Rampen und Stämme zuerst auf die geradesten Stücke merken (kurvige Strecken bekämen sonst keine)
    const gut = []; for (let q = 70; q < L - 90; q += 6) { let ok = true; for (let d = -4; d <= 56; d += 6) { const u = sp.wrapS(q + d); if (!frei(u) || st.imTunnel(u, 6) || st.brueckeBei(u, 6)) ok = false; } const k = drehung(q - 6, q + 24) + drehung(q + 24, q + 48); if (ok && k < 0.62) gut.push([k, q]); }
    gut.sort((a, b) => a[0] - b[0]); const plan = []; for (const [, q] of gut) if (plan.length < L / 260 && plan.every((x) => Math.abs(x - q) > 150)) plan.push(q); plan.sort((a, b) => a - b);
    const FOLGE = ['autos', 'stamm', 'thema', 'schlamm', 'kisten', 'wellen', 'bus', 'stamm', 'thema']; let i = 0, s = 62;
    while (s < L - 85) {
      if (plan.length && s > plan[0] - 48) { const q = plan.shift(); if (s <= q + 6) { s = q + BAUEN.rampe(q) + zw2(4, 14); continue; } }
      const art = FOLGE[i % FOLGE.length], hoch = art === 'rampe' || art === 'wellen' || art === 'stamm', len = 55;
      let ok = true; for (let d = -4; d <= len; d += 8) if (!frei(sp.wrapS(s + d))) ok = false;
      if (!ok) { s += 14; continue; }
      const tunnel = st.imTunnel(s, 45) || st.imTunnel(s + 40, 30), kurve = drehung(s - 6, s + (art === 'rampe' ? 58 : 34)), bruecke = st.brueckeBei(s, 12) || st.brueckeBei(s + 20, 12);
      let a = art; if (hoch && (tunnel || bruecke || kurve > (art === 'rampe' ? 0.3 : 0.5))) { a = ['autos', 'kisten', 'thema', 'bus'][i % 4]; if (drehung(s, s + 80) < 0.3 && !tunnel) { /* gleich dahinter kommt die nächste Gelegenheit */ } }
      s += BAUEN[a](s) + zw2(6, 20); i++;
    }
    w.trucks = []; return w;
  }

  // ---------- Bauen ----------
  function rampenNetz(st, H) {
    const sp = st.spline, b = H.breite + 3.4, l0 = -H.laenge / 2 - 0.1, l1 = H.laenge / 2 + (H.hinten || 0) + 0.1, nx = 12, nz = H.typ === 'rampe' ? 26 : 16, p = [], uv = [], col = [], idx = [], f = new THREE.Color(), s = Math.sin(H.kopf), c = Math.cos(H.kopf);
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const u = l0 + (l1 - l0) * i / nz, q = -b / 2 + b * j / nx, x = H.x - u * s + q * c, zz = H.z - u * c - q * s, h = M.einHuegel(H, x, zz), n = sp.naechster(x, zz);
      p.push(x, st.hoeheBeiS(n.s, n.seitenabstand) + h + (h > 0 ? 0.1 : -0.12), zz); uv.push(x / 6, zz / 6); f.setHex(0xffffff).multiplyScalar(0.8 + 0.25 * h / H.h); if (H.typ === 'rampe' && h > H.h * 0.84) f.lerp(new THREE.Color(0xffa51f), 0.85); col.push(f.r, f.g, f.b); }
    for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const a = i * (nx + 1) + j, d = a + nx + 1; idx.push(a, a + 1, d, d, a + 1, d + 1); } return { p, uv, col, idx };
  }
  const bus = {};
  function formen(th) {
    const T = THEMA[th] || THEMA.wiese, b = (fn) => { const q = new Bau(); fn(q); return q.geo(); };
    return { thema: b(T[2]),
      kiste: b((q) => { [[-1.12, 0.55, 0], [0, 0.55, 0.05], [1.12, 0.55, -0.04], [-0.56, 1.65, 0.03], [0.58, 1.65, -0.03]].forEach(([x, y, zz], i) => { q.box(i % 2 ? 0xb9814a : 0xc8925a, 1.05, 1.05, 1.05, x, y, zz); q.paar((s) => { q.box(0x7a4f27, 1.09, 0.14, 1.09, x, y + s * 0.45, zz); q.box(0x7a4f27, 0.14, 1.07, 1.09, x + s * 0.46, y, zz); }); }); }),
      stamm: b((q) => { q.rohr(0x6b4526, 0.52, 1, 0, 0.45, 0, 0, 0, Math.PI / 2, 14); q.paar((s) => q.rohr(0xe0b67c, 0.44, 0.01, s * 0.502, 0.45, 0, 0, 0, Math.PI / 2, 14)); [-0.3, 0.05, 0.33].forEach((x, i) => q.box(i % 2 ? 0x3f7c3a : 0x59983f, 0.09, 0.12, 0.7, x, 0.95, 0)); }) };
  }
  M.bahnBauen = function (sp) {
    const st = sp.strecke, th = themaVon(st), w = verteilen(st), g = new THREE.Group(); g.name = 'MonsterBahn'; M.bahn = w; w.g = g; w.th = th; st.radBodenPose = undefined; w.thema = NAME[th] || 'Hindernis';
    // Rampen + Wellen (1 Netz)
    const p = [], uv = [], col = [], idx = []; w.huegel.forEach((H) => { const n = p.length / 3, r = rampenNetz(st, H); r.p.forEach((v) => p.push(v)); r.uv.forEach((v) => uv.push(v)); r.col.forEach((v) => col.push(v)); r.idx.forEach((v) => idx.push(v + n)); });
    if (p.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: M.welt.bodenTextur(), vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = m.castShadow = true; m.name = 'MonsterRampen'; g.add(m); }
    // Hindernisse (je Art 1 Instanz-Mesh)
    w.netze = {}; const fo = formen(th), farbe = new THREE.Color();
    ['auto', 'bus'].forEach((t) => M.schrott.VARIANTEN[t].forEach((v) => { const l = w.autos.filter((a) => a.typ === t && M.schrott.variante(t, a.nr) === v); if (!l.length) return; const im = M.schrott.netz(v, l.length, MASS); im.castShadow = im.receiveShadow = true; l.forEach((a, i) => im.setColorAt(i, farbe.setHex(v === 'schulbus' ? 0xffb414 : v === 'stadtbus' ? [0xd8372b, 0x2f77d0][i % 2] : M.welt.LACK[(a.nr * 5) % M.welt.LACK.length]))); w.netze[v] = { im, l }; g.add(im); }));
    Object.keys(fo).forEach((t) => { const l = w.autos.filter((a) => a.typ === t); if (!l.length) { fo[t].dispose(); return; } const im = new THREE.InstancedMesh(fo[t], new THREE.MeshLambertMaterial({ vertexColors: true }), l.length); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.name = 'Monster_' + t;
      l.forEach((a, i) => im.setColorAt(i, farbe.setHex(0xffffff))); w.netze[t] = { im, l }; g.add(im); });
    const sl = w.autos.filter((a) => a.typ === 'schlamm'); w.autos = w.autos.filter((a) => a.typ !== 'schlamm'); w.autos.forEach((a, i) => { a.nr = i; }); w.schlamm = sl;
    if (sl.length) { const c = new THREE.CircleGeometry(1, 26); c.rotateX(-Math.PI / 2); const q = c.attributes.position; for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), f = 0.86 + 0.14 * Math.sin(a * 5 + 1); q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f); }
      const im = new THREE.InstancedMesh(c, new THREE.MeshPhongMaterial({ color: th === 'alpen' ? 0x9fc4dd : th === 'ozean' ? 0x2f6f5c : 0x4a2f18, specular: 0x887766, shininess: 60, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), sl.length), m = new THREE.Matrix4(); sl.forEach((a, i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(a.x, a.y + 0.11, a.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(a.neig, a.kopf, 0, 'YXZ')), new THREE.Vector3(a.B / 2, 1, a.L / 2)))); im.receiveShadow = true; im.frustumCulled = false; g.add(im); }
    // Trümmer
    const tr = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.16, 0.3), new THREE.MeshLambertMaterial({ color: 0xffffff }), 130), m0 = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 130; i++) { tr.setMatrixAt(i, m0); tr.setColorAt(i, farbe.setHex(0xffffff)); } tr.frustumCulled = false; g.add(tr); w.tr = tr; w.teile = Array.from({ length: 130 }, () => ({ t: 0 })); w.tn = 0;
    // Fest: Bögen „JONAS …“ über der Straße, Flugzeug, Feuerwerk
    boegen(st, g); w.fk = new THREE.Group(); g.add(w.fk); w.F = F.flugzeug(w.fk); w.K = F.feuerwerk(g); w.K.welt = true; F.fliegen(w.F, 0, 0); { const q = st.spline.punktBei(40); w.fk.position.set(q.x, st.hoeheBeiS(40, 0), q.z); }
    zeichneDinge(w, true); sp.szene.add(g);
  };
  function boegen(st, g) {
    const sp = st.spline, L = sp.laenge, orte = [34, L * 0.36, L * 0.68].map((s0) => { for (let d = 0; d < 260; d += 10) { const s = sp.wrapS(s0 + d); if (!st.imTunnel(s, 25) && !st.brueckeBei(s, 10) && !st.kreuzungNah(s, 22) && !(st.loopings || []).some((l) => Math.abs(sp.differenzS(s, l.s)) < 60) && !(st.ueberfuehrungen || []).some((u) => Math.abs(sp.differenzS(s, u.s !== undefined ? u.s : (u.s0 + u.s1) / 2)) < 60)) return s; } return null; }).filter((s) => s !== null);
    const tex = F.leinwand(1024, 190, (c, w, h) => { c.fillStyle = '#ffc21a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d2a78'; c.fillRect(14, 14, w - 28, h - 28); F.schrift(c, '★ JONAS MONSTER-RENNEN ★', w / 2, h / 2 + 4, 84, w - 70, '#ffd23a', '#c1260f'); }), b = new Bau(), pos = [], uv = [], idx = [];
    orte.forEach((s) => { const p = sp.punktBei(s), br = (st.breiteBei ? st.breiteBei(s) : st.breite) + 5, k = Math.atan2(-p.tx, -p.tz), c = Math.cos(k), sn = Math.sin(k), y0 = st.hoeheBeiS(s, 0), Y = y0 + 9.6, H = Math.min(4, br * 0.19);
      const W = (u, y, v) => [p.x + u * c + v * sn, y, p.z - u * sn + v * c];
      [1, -1].forEach((v) => { const n = pos.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, y]) => { pos.push(...W(u * v * br / 2, Y + y * H / 2, v * 0.42)); uv.push((u + 1) / 2, (y + 1) / 2); }); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); });
      const m = W(0, Y, 0); b.box(0x39415a, br + 0.6, H + 0.6, 0.7, m[0], m[1], m[2], 0, k, 0); b.paar((q) => { const f = W(q * (br / 2 - 0.1), 0, 0); b.rohr(0xe23b2e, 0.4, 12.5, f[0], y0 + 5, f[2], 0, 0, 0, 10); b.rohr(0xffffff, 0.42, 1.6, f[0], y0 + 3, f[2], 0, 0, 0, 10); b.rohr(0xffffff, 0.42, 1.6, f[0], y0 + 6.2, f[2], 0, 0, 0, 10); }); });
    if (!orte.length) return;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); const r = new THREE.Mesh(b.geo(), new THREE.MeshLambertMaterial({ vertexColors: true })); r.castShadow = true; g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })), r);
  }

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), HOCH = new THREE.Vector3(0, 1, 0);
  function zeichneDinge(w, alle) {
    Object.keys(w.netze).forEach((t) => { const N = w.netze[t]; let neu = false; N.l.forEach((a, i) => { const st = a.bricht ? (a.platt ? 1 : 0) + a.fall : a.p + a.fall; if (!alle && st === a._st) return; a._st = st; neu = true; const f = a.fall > 0 ? a.fall / A.neu.fall : 0;
      _e.set(a.neig, a.kopf - a.dreh, 0, 'YXZ'); _q.setFromEuler(_e).multiply(_q2.setFromAxisAngle(HOCH, a.dreh)); _p.set(a.x, a.y + 0.07 + f * f * 9, a.z);
      if (a.bricht) _s.setScalar(a.platt ? 0 : 1); else if (a.hart) _s.set(a.B, 1, 1); else _s.set(1 + a.p * 0.16, 1 - a.p * 0.62, 1 + a.p * 0.06); N.im.setMatrixAt(i, _m.compose(_p, _q, _s)); M.schrott.druck(N.im, i, a.bricht || a.hart ? 0 : a.p); }); if (neu) N.im.instanceMatrix.needsUpdate = true; });
  }
  function truemmer(w, a, menge, farben, v) { const c = new THREE.Color(), s = v ? v.vLaengs : 0, sx = v ? -Math.sin(v.heading) : 0, sz = v ? -Math.cos(v.heading) : 0; for (let i = 0; i < menge; i++) { const n = w.tn, r = z() * 6.283, q = zw(2, 8); w.tn = (n + 1) % 130; Object.assign(w.teile[n], { t: 1.6, b: a.y, x: a.x + zw(-1, 1), y: a.y + zw(0.4, 1.8), z: a.z + zw(-1, 1), vx: Math.cos(r) * q + sx * s * 0.7, vy: zw(4, 11), vz: Math.sin(r) * q + sz * s * 0.7, d: zw(4, 13) }); w.tr.setColorAt(n, c.setHex(farben[i % farben.length])); } if (w.tr.instanceColor) w.tr.instanceColor.needsUpdate = true; }

  // ---------- Rennen ----------
  huelle('rennenStarten', function (alt) {
    const r = alt(), w = M.bahn; if (!w) return r;
    w.trucks = this.fahrzeuge.map((f, i) => { f.mesh.scale.setScalar(MASS); return Object.assign(M.neuerTruck(i), { turbo: 0, alt: { y: 0 } }); }); M.tasten = [false, false]; w.spieler = this.kameras.length;
    if (this.rennen) this.rennen.bei('ziel', (t) => { const i = t.nr; if (!t.istSpieler || i >= w.spieler) return; const f = this.fahrzeuge[i], T = w.K; F.vorne(T, w.zeit, f, 0, 80, 24, 'wort', 1); w.finale = 9; w.ft = 2.4; });
    if (M.ui) M.ui.felder(w); return r;
  });
  M.bahnReset = (sp, i) => { const k = M.bahn && M.bahn.trucks[i]; if (k) Object.assign(k, { y: 0, vy: 0, gH: 0, gA: 0, luft: false, luftT: 0, trick: null, trickW: 0, tricks: 0, turbo: 0, nick: 0, wank: 0 }); };
  huelle('physikSchritt', function (alt, dt) {
    const w = M.bahn; if (!w || this.zustand !== 'rennen' || !w.trucks.length) return alt();
    w.trucks.forEach((k, i) => { const f = this.fahrzeuge[i]; if (f) f.vehicle.imFlug = k.luft && k.y > 2.2; });      // hoch genug: über andere Trucks hinwegfliegen
    alt();
    const laeuft = !!(this.rennen && this.rennen.gasErlaubt); w.rest = 1; M.weltSchritt(w, this.fahrzeuge.map((f) => f.vehicle), false, dt);
    w.trucks.forEach((k, i) => {
      const f = this.fahrzeuge[i], v = f && f.vehicle; if (!v || f.ausgeschieden) return;
      if (f.looping && (f.looping.aktiv || f.looping.fallen)) { M.bahnReset(this, i); k.alt = { y: 0 }; return; }
      const T = R.config.tasten.spieler[i], ein = this.input, taste = i < w.spieler && M.tasten[i] && T ? { trick: true, hoch: ein.istGedrueckt(T.gas), links: ein.istGedrueckt(T.links), rechts: ein.istGedrueckt(T.rechts) } : null;
      if (taste && (k.luft || k.y < 0.05)) M.tasten[i] = false;
      k.alt = { nick: k.nick, wank: k.wank, trickW: k.trickW, feder: k.feder }; M.schritt(w, k, v, taste, dt);
      if (k.turbo > 0 && laeuft) { k.turbo = Math.max(0, k.turbo - dt); if (v.vLaengs > 1 && v.letzteSteuerung.gas > 0) v.vLaengs = Math.min(v.daten.vMax * 1.14, v.vLaengs + 12 * dt); }
      k.matsch = false; if (!k.luft) for (const a of w.schlamm) if (Math.hypot(a.x - v.x, a.z - v.z) < 3.4) { k.matsch = true; if (v.vLaengs > 9) v.vLaengs *= 1 - 0.5 * dt; }
      v.y += k.y; v.imFlug = false;
    });
    ereignisse(this, w);
  });
  function ereignisse(sp, w) {
    const l = w.ereignisse, ton = R.Audio, blase = M.ui.blase; w.ereignisse = [];
    for (const e of l) {
      if (e.nr === undefined) continue; const f = sp.fahrzeuge[e.nr], k = w.trucks[e.nr], a = e.auto !== undefined ? w.autos[e.auto] : null, ich = e.nr < w.spieler, kam = ich ? sp.kameras[e.nr] : null, v = f.vehicle, combo = e.combo;
      const nah = ich || sp.kameras.some((q) => Math.hypot(q.kamera.position.x - v.x, q.kamera.position.z - v.z) < 90);
      const krach = (s) => { if (ich && ton) try { ton.kollision(s); } catch (x) { /* nur Ton */ } };
      if (e.art === 'platt') {
        k.turbo = Math.min(2.5, k.turbo + (a.typ === 'bus' ? 1.6 : 0.8)); if (nah) truemmer(w, a, a.bricht ? 20 : a.typ === 'bus' ? 24 : 12, a.bricht ? ART[a.typ].teile : [M.welt.LACK[a.nr % M.welt.LACK.length], 0x9aa2ac, 0x32465c], v);
        krach(a.bricht ? 5 : 9); if (kam) kam.wackeln(a.bricht ? 3 : 5);
        blase(e.nr, (a.typ === 'thema' ? '💥 ' + w.thema + ' zerlegt! ' : a.typ === 'kiste' ? '💥 Durchgebrochen! ' : e.luft ? '💥 Volltreffer! ' : '💥 Platt! ') + '+' + e.punkte, combo); if (nah) fx.platt(sp, w, a, v);
        if (ich && a.typ === 'bus') F.vorne(w.K, w.zeit, f, zw(-18, 18), 85, 24, 'kugel', 0.9);
      } else if (e.art === 'trick') { k.turbo = 2.8; blase(e.nr, '🤸 ' + (e.anzahl > 1 ? e.anzahl + '× ' : '') + M.TRICKNAME[e.trick] + '! Turbo! 🔥', combo); if (ich) { F.vorne(w.K, w.zeit, f, -18, 88, 22, 'ring', 0.9); F.vorne(w.K, w.zeit + 0.25, f, 18, 88, 25, 'kugel', 0.9); try { ton && ton.runde(); } catch (x) { /* nur Ton */ } } }
      else if (e.art === 'flug') blase(e.nr, '✈️ ' + e.zeit.toFixed(1).replace('.', ',') + ' s geflogen! +' + e.punkte, combo);
      else if (e.art === 'verpatzt') blase(e.nr, '😵 Fast geschafft!', 1);
      else if (e.art === 'stamm') { krach(4); if (kam) kam.wackeln(3); if (nah) fx.staub(sp, w, v, 8, 3); }
      else if (e.art === 'landung') { if (e.stoss > 4) { krach(Math.min(7, e.stoss * 0.6)); if (kam) kam.wackeln(Math.min(8, e.stoss * 0.6)); } if (nah) fx.staub(sp, w, v, Math.min(34, 8 + e.stoss * 2.5), 6); }
    }
  }

  // ---------- Spezialeffekte (Teilchen: Schön/Ultra) ----------
  const teil = (sp, add, x, y, zz, vx, vy, vz, leben, s0, s1, c0, c1, a, g, d) => X && X.teilchen(sp, add, [x, y, zz, vx, vy, vz, leben, s0, s1, c0, c1, a, g, d]);
  const fx = {
    staub(sp, w, v, n, tempo) { const c = STAUB[w.th] || STAUB_STD, y = v.y + 0.2; for (let i = 0; i < n; i++) { const a = z() * 6.283, q = zw(tempo * 0.5, tempo); teil(sp, false, v.x + Math.cos(a) * 1.3, y, v.z + Math.sin(a) * 1.3, Math.cos(a) * q, zw(0.6, 2.2), Math.sin(a) * q, zw(0.7, 1.4), 0.9, 3.6, c[0], c[1], 0.5, -0.2, 1.6); } },
    platt(sp, w, a, v) { const f = new THREE.Color(), t = a.bricht ? ART[a.typ].teile : null; for (let i = 0; i < 26; i++) { const r = z() * 6.283, q = zw(3, 9); if (t) { f.setHex(t[i % t.length]).convertLinearToSRGB(); const c = [f.r, f.g, f.b]; teil(sp, false, a.x, a.y + zw(0.5, 1.8), a.z, Math.cos(r) * q - Math.sin(v.heading) * v.vLaengs * 0.6, zw(1, 7), Math.sin(r) * q - Math.cos(v.heading) * v.vLaengs * 0.6, zw(0.5, 1.1), 0.5, 1.4, c, c, 0.8, 6, 1.2); } else teil(sp, i % 3 === 0, a.x + zw(-1, 1), a.y + 0.7, a.z + zw(-1, 1), Math.cos(r) * q, zw(2, 7), Math.sin(r) * q, zw(0.35, 0.8), 0.32, 0.1, [1, 0.92, 0.5], [1, 0.4, 0.05], 1, 14, 0.8); } },
    /** Turbo je Truck: Drache speit Feuer, Hai spritzt Wasser, Feuerwehr löscht mit zwei Strahlen, Dino schnaubt grün. */
    truck(sp, w, k, f, dt) {
      const id = f.auto.id, U = f.mesh.userData.aufbau; if (!U) return; k.fxA = Math.min(7, (k.fxA || 0) + dt * 110); const v = f.vehicle, fx0 = -Math.sin(v.heading) * v.vLaengs, fz0 = -Math.cos(v.heading) * v.vLaengs;
      const Q = id === 'monster-drache' ? [[0, 2.62, -4.7, 0, 0, -1, 7, 0.5]] : id === 'monster-feuerwehr' ? [[-0.72, 3.5, -2.6, -0.35, 0.55, -1, 9, 0.25], [0.72, 3.5, -2.6, 0.35, 0.55, -1, 9, 0.25]] : id === 'monster-hai' ? [[-1.4, 2.4, -0.4, -1, 0.8, 0.3, 6, 0.8], [1.4, 2.4, -0.4, 1, 0.8, 0.3, 6, 0.8]] : [[-0.4, 3.35, -3.4, -0.4, 0.2, -1, 5, 0.6], [0.4, 3.35, -3.4, 0.4, 0.2, -1, 5, 0.6]];
      while (k.fxA >= 1) { k.fxA -= 1; const q = Q[Math.floor(z() * Q.length)]; _p.set(q[0], q[1], q[2]); U.localToWorld(_p); _s.set(q[0] + q[3], q[1] + q[4], q[2] + q[5]); U.localToWorld(_s).sub(_p); _s.normalize(); const t = q[6] * zw(0.8, 1.2), j = q[7];
        const V = [fx0 + _s.x * t + zw(-j, j), _s.y * t + zw(-j, j), fz0 + _s.z * t + zw(-j, j)];
        if (id === 'monster-drache') { teil(sp, false, _p.x, _p.y, _p.z, V[0], V[1], V[2], zw(0.3, 0.55), 0.5, 1.8, [1, 0.82, 0.25], [0.95, 0.2, 0.04], 0.95, -1.2, 0); teil(sp, true, _p.x, _p.y, _p.z, V[0], V[1], V[2], zw(0.2, 0.4), 0.5, 1.3, [1, 0.7, 0.2], [1, 0.3, 0.05], 0.45, -1.2, 0); }
        else if (id === 'monster-dino') teil(sp, false, _p.x, _p.y, _p.z, V[0], V[1], V[2], zw(0.4, 0.8), 0.4, 1.9, [0.55, 1, 0.3], [0.2, 0.75, 0.25], 0.7, -0.6, 0.4);
        else teil(sp, false, _p.x, _p.y, _p.z, V[0], V[1], V[2], zw(0.5, 0.9), 0.35, 0.95, [0.75, 0.92, 1], [0.95, 0.99, 1], 0.75, 9, 0.2);
        const h = [0, 1].map((i) => (i ? 1.2 : -1.2)); if (z() < 0.35) { _p.set(h[Math.floor(z() * 2)], 1.1, 2.6); U.localToWorld(_p); teil(sp, true, _p.x, _p.y, _p.z, fx0 * 0.7, 0.5, fz0 * 0.7, 0.25, 0.9, 0.2, [1, 0.75, 0.3], [1, 0.25, 0.05], 0.7, 0, 0); } }
    },
    fahrt(sp, w, k, f, dt) {
      const v = f.vehicle, tempo = Math.abs(v.vLaengs), ab = v.untergrund === 'gras' || v.untergrund === 'sand' || v.untergrund === 'rand'; if (k.luft) return;
      const c = k.matsch ? [[0.34, 0.21, 0.1], [0.45, 0.3, 0.16]] : STAUB[w.th] || STAUB_STD; k.fxS = Math.min(5, (k.fxS || 0) + dt * (k.matsch ? 90 : ab ? tempo * 1.6 : Math.abs(v.vQuer || 0) * 5 + (k.turbo > 0 ? 14 : 0) + tempo * 0.12));
      while (k.fxS >= 1) { k.fxS -= 1; const q = z() < 0.5 ? -1.05 : 1.05, s = Math.sin(v.heading), co = Math.cos(v.heading), x = v.x + co * q + s * 1.4, zz = v.z - s * q + co * 1.4; if (k.matsch) teil(sp, false, x, v.y + 0.2, zz, co * q * 3 + zw(-1, 1), zw(2, 6), -s * q * 3 + zw(-1, 1), zw(0.5, 0.9), 0.5, 0.9, c[0], c[1], 0.95, 12, 0.4); else teil(sp, false, x, v.y + 0.25, zz, s * tempo * 0.16 + zw(-0.7, 0.7), zw(0.6, 1.8), co * tempo * 0.16 + zw(-0.7, 0.7), zw(0.7, 1.3), 0.7, 2.7, c[0], c[1], ab ? 0.5 : 0.28, -0.2, 1.6); }
    },
  };

  // ---------- Pose + Bild ----------
  const df = R.dach.frame;
  R.dach.frame = function (sp, dt) {
    df.call(R.dach, sp, dt); const w = M.bahn; if (!w || !w.trucks.length) return;
    const al = sp.zustand === 'rennen' && !sp.pausiert ? Math.min(1, sp.uhr.rest / R.config.physik.schritt) : 1, mix = (k, n) => (k.alt && k.alt[n] !== undefined ? k.alt[n] + (k[n] - k.alt[n]) * al : k[n]);
    w.trucks.forEach((k, i) => {
      const f = sp.fahrzeuge[i], m = f && f.mesh, U = m && m.userData; if (!U || !U.monster) return; if (!f.loopAnzeige) m.position.y += 0.08; if (k.luft && !f.loopAnzeige) { m.rotation.x *= Math.max(0, 1 - k.luftT * 3); }
      let t = k.trick ? mix(k, 'trickW') : 0; const art = k.trick && k.trick.art, wa = k.wackel > 0 ? Math.sin(k.wackel * 38) * 0.12 * k.wackel : 0;
      U.kippe.rotation.set(mix(k, 'nick') + (art === 'back' ? t : art === 'vor' ? -t : 0), 0, mix(k, 'wank') + (art === 'rolleL' ? t : art === 'rolleR' ? -t : 0) + wa, 'YXZ');
      const v = f.vehicle; U.aufbau.position.y = mix(k, 'feder'); U.aufbau.rotation.set(mix(k, 'feder') * 0.12 - (k.turbo > 0 ? -0.05 : 0), 0, (v.lenkung || 0) * Math.min(1, Math.abs(v.vLaengs) / 14) * 0.08);
      const hoch = Math.max(0, k.y - k.gH), g = Math.max(0.45, 1 - hoch * 0.06); U.schatten.position.y = 0.06 - hoch / MASS; U.schatten.scale.set(g, 1, g);
    });
  };
  let letzt = 0;
  huelle('zeichnen', function (alt) {
    const w = M.bahn, j = performance.now(), dt = this.pausiert ? 0 : Math.min(0.05, Math.max(0, (j - letzt) / 1000)); letzt = j; if (!w) return alt();
    w.uhr = (w.uhr || 0) + dt; if (this.zustand === 'menue' || !w.trucks.length) w.zeit = w.uhr;
    zeichneDinge(w, false); let lebt = false;
    w.teile.forEach((t, i) => { if (t.t <= 0 && !t.an) return; lebt = true; t.t -= dt; t.an = t.t > 0; t.vy -= 20 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt; if (t.y < t.b + 0.15) { t.y = t.b + 0.15; t.vy *= -0.4; t.vx *= 0.6; t.vz *= 0.6; } const g = t.an ? Math.min(1, t.t * 2) : 0; _e.set(t.t * t.d, t.t * t.d * 0.7, 0, 'XYZ'); w.tr.setMatrixAt(i, _m.compose(_p.set(t.x, t.y, t.z), _q.setFromEuler(_e), _s.setScalar(g))); }); if (lebt) w.tr.instanceMatrix.needsUpdate = true;
    // Flugzeug begleitet das Feld
    const ks = this.fahrzeuge, n = Math.max(1, w.spieler || 1); if (w.trucks.length) { const f = ks[Math.floor(w.uhr / 20) % n] || ks[0], v = f.vehicle, e = 1 - Math.exp(-dt * 0.9), hx = v.x - Math.sin(v.heading) * 45, hz = v.z - Math.cos(v.heading) * 45; w.fk.position.x += (hx - w.fk.position.x) * e; w.fk.position.z += (hz - w.fk.position.z) * e; w.fk.position.y += (v.y - w.fk.position.y) * e; }
    F.fliegen(w.F, w.uhr, dt);
    // Feuerwerk: Start, unterwegs, Finale
    if (w.trucks.length && this.zustand !== 'menue') { const los = this.rennen && this.rennen.gasErlaubt, wer = ks[Math.floor(z() * n)]; if (los && !w.los) { w.los = true; for (let i = 0; i < n; i++) [-26, 26].forEach((q, h) => F.vorne(w.K, w.zeit + h * 0.3, ks[i], q, 95, 24 + h * 2, 'kugel', 1)); }
      if ((w.takt = (w.takt === undefined ? 9 : w.takt) - dt) <= 0) { w.takt = zw(10, 16); F.vorne(w.K, w.zeit, wer, zw(-40, 40), zw(90, 130), zw(22, 32), z() < 0.4 ? 'ring' : 'kugel', 1); }
      if (w.finale > 0) { w.finale -= dt; if ((w.ft -= dt) <= 0) { w.ft = 0.4; F.vorne(w.K, w.zeit, wer, zw(-50, 50), zw(80, 115), zw(20, 36), z() < 0.3 ? 'ring' : 'kugel', zw(0.8, 1.1)); } }
      if (this.zustand !== 'rennen') w.zeit += dt;      // Ergebnistafel: Feuerwerk läuft weiter
      if (dt > 0 && this.zustand === 'rennen') { w.trucks.forEach((k, i) => { const f = ks[i]; if (!f || !this.kameras.some((q) => Math.hypot(q.kamera.position.x - f.vehicle.x, q.kamera.position.z - f.vehicle.z) < 100)) return; fx.fahrt(this, w, k, f, dt); if (k.turbo > 0 || k.trick) fx.truck(this, w, k, f, dt); }); } }
    if (w.trucks.length && M.ui) M.ui.felder(w);
    F.feuerBild(w.K, w.zeit, this.zustand !== 'menue'); return alt();
  });
  M.bahnTest = { verteilen, THEMA, NAME };
})();
