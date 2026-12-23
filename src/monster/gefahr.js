// ============================================================
// Monster Show – Gefahren im Stadion, OHNE THREE und ohne Math.random (Node-Test: tests/test_monster_gefahr.js).
//   Jeder Truck hat Kraft (100) und Leben. Kraft leer → K. o.: ein Leben weg, Punkte weg, der Truck wird neu abgesetzt. Kein Leben mehr → raus.
//   Gruben   Lavasee, Wassergraben, Stachelgraben: zu langsam gesprungen → hinein, Schaden, am letzten sicheren Platz neu abgesetzt
//   Feuerdüsen (Takt), Abrissbirnen (Pendel), Vulkanbomben (Warnkreis, dann Einschlag), Robo-Dino (dreht den Kopf, speit Feuer, lässt sich umfahren)
//   Rammen und Draufspringen kostet den Gegner Kraft · Werkzeugkisten reparieren · Feuerringe geben Punkte
//   kiSteuern  Computer-Trucks: Autos plattfahren, Sprünge, Gefahren umfahren
// Alle Orte relativ zur Arena-Mitte (A.mx, A.mz), wie in arena.js. Ereignisse gehen in w.ereignisse (Anzeige: monsterStart.js, Optik: gefahrWelt.js).
// ============================================================
(function () {
  const R = (window.Rennspiel = window.Rennspiel || {}), M = R.Monster, A = M && M.arena; if (!A) return;
  const PI = Math.PI, klemm = (x, a, b) => Math.max(a, Math.min(b, x)), winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const G = {
    kraft: 100, kraftKi: 75, leben: 3, lebenKi: 2, schutz: 2.6, minus: 300,
    gruben: [
      { art: 'lava', x: 0, z: 0, r: 9, tief: 3, schaden: 45 },
      { art: 'wasser', x: 64, z: 0, b: 24, l: 12, tief: 3, schaden: 30 },
      { art: 'stachel', x: -64, z: 0, b: 20, l: 10, tief: 3.4, schaden: 40 },
      { art: 'wasser', x: -145, z: 0, b: 26, l: 15, tief: 3, schaden: 30 },
      { art: 'stachel', x: 0, z: -205, b: 12, l: 20, tief: 3.4, schaden: 40 },
    ],
    duesen: [], takt: 4.2, an: 1.25,
    birnen: [{ x: -40, z: 66, p: 0 }, { x: 40, z: -66, p: 1.6 }], birne: { hoch: 13.2, seil: 10.4, r: 1.7, weit: 0.78, w: 1.75, halb: 9, schaden: 20 },
    dino: { x: 0, z: -118, r: 6.2, leben: 6, weit: 25, breit: 0.27, dreh: 0.75, takt: 5.4, warn: 1.0, feuer: 1.9, schaden: 24, wieder: 30, sicht: 62 },
    bombe: { takt: 8, menge: 4, warn: 1.7, r: 3.6, schaden: 18 },
    ringe: [{ x: 64, y: 6.6, z: 0, r: 4.3 }, { x: -64, y: 6.6, z: 0, r: 4.3 }, { x: -145, y: 7, z: 0, r: 4.6 }, { x: 145, y: 9, z: 0, r: 5 }],
    kisten: [[-40, 66], [40, -66], [0, 100], [0, -92], [96, 20], [-96, -30], [120, 150], [-120, -150], [-130, 100], [130, -100]], kiste: { heilt: 45, wieder: 16, r: 4.4, schild: 5, voll: 200 },
  };
  for (let i = 0; i < 5; i++) [-7.5, 7.5].forEach((x) => G.duesen.push({ x, z: 80 + i * 10, p: i * 0.5 }));

  const grubeBei = (x, z, rand) => { for (const g of G.gruben) { if (g.r ? Math.hypot(x - g.x, z - g.z) < g.r + rand : Math.abs(x - g.x) < g.b / 2 + rand && Math.abs(z - g.z) < g.l / 2 + rand) return g; } return null; };
  const duese = (t, d) => { const q = (((t - d.p) % G.takt) + G.takt) % G.takt; return q < G.an ? 1 : q > G.takt - 0.6 ? 0.2 : 0; };      // 1 = Feuer, 0,2 = Warnflämmchen
  const birneOrt = (t, b, o) => { const B = G.birne, f = B.weit * Math.sin(B.w * t + b.p); o = o || {}; o.w = f; o.x = b.x + Math.sin(f) * B.seil; o.y = B.hoch - Math.cos(f) * B.seil; o.z = b.z; o.vx = Math.cos(f) * B.seil * B.weit * B.w * Math.cos(B.w * t + b.p); return o; };
  const zufall = (w) => { w.saat = (w.saat * 16807) % 2147483647; return w.saat / 2147483647; };

  /** Zustand an Welt und Trucks hängen. menschen = Zahl der Spieler (die ersten Trucks). */
  function vorbereiten(w, menschen, saat) {
    w.menschen = menschen; w.saat = saat || 4711; w.grund = ''; if (M.lieferung) M.lieferung.vorbereiten(w);
    w.gef = { bomben: [], bt: 6, dino: { leben: G.dino.leben, kopf: PI, t: 0, tot: 0, feuer: 0, zuck: 0 }, kisten: G.kisten.map(() => 0) };
    w.trucks.forEach((k, i) => Object.assign(k, { kraft: i < menschen ? G.kraft : G.kraftKi, leben: i < menschen ? G.leben : G.lebenKi, schutz: 2, schild: 0, sperre: {}, brennt: 0, sturz: null, ko: null, raus: false, sicher: [], st: 0, wer: -1, werT: 0, siege: 0, ki: i < menschen ? null : { plan: null, t: 0, steh: 0, rueck: 0 }, kippe: 0 }));
    return w;
  }
  const melde = (w, k, art, x) => w.ereignisse.push(Object.assign({ art, nr: k.nr }, x));

  function schaden(w, k, n, art, von) {
    if (k.schutz > 0 || k.schild > 0 || k.ko || k.raus || w.vorbei) return false;
    if (von !== undefined) { k.wer = von; k.werT = 4; }
    const vor = k.kraft; k.kraft = Math.max(0, k.kraft - n); melde(w, k, 'schaden', { von: art, menge: n, teil: Math.floor(vor / 34) > Math.floor(k.kraft / 34) });
    if (k.kraft <= 0) {
      k.leben--; k.ko = { t: 0 }; k.vy = Math.max(k.vy, 8); k.luft = true; k.trick = null; k.combo = 1; k.brennt = 0; const weg = Math.min(k.punkte, G.minus); k.punkte -= weg; melde(w, k, 'ko', { minus: weg, von: art, leben: k.leben });
      const s = k.werT > 0 && w.trucks[k.wer]; if (s && s !== k && !s.raus) { s.siege++; s.punkte += 500; melde(w, s, 'sieg', { punkte: 500, gegner: k.nr }); }
    }
    return true;
  }
  /** Neu absetzen: letzter sicherer Platz (sonst Start), aus 9 m Höhe, kurz unverwundbar. */
  function absetzen(w, k, v) {
    const s = k.sicher[0] || (() => { const q = A.start[k.nr % A.start.length]; return [A.mx + q[0], A.mz + q[1], q[2]]; })();
    v.setzen(s[0], s[1], s[2]); const h = M.hoeheHuegel(s[0], s[1]);
    Object.assign(k, { y: h + 9, vy: 0, gH: h, gA: 0, luft: true, luftT: 0, nick: 0, wank: 0, trick: null, trickW: 0, tricks: 0, sturz: null, ko: null, kippe: 0, brennt: 0, schild: 0, schutz: G.schutz, sicher: [], abgesetzt: true });
    if (k.ki) { k.ki.plan = null; k.ki.steh = 0; k.ki.rueck = 0; } melde(w, k, 'neuDa');
  }

  /** Vor M.schritt aufrufen. true = der Truck ist gerade in einer Grube / K. o. / raus, normale Physik entfällt. */
  function gesperrt(w, k, v, dt) {
    if (k.sturz) {
      const S = k.sturz, g = S.g; S.t += dt; v.vLaengs *= Math.exp(-3 * dt); v.vQuer = 0; k.luft = false; k.luftT = 0;
      const X = v.x - A.mx, Z = v.z - A.mz, i = 1.9; if (g.r) { const d = Math.hypot(X - g.x, Z - g.z), m = g.r - 2.6; if (d > m) { v.x = A.mx + g.x + (X - g.x) * m / d; v.z = A.mz + g.z + (Z - g.z) * m / d; } } else { v.x = A.mx + klemm(X, g.x - g.b / 2 + i, g.x + g.b / 2 - i); v.z = A.mz + klemm(Z, g.z - g.l / 2 + i + 0.6, g.z + g.l / 2 - i - 0.6); }
      const q = Math.min(1, S.t / (g.art === 'stachel' ? 0.35 : 0.9)); k.y = S.y0 + (-g.tief + (g.art === 'wasser' ? 0.5 : g.art === 'lava' ? 0.2 : 1.1) - S.y0) * q * q + (g.art === 'wasser' ? Math.sin(S.t * 7) * 0.12 : 0);
      k.nick += (-0.3 - k.nick) * Math.min(1, dt * 5); k.wank += (S.seite * 0.3 - k.wank) * Math.min(1, dt * 4); k.gH = k.gA = 0; k.feder *= 0.9;
      if (S.t > 1.25) { k.sturz = null; k.schutz = 0; k.schild = 0; schaden(w, k, g.schaden, g.art); if (k.ko) { k.ko.t = 1.2; k.ko.grube = true; k.kippe = 0; } else absetzen(w, k, v); }
      return true;
    }
    if (k.ko || k.raus) {
      if (k.ko) k.ko.t += dt; v.vLaengs *= Math.exp(-2.2 * dt); v.vQuer *= Math.exp(-4 * dt); const b = M.hoeheHuegel(v.x, v.z);
      if (!(k.ko && k.ko.grube)) { k.vy -= A.g * dt; k.y += k.vy * dt; if (k.y <= b) { if (k.vy < -4) melde(w, k, 'landung', { stoss: -k.vy, zeit: 1 }); k.y = b; k.vy = k.vy < -5 ? -k.vy * 0.3 : 0; } k.kippe += (PI - k.kippe) * Math.min(1, dt * 4); }
      k.gH = b; k.gA = 0; k.nick *= 0.9; k.wank *= 0.9; k.trickW = 0;
      if (k.ko && k.ko.t > 2.5) { if (k.leben > 0) { k.kraft = k.ki ? G.kraftKi : G.kraft; k.sicher = []; absetzen(w, k, v); } else { k.ko = null; k.raus = true; melde(w, k, 'raus'); } }
      return true;
    }
    return false;
  }

  const stoss = (v, x, z) => { const g = v.weltGeschwindigkeit(); v.weltGeschwindigkeitSetzen(g.x + x, g.z + z); };
  /** Fester runder Körper: hinausschieben, Tempo hinein wegnehmen. Liefert das Auftreff-Tempo (0 = kein Kontakt). */
  function rundFest(v, x, z, r, prall) {
    const dx = v.x - A.mx - x, dz = v.z - A.mz - z, d = Math.hypot(dx, dz); if (d >= r || d < 1e-6) return 0;
    const nx = dx / d, nz = dz / d, g = v.weltGeschwindigkeit(), rein = -(g.x * nx + g.z * nz); v.x = A.mx + x + nx * r; v.z = A.mz + z + nz * r;
    if (rein > 0) v.weltGeschwindigkeitSetzen(g.x + nx * rein * (1 + prall), g.z + nz * rein * (1 + prall)); return Math.max(0.01, rein);
  }

  /** Nach M.schritt: ein Truck gegen alle Gefahren. */
  function truck(w, k, v, dt) {
    const X = v.x - A.mx, Z = v.z - A.mz, t = w.zeit, S = k.sperre, tief = k.y < 0.7 && k.gH < 0.5, F = w.gef;
    k.schutz = Math.max(0, k.schutz - dt); k.schild = Math.max(0, (k.schild || 0) - dt); k.werT = Math.max(0, k.werT - dt); if (!k.luft) k.abgesetzt = false; for (const n in S) S[n] = Math.max(0, S[n] - dt);
    // Gruben
    const g = tief && !w.vorbei ? grubeBei(X, Z, -0.5) : null;
    if (g) { k.sturz = { t: 0, g, y0: k.y, seite: k.nr % 2 ? 1 : -1 }; k.trick = null; k.trickW = 0; k.tricks = 0; v.vLaengs *= 0.4; melde(w, k, 'sturz', { grube: g.art }); return; }
    // sicherer Platz (für das Absetzen), alle 0,4 s, die letzten vier
    k.st -= dt; if (k.st <= 0 && !k.luft && k.gH < 0.25 && !grubeBei(X, Z, 13) && Math.hypot(X - G.dino.x, Z - G.dino.z) > 32 && !G.birnen.some((b) => Math.hypot(X - b.x, Z - b.z) < 13) && !(Math.abs(X) < 14 && Z > 70 && Z < 128)) { k.st = 0.4; k.sicher.push([v.x, v.z, v.heading]); if (k.sicher.length > 4) k.sicher.shift(); }
    // brennen
    if (k.brennt > 0) { k.brennt = Math.max(0, k.brennt - dt); k.bt = (k.bt || 0) + dt; if (k.bt > 0.5) { k.bt = 0; schaden(w, k, 2, 'brand'); if (k.ko) return; } }
    // Feuerdüsen
    if (k.y < 4 && Z > 74 && Z < 126 && Math.abs(X) < 12 && !S.duese) for (const d of G.duesen) if (duese(t, d) === 1 && Math.hypot(X - d.x, Z - d.z) < 2.7) { S.duese = 0.9; if (schaden(w, k, 10, 'feuer')) k.brennt = 1.6; break; }
    if (k.ko) return;
    // Abrissbirnen
    for (const b of G.birnen) { if (Math.abs(Z - b.z) > 9 || Math.abs(X - b.x) > 16) continue;
      [-1, 1].forEach((q) => { if (k.y < 11) rundFest(v, b.x + q * G.birne.halb, b.z, 2.7, 0.3); });
      const o = birneOrt(t, b), dx = X - o.x, dy = k.y + 1.9 - o.y, dz = Z - o.z; if (!S.birne && Math.hypot(dx, dy * 0.8, dz) < G.birne.r + 2.3) { S.birne = 1.4; const q = Math.sign(o.vx || dx || 1); stoss(v, q * 15, Math.sign(dz || 1) * 3); k.vy = Math.max(k.vy, 5); k.luft = true; k.luftT = Math.max(k.luftT, 0.01); melde(w, k, 'birne', { x: v.x, z: v.z, y: k.y }); schaden(w, k, G.birne.schaden, 'birne'); } }
    // Robo-Dino
    const D = G.dino, q = F.dino;
    if (q.tot <= 0 && !k.ko) { const dx = X - D.x, dz = Z - D.z, d = Math.hypot(dx, dz);
      if (k.y < 9) { const rein = rundFest(v, D.x, D.z, D.r + 1.8, 0.7); if (rein > 8 && !S.dino && !w.vorbei) { S.dino = 1; q.leben--; q.zuck = 0.5; k.punkte += 300; melde(w, k, 'dinoTreffer', { punkte: 300, rest: q.leben }); if (q.leben <= 0) { q.tot = D.wieder; q.feuer = 0; k.punkte += 2000; melde(w, k, 'dinoTot', { punkte: 2000 }); } } }
      if (q.feuer > 0 && k.y < 6 && d < D.weit + 2 && Math.abs(winkel(Math.atan2(-dx, -dz) - q.kopf)) < D.breit + 1.6 / Math.max(3, d) && !S.dfeuer) { S.dfeuer = 0.4; if (schaden(w, k, D.schaden * 0.4, 'dino')) k.brennt = Math.max(k.brennt, 1); } }
    if (k.ko) return;
    // Feuerringe
    if (k.luft && k.zAlt !== undefined) for (const r of G.ringe) if ((k.zAlt - r.z) * (Z - r.z) <= 0 && k.zAlt !== Z && Math.hypot(X - r.x, k.y + 1.9 - r.y) < r.r && !S.ring) { S.ring = 1; k.punkte += 400; melde(w, k, 'ring', { punkte: 400 }); }
    k.zAlt = Z;
    // Werkzeugkisten
    G.kisten.forEach((c, i) => { if (F.kisten[i] <= 0 && k.y < 6 && Math.hypot(X - c[0], Z - c[1]) < G.kiste.r) { const max = k.ki ? G.kraftKi : G.kraft, voll = k.kraft >= max - 0.5; F.kisten[i] = G.kiste.wieder; k.kraft = Math.max(k.kraft, Math.min(max, k.kraft + G.kiste.heilt)); k.brennt = 0; k.schild = G.kiste.schild; if (voll) k.punkte += G.kiste.voll; melde(w, k, 'repariert', { kiste: i, voll, punkte: voll ? G.kiste.voll : 0 }); } });      // wirkt immer: heilt, gibt eine Schutzblase, bei voller Kraft Punkte
  }

  /** Einmal je Physikschritt nach allen Trucks: Dino, Bomben, Kisten, Rammen, Ende der Show. vs = Vehicles. */
  function welt(w, vs, laeuft, dt) {
    const F = w.gef, D = G.dino, q = F.dino; w.vs = vs;
    for (let i = 0; i < F.kisten.length; i++) F.kisten[i] = Math.max(0, F.kisten[i] - dt);
    // Dino: Kopf folgt dem nächsten Truck, Feuer im Takt
    q.zuck = Math.max(0, q.zuck - dt);
    if (q.tot > 0) { q.tot = Math.max(0, q.tot - dt); if (q.tot === 0) { q.leben = D.leben; q.t = 0; w.ereignisse.push({ art: 'dinoNeu' }); } }
    else { let best = D.sicht, ziel = null; w.trucks.forEach((k, i) => { if (k.ko || k.raus) return; const d = Math.hypot(vs[i].x - A.mx - D.x, vs[i].z - A.mz - D.z); if (d < best) { best = d; ziel = vs[i]; } });
      if (ziel) { const a = winkel(Math.atan2(-(ziel.x - A.mx - D.x), -(ziel.z - A.mz - D.z)) - q.kopf); q.kopf = winkel(q.kopf + klemm(a, -D.dreh * dt, D.dreh * dt)); }
      if (laeuft && (ziel || q.t > 0)) { const vor = q.t; q.t += dt; if (vor < D.takt - D.warn - D.feuer && q.t >= D.takt - D.warn - D.feuer) w.ereignisse.push({ art: 'dinoWarn' }); q.feuer = q.t > D.takt - D.feuer ? 1 : 0; q.warn = !q.feuer && q.t > D.takt - D.feuer - D.warn; if (q.t >= D.takt) { q.t = 0; q.feuer = 0; } } else { q.feuer = 0; q.warn = false; } }
    // Vulkanbomben aus dem Lavasee
    if (laeuft && !w.vorbei && (F.bt -= dt) <= 0) { F.bt = G.bombe.takt; for (let i = 0; i < G.bombe.menge; i++) { const a = zufall(w) * 2 * PI, d = 17 + zufall(w) * 34; F.bomben.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, t: -i * 0.18, nr: (F.bnr = (F.bnr || 0) + 1) }); } w.ereignisse.push({ art: 'vulkan' }); }
    F.bomben = F.bomben.filter((b) => { b.t += dt; if (b.t < G.bombe.warn) return true; w.ereignisse.push({ art: 'einschlag', x: A.mx + b.x, z: A.mz + b.z }); w.trucks.forEach((k, i) => { if (k.y < 5 && !k.sturz && Math.hypot(vs[i].x - A.mx - b.x, vs[i].z - A.mz - b.z) < G.bombe.r + 1) { if (schaden(w, k, G.bombe.schaden, 'bombe')) { k.brennt = Math.max(k.brennt, 1); if (!k.ko) { k.vy = Math.max(k.vy, 6); k.luft = true; k.luftT = Math.max(k.luftT, 0.01); } } } }); return false; });
    // Truck gegen Truck
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) {
      const a = w.trucks[i], b = w.trucks[j], n = 'r' + j; if (a.ko || b.ko || a.raus || b.raus || a.sturz || b.sturz) continue; a.sperre[n] = Math.max(0, a.sperre[n] || 0); if (a.sperre[n] > 0) continue;
      const dx = vs[j].x - vs[i].x, dz = vs[j].z - vs[i].z, d = Math.hypot(dx, dz), dy = a.y - b.y; if (d > 5.6 || d < 1e-6) continue;
      if (Math.abs(dy) > 1.4) { const o = dy > 0 ? a : b, u = dy > 0 ? b : a; if (d < 3.8 && Math.abs(dy) < 3.4 && o.vy < -2) { a.sperre[n] = 1.5; o.vy = 7; o.luft = true; o.punkte += 300; melde(w, o, 'drauf', { punkte: 300, gegner: u.nr }); schaden(w, u, 25, 'rammen', o.nr); } continue; }
      const vi = a.vw, vj = b.vw; if (!vi || !vj) continue; const nx = dx / d, nz = dz / d, zi = Math.max(0, vi[0] * nx + vi[1] * nz), zj = Math.max(0, -(vj[0] * nx + vj[1] * nz)), nah = (vi[0] - vj[0]) * nx + (vi[1] - vj[1]) * nz;
      if (nah < 8) continue; a.sperre[n] = 1.2; const voll = klemm((nah - 5) * 1.1, 3, 26), s = zi + zj + 1e-6; w.ereignisse.push({ art: 'rums', a: i, b: j, staerke: nah, x: (vs[i].x + vs[j].x) / 2, z: (vs[i].z + vs[j].z) / 2 }); schaden(w, b, voll * zi / s, 'rammen', i); schaden(w, a, voll * zj / s, 'rammen', j);
    }
    w.trucks.forEach((k, i) => { const g = vs[i].weltGeschwindigkeit(); k.vw = [g.x, g.z]; });
    // Ende: ein Spieler ist raus, oder (allein) alle Gegner sind raus
    if (laeuft && !w.vorbei) {
      const M0 = w.trucks.slice(0, w.menschen), K = w.trucks.slice(w.menschen);
      if (w.menschen > 2 ? M0.filter((k) => !k.raus).length <= 1 : M0.some((k) => k.raus)) { /* online zu mehreren: weiter, bis nur noch einer übrig ist */ w.vorbei = true; w.grund = 'raus'; w.ereignisse.push({ art: 'ende' }); }
      else if (K.length && w.menschen === 1 && K.every((k) => k.raus)) { w.vorbei = true; w.grund = 'alle'; M0[0].punkte += 3000; w.ereignisse.push({ art: 'ende' }); }
    }
  }

  // ---------- Computer-Trucks ----------
  const SPRUNG = A.huegel.filter((H) => H.typ === 'rampe').map((H) => { const s = -Math.sin(H.kopf), c = -Math.cos(H.kopf); return { x: H.x - s * (H.laenge / 2 + 20), z: H.z - c * (H.laenge / 2 + 20), dx: s, dz: c, kopf: H.kopf, lang: H.laenge + 20 + 46 }; });
  const MEIDE = G.gruben.map((g) => [g.x, g.z, g.r ? g.r + 4 : Math.max(g.b, g.l) / 2 + 3.5]).concat([[G.dino.x, G.dino.z, G.dino.r + 5]], G.birnen.flatMap((b) => [[b.x - G.birne.halb, b.z, 4], [b.x + G.birne.halb, b.z, 4]]));
  function planen(w, k, v) {
    const K = k.ki, X = v.x - A.mx, Z = v.z - A.mz; K.t = 0; K.stufe = 0;
    if (k.kraft < 45) { let b = null, bd = 90; G.kisten.forEach((c, i) => { const d = Math.hypot(c[0] - X, c[1] - Z); if (w.gef.kisten[i] <= 0 && i > 3 && d < bd) { b = c; bd = d; } }); if (b) return (K.plan = { art: 'ziel', x: b[0], z: b[1] }); }
    const was = zufall(w); K.mut = zufall(w) < 0.3;      // mut: springt auch, wenn es eigentlich zu langsam ist
    if (was < 0.16) { let b = null, bd = 95; w.trucks.forEach((t, i) => { if (t === k || t.ko || t.raus || t.sturz || !w.vs) return; const o = w.vs[i], d = Math.hypot(o.x - v.x, o.z - v.z) * (i < w.menschen ? 1.5 : 1); if (d > 14 && d < bd) { bd = d; b = i; } }); if (b !== null) return (K.plan = { art: 'jagd', wer: b, x: 0, z: 0 }); }
    if (was < 0.24 && w.gef.dino.tot <= 0 && Math.hypot(X - G.dino.x, Z - G.dino.z) < 130) return (K.plan = { art: 'dino', x: G.dino.x, z: G.dino.z });
    if (was < 0.32) return (K.plan = { art: 'ziel', x: 0, z: 84 + Math.floor(zufall(w) * 4) * 9 });      // durch die Feuerstraße
    if (was < 0.62) { const l = SPRUNG.map((s) => [Math.hypot(s.x - X, s.z - Z) + zufall(w) * 90, s]).sort((a, b) => a[0] - b[0]); return (K.plan = Object.assign({ art: 'sprung' }, l[0][1])); }
    let best = 1e9, a = null; for (const c of w.autos) { if (c.platt || c.fall > 0 || c.typ === 'transport') continue; const cx = c.x - A.mx, cz = c.z - A.mz; if ((Math.abs(cx) < 6 && cz > 78 && cz < 122) || Math.abs(cx + 40) < 3 && cz < -58 && cz > -92 || Math.abs(cx - 40) < 3 && cz > 64 && cz < 86) continue; const d = Math.hypot(cx - X, cz - Z) + zufall(w) * 60; if (d < best) { best = d; a = c; } }
    return (K.plan = a ? { art: 'ziel', x: a.x - A.mx, z: a.z - A.mz, auto: a } : { art: 'ziel', x: zufall(w) * 240 - 120, z: zufall(w) * 340 - 170 });
  }
  function kiSteuern(w, k, v, dt) {
    if (k.ko || k.raus || k.sturz || w.vorbei) return { gas: 0, bremse: 1, lenkung: 0 };
    if (k.luft) return { gas: 0, bremse: 0, lenkung: 0 };
    const K = k.ki, X = v.x - A.mx, Z = v.z - A.mz; K.t += dt; if (!K.plan) planen(w, k, v); let P = K.plan, zx, zz, frei = false;
    if (P.art === 'sprung') {
      if (!K.stufe) { zx = P.x; zz = P.z; if (Math.hypot(zx - X, zz - Z) < 8) K.stufe = 1; if (K.t > 16) K.plan = null; }
      if (K.stufe) { const l = (X - P.x) * P.dx + (Z - P.z) * P.dz, quer = (X - P.x) * -P.dz + (Z - P.z) * P.dx, schief = Math.abs(winkel(v.heading - P.kopf)); zx = P.x + P.dx * (l + 11); zz = P.z + P.dz * (l + 11); frei = true;
        if (l > P.lang || K.t > 30 || (l > 12 && l < 22 && (schief > 0.35 || Math.abs(quer) > 4.5 || (v.vLaengs < 14 && !K.mut)))) { K.plan = null; frei = l > 22; } }
    } else if (P.art === 'jagd') { const o = w.vs[P.wer], q = w.trucks[P.wer]; zx = o.x - A.mx; zz = o.z - A.mz; if (K.t > 7 || q.ko || q.raus || q.sturz || k.sperre['r' + P.wer] > 0 || q.sperre['r' + k.nr] > 0) K.plan = null; }
    else if (P.art === 'dino') { zx = P.x; zz = P.z; if (K.t > 12 || w.gef.dino.tot > 0 || k.sperre.dino > 0) { K.plan = null; } }
    else { zx = P.x; zz = P.z; if (Math.hypot(zx - X, zz - Z) < (P.auto ? 1.6 : 4) || (P.auto && P.auto.platt) || K.t > 14) K.plan = null; }
    let dx = zx - X, dz = zz - Z, d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    if (!frei) for (const [ox, oz, r0] of w.lief ? MEIDE.concat(M.lieferung.meide(w)) : MEIDE) { if (P.art === 'dino' && oz === G.dino.z) continue; const rx = ox - X, rz = oz - Z, a = rx * dx + rz * dz, q = rx * -dz + rz * dx, L = Math.hypot(rx, rz), r = r0 + 2; if (a > 0 && a < Math.min(34, d + r) && Math.abs(q) < r) { const w0 = L > r ? Math.asin(r / L) : PI / 2, basis = Math.atan2(rz, rx), n = basis + (q > 0 ? -1 : 1) * w0; dx = Math.cos(n); dz = Math.sin(n); break; } }
    const ab = winkel(Math.atan2(-dx, -dz) - v.heading), tempo = Math.abs(v.vLaengs);
    if (K.rueck > 0) { K.rueck -= dt; return { gas: 0, bremse: 1, lenkung: klemm(ab * 2, -1, 1) }; }
    K.steh = tempo < 1.6 ? K.steh + dt : 0; if (K.steh > 1.3) { K.steh = 0; K.rueck = 1.3; K.plan = null; }
    const sprung = K.stufe && P.art === 'sprung', eng = Math.abs(ab) > 0.9;
    return { gas: eng && tempo > 9 ? 0 : sprung ? 1 : 0.86, bremse: eng && tempo > 13 ? 0.7 : 0, lenkung: klemm(-ab * 2.4, -1, 1) };
  }
  /** Computer-Trucks zeigen ab und zu einen Trick. */
  function kiTrick(w, k) { if (!k.ki || !k.luft || k.abgesetzt || k.trick || k.luftT < 0.1 || k.luftT > 0.13 || k.vy < 4.2) return null; const z = zufall(w); return z < 0.55 ? { trick: true, links: z < 0.12, rechts: z > 0.44, hoch: z > 0.36 && z < 0.44 } : null; }
  /** Was aus der Lenkung wird: in der Luft, in der Grube und nach dem Ende keine Bodensteuerung. */
  const steuer = (w, k, s) => (w.vorbei ? { gas: 0, bremse: 0.7, lenkung: 0 } : k.sturz || k.ko || k.raus || k.luft ? { gas: 0, bremse: 0, lenkung: 0 } : s);
  /** Ein Physikschritt der ganzen Show, nach den Fahrschritten. Browser und Server benutzen dasselbe. taste(i, k) = Trick-Wunsch des Spielers, versetzt(i, k, f) = Truck wurde neu abgesetzt. */
  function alle(w, fz, laeuft, dt, taste, versetzt) {
    const vs = fz.map((f) => f.vehicle); M.weltSchritt(w, vs, laeuft, dt);
    w.trucks.forEach((k, i) => {
      const f = fz[i], v = f.vehicle, t = k.ki ? kiTrick(w, k) : taste(i, k); k.alt = { nick: k.nick, wank: k.wank, trickW: k.trickW, feder: k.feder }; const xa = v.x, za = v.z;
      if (!gesperrt(w, k, v, dt)) { M.schritt(w, k, v, t, dt); truck(w, k, v, dt); }
      k.kam = k.sturz || (k.ko && k.ko.grube) ? (k.kam || 0) + (4.6 - (k.kam || 0)) * Math.min(1, dt * 5) : (k.kam || 0) * Math.max(0, 1 - dt * 8);      // in der Grube schaut die Kamera von oben hinein
      v.y = k.y + k.kam; v.nicken = 0; v.neigung = 0; v.imFlug = false; if (Math.hypot(v.x - xa, v.z - za) > 6) versetzt(i, k, f);
    });
    if (M.lieferung) M.lieferung.schritt(w, vs, laeuft, dt);
    welt(w, vs, laeuft, dt); if (M.lieferung) M.lieferung.aufgaben(w, laeuft, dt);
  }
  Object.assign(M, { zufall, gefahr: G, gefahrSchritt: { steuer, alle, vorbereiten, gesperrt, truck, welt, schaden, absetzen, kiSteuern, kiTrick, birneOrt, duese, grubeBei } });
})();
