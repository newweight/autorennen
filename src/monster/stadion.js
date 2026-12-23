// ============================================================
// Monster Show – das große Stadion (dreifache Fläche): zwei Ränge, Dachring mit Traversen und Strahlern, Lichtkegel, umlaufende Leuchtschrift, Videowände mit Punktestand,
//   ~10 000 Zuschauer mit La-Ola-Welle (Shader, der Prozessor rechnet nichts je Zuschauer), Fahnen, Handyblitze, Erdboden mit Löchern für die Gruben.
// Reine Optik. welt.js ruft M.stadion.bauen(gruppe) auf und je Bild M.stadion.bild(S, welt, dt, jubel).
// ============================================================
(function () {
  const R = window.Rennspiel; if (window.MONSTER !== true || !R || !R.Monster || !R.Monster.Bau || !R.Monster.gefahr) return;
  const M = R.Monster, A = M.arena, Bau = M.Bau, GF = M.gefahr, W0 = A.wand, NAME = 'JONAS';
  const wahl = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const RANG1 = { r: W0 + 4.5, y: 2.6, n: 9, tief: 1.75, hoch: 0.95 }, RANG2 = { r: W0 + 22.5, y: 16.2, n: 9, tief: 1.7, hoch: 1.25 };

  // ---------- Umriss des Stadions: Richtung + Fußpunkt, für jeden Radius dieselben Winkel ----------
  const UM = (() => { const u = [], bog = 40, ger = 12; for (let i = 0; i <= bog; i++) { const a = i / bog * Math.PI; u.push([Math.cos(a), Math.sin(a), A.halb]); } for (let i = 1; i < ger; i++) u.push([-1, 0, A.halb - 2 * A.halb * i / ger]);
    for (let i = 0; i <= bog; i++) { const a = Math.PI + i / bog * Math.PI; u.push([Math.cos(a), Math.sin(a), -A.halb]); } for (let i = 1; i < ger; i++) u.push([1, 0, -A.halb + 2 * A.halb * i / ger]); return u; })();
  const ort = (q, r) => [q[0] * r, q[2] + q[1] * r];
  /** Profil [[r, y], …] um das Stadion ziehen. farbe(j, i) → Hex. Mit laenge: UV (u = Meter/laenge, v = 0…1 je Streifen). */
  function zug(profil, farbe, laenge) {
    const p = [], c = [], uv = [], f = new THREE.Color(), n = UM.length;
    for (let j = 0; j + 1 < profil.length; j++) { let l = 0; for (let i = 0; i < n; i++) { const a = UM[i], b = UM[(i + 1) % n], [r0, y0] = profil[j], [r1, y1] = profil[j + 1], A0 = ort(a, r0), B0 = ort(b, r0), A1 = ort(a, r1), B1 = ort(b, r1), d = Math.hypot(A0[0] - B0[0], A0[1] - B0[1]);
      p.push(A0[0], y0, A0[1], B0[0], y0, B0[1], B1[0], y1, B1[1], A0[0], y0, A0[1], B1[0], y1, B1[1], A1[0], y1, A1[1]); f.set(farbe(j, i)); for (let k = 0; k < 6; k++) c.push(f.r, f.g, f.b);
      if (laenge) { const u0 = l / laenge, u1 = (l + d) / laenge; uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1); } l += d; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); if (uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }
  function umfang(r, schritt, fn) { const boegen = [[1, 0], [-1, Math.PI]]; let nr = 0; boegen.forEach(([s, w0]) => { const n = Math.floor(Math.PI * r / schritt); for (let i = 0; i < n; i++) { const a = w0 + (i + 0.5) / n * Math.PI; fn(Math.cos(a) * r, s * A.halb + Math.sin(a) * r, a, nr++); } const m = Math.floor(2 * A.halb / schritt); for (let i = 0; i < m; i++) fn(-s * r, s * (A.halb - 2 * A.halb * (i + 0.5) / m), w0 + Math.PI + (i + 0.5) / m * 1.2, nr++); }); }

  // ---------- Großbild für den Boden: Fahrspuren, Schriftzug, verbrannte und nasse Stellen (Faktor auf die Erdtextur, Grau = unverändert) ----------
  const BX = 222, BZ = 342; let makroTex = null;
  function makro() {
    if (makroTex) return makroTex; const s = 4.6, c = document.createElement('canvas'); c.width = Math.round(BX * s); c.height = Math.round(BZ * s); const g = c.getContext('2d'); g.fillStyle = 'rgb(128,126,124)'; g.fillRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height / 2); g.scale(s, s);
    const fleck = (x, z, r, f, a) => { const q = g.createRadialGradient(x, z, 0, x, z, r); q.addColorStop(0, f + a + ')'); q.addColorStop(1, f + '0)'); g.fillStyle = q; g.fillRect(x - r, z - r, 2 * r, 2 * r); };
    for (let i = 0; i < 170; i++) fleck((wahl(i) - 0.5) * BX, (wahl(i + 500) - 0.5) * BZ, 8 + wahl(i + 900) * 24, wahl(i + 77) > 0.5 ? 'rgba(84,72,60,' : 'rgba(172,164,150,', 0.34);
    g.lineCap = 'round'; const spur = (fn, n, b, f) => { g.strokeStyle = f; g.lineWidth = b; g.beginPath(); for (let i = 0; i <= n; i++) { const q = fn(i / n); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); };
    [92, 88.5, 84].forEach((r, k) => [0, 3].forEach((d) => spur((t) => { const a = t * 2 * Math.PI, w = r + d + Math.sin(a * 5 + k) * 1.6; return [Math.cos(a) * w, Math.sin(a) * w + Math.sign(Math.sin(a)) * Math.min(1, Math.abs(Math.sin(a)) * 5) * A.halb]; }, 220, 1, 'rgba(70,56,44,.38)')));
    for (let i = 0; i < 46; i++) { const x = (wahl(i + 3) - 0.5) * 150, z = (wahl(i + 60) - 0.5) * 250, w = wahl(i + 90) * 6.3, l = 14 + wahl(i + 120) * 40, kr = (wahl(i + 150) - 0.5) * 0.05; [0, 3].forEach((d) => spur((t) => { const a = w + kr * t * l; return [x + Math.cos(a) * t * l - Math.sin(a) * d, z + Math.sin(a) * t * l + Math.cos(a) * d]; }, 20, 0.95, 'rgba(66,52,40,.3)')); }
    fleck(0, 0, 27, 'rgba(30,22,18,', 0.8); fleck(GF.dino.x, GF.dino.z, 30, 'rgba(34,28,24,', 0.75); GF.duesen.forEach((d) => fleck(d.x, d.z, 6, 'rgba(24,18,16,', 0.85)); GF.gruben.forEach((q) => { if (q.art === 'wasser') { g.save(); g.translate(q.x, q.z); g.scale(1.4, 0.9); fleck(0, 0, 18, 'rgba(58,48,40,', 0.8); g.restore(); } else if (q.art === 'stachel') fleck(q.x, q.z, 17, 'rgba(70,60,54,', 0.6); });
    // Rampenspuren hell, Startfeld, Schriftzug
    const text = (t, x, z, px, w, f) => { g.save(); g.translate(x, z); g.rotate(w); g.font = '900 ' + px + 'px "Arial Black",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = f; g.fillText(t, 0, 0); g.restore(); };
    text(NAME, 0, 56, 13, 0, 'rgba(255,250,235,.85)'); text(NAME, 0, -58, 13, Math.PI, 'rgba(255,250,235,.8)'); text('★', 88, -6, 15, Math.PI / 2, 'rgba(255,214,70,.8)'); text('★', -88, 8, 15, -Math.PI / 2, 'rgba(255,214,70,.8)');
    A.start.forEach((q) => { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.35; g.strokeRect(q[0] - 2.7, q[1] - 4.4, 5.4, 8.8); });
    makroTex = new THREE.CanvasTexture(c); makroTex.anisotropy = 4; makroTex.dispose = function () { /* über alle Shows wiederverwendet */ }; return makroTex;
  }
  M.erdWetter = { schnee: { value: 0 }, nass: { value: 0 } };      // Stadion: Schnee liegt, nasse Erde ist dunkel (monsterStart.js setzt es)
  /** Material der Erde bekommt das Großbild (Lage in Arena-Koordinaten). */
  function erdig(mat) {
    const t = makro(); mat.onBeforeCompile = (s) => { s.uniforms.uGross = { value: t }; s.uniforms.uSchnee = M.erdWetter.schnee; s.uniforms.uNass = M.erdWetter.nass;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGross;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGross = vec2(position.x / ' + BX + '.0 + 0.5, 0.5 - position.z / ' + BZ + '.0);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGross;\nuniform sampler2D uGross; uniform float uSchnee; uniform float uNass;').replace('#include <map_fragment>', '#include <map_fragment>\n{ vec3 q = texture2D(uGross, vGross).rgb * 2.0; diffuseColor.rgb *= (q * q * 0.35 + q * 0.65) * 1.22; diffuseColor.rgb *= 1.0 - 0.42 * uNass; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.87, 0.93), uSchnee * smoothstep(0.55, 1.05, dot(q, vec3(0.333)) + 0.25)); }'); }; mat.customProgramCacheKey = () => 'monster-erde'; return mat;
  }
  function bodenNetz() {
    const s = new THREE.Shape(); s.absarc(0, A.halb, W0 + 0.8, 0, Math.PI, false); s.absarc(0, -A.halb, W0 + 0.8, Math.PI, 2 * Math.PI, false);
    GF.gruben.forEach((q) => { const h = new THREE.Path(); if (q.r) h.absarc(q.x, -q.z, q.r, 0, 2 * Math.PI, true); else { const x = q.b / 2, z = q.l / 2; h.moveTo(q.x - x, -q.z - z); h.lineTo(q.x - x, -q.z + z); h.lineTo(q.x + x, -q.z + z); h.lineTo(q.x + x, -q.z - z); h.closePath(); } s.holes.push(h); });
    const g = new THREE.ShapeGeometry(s, 48); g.rotateX(-Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 9, p.getZ(i) / 9); return g;
  }

  // ---------- Leuchtschrift und Videowand ----------
  function bandTex() {
    const T = [['★ ' + NAME + ' STADION', '#ffd23a'], ['★ MONSTER SHOW', '#ff5a3a'], ['★ VOLLGAS!', '#5ad1ff'], ['★ SPRING ÜBER DIE LAVA', '#ff9a2a'], ['★ LOS, LOS, LOS!', '#8dff6a']], c = document.createElement('canvas'), g = c.getContext('2d'), schrift = () => { g.font = '900 46px "Arial Black",Arial,sans-serif'; g.textBaseline = 'middle'; };
    schrift(); const br = Math.min(4000, Math.ceil(T.reduce((n, t) => n + g.measureText(t[0]).width + 40, 0))); c.width = br; c.height = 64; g.fillStyle = '#0a0f2c'; g.fillRect(0, 0, br, 64); schrift(); let x = 20; T.forEach(([t, f]) => { g.fillStyle = f; g.fillText(t, x, 34); x += g.measureText(t).width + 40; });
    g.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < br; i += 4) g.fillRect(i, 0, 1, 64); for (let i = 0; i < 64; i += 4) g.fillRect(0, i, br, 1);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return { t, meter: br / 64 * 2.6 };
  }
  /** Logenring: Glasfronten mit warmem Licht, Gästen, Bildschirmen und Vorhängen (leuchtet selbst). */
  function logenTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#1c2440'; g.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 4; i++) { const x = i * 256, v = g.createLinearGradient(0, 40, 0, 200), warm = [['#ffd99a', '#a8662c'], ['#bfe3ff', '#3f6fa8'], ['#ffc27a', '#8a4a22'], ['#ffe6b8', '#b07a3a']][i]; v.addColorStop(0, warm[0]); v.addColorStop(1, warm[1]); g.fillStyle = v; g.fillRect(x + 12, 44, 232, 158); g.fillStyle = 'rgba(40,24,12,.35)'; g.fillRect(x + 12, 168, 232, 34);
      if (i !== 1) { g.fillStyle = ['#9c1f2a', '', '#1f4f9c', '#2f7a3a'][i]; [[0, 1], [206, -1]].forEach(([d]) => { for (let k = 0; k < 4; k++) g.fillRect(x + 14 + d + k * 7, 44, 5, 150); }); } g.fillStyle = '#0d1428'; g.fillRect(x + 92, 58, 74, 42); g.fillStyle = ['#e2443a', '#3ac06a', '#ffb12a', '#3a8bff'][i]; g.fillRect(x + 96, 62, 66, 34); g.fillStyle = '#fff'; g.font = '900 17px Arial'; g.textAlign = 'center'; g.fillText(['JONAS', 'LIVE', 'BOOM!', 'VOLLGAS'][i], x + 129, 85);
      for (let k = 0; k < 6; k++) { const px = x + 38 + k * 35 + wahl(i * 9 + k) * 12, h = 58 + wahl(i * 7 + k) * 14; g.fillStyle = ['#2a2030', '#39304a', '#4a2c26'][k % 3]; g.beginPath(); g.ellipse(px, 202 - h, 8.5, 10.5, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(px, 206, 15, h - 14, 0, 0, 7); g.fill(); if (k % 2) { g.lineWidth = 7; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(px + 10, 202 - h + 26); g.lineTo(px + 19, 202 - h - 8); g.stroke(); } }
      g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(x + 30, 44); g.lineTo(x + 84, 44); g.lineTo(x + 40, 202); g.lineTo(x + 12, 202); g.lineTo(x + 12, 110); g.fill(); g.fillStyle = '#10172e'; g.fillRect(x, 0, 12, 256); g.fillRect(x + 244, 0, 12, 256); g.fillRect(x + 125, 44, 4, 158); g.fillStyle = '#c9d2e6'; g.fillRect(x + 12, 40, 232, 4); g.fillRect(x + 12, 202, 232, 5); }
    g.fillStyle = '#28335c'; g.fillRect(0, 0, 1024, 40); g.fillRect(0, 207, 1024, 49); g.fillStyle = '#ffd23a'; g.fillRect(0, 30, 1024, 4); g.fillStyle = '#e23b2e'; g.fillRect(0, 214, 1024, 7); g.fillStyle = '#9fb2e8'; for (let i = 0; i < 32; i++) { g.beginPath(); g.arc(16 + i * 32, 16, 4, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  }
  /** Bande am Spielfeld: gepolsterte Felder mit Aufschrift, Sternen und Warnstreifen. */
  function bandeTex() {
    const F = [['#d8262b', '#fff', 'JONAS'], ['#f5f5f2', '#1b2a6b', '★ VOLLGAS ★'], ['#1f5fd8', '#ffd23a', 'MONSTER SHOW'], ['#ffc81e', '#1a1a1e', ''], ['#1c8f4a', '#fff', 'KRACH! BOOM!'], ['#20242e', '#ff8a1e', 'DINO-REIFEN'], ['#ff7a12', '#fff', 'LOS, LOS!'], ['#ffc81e', '#1a1a1e', '']], c = document.createElement('canvas'); c.width = 2048; c.height = 128; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
    F.forEach(([a, b, t], i) => { const x = i * 256; g.save(); g.beginPath(); g.rect(x, 0, 256, 128); g.clip(); g.fillStyle = a; g.fillRect(x, 0, 256, 128); if (!t) { g.fillStyle = b; for (let k = -2; k < 8; k++) { g.beginPath(); g.moveTo(x + k * 52, 128); g.lineTo(x + k * 52 + 26, 128); g.lineTo(x + k * 52 + 90, 0); g.lineTo(x + k * 52 + 64, 0); g.fill(); } } else { g.fillStyle = b; g.font = 'italic 900 ' + (t.length > 9 ? 34 : 58) + 'px "Arial Black",Arial,sans-serif'; g.fillText(t, x + 128, 68, 236); }
      const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(255,255,255,.42)'); v.addColorStop(0.2, 'rgba(255,255,255,.08)'); v.addColorStop(0.75, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = v; g.fillRect(x, 0, 256, 128); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 0, 3, 128); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 3, 0, 2, 128); [[16, 14], [240, 14], [16, 114], [240, 114]].forEach(([p, q]) => { g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(x + p, q, 5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(x + p - 1, q - 1, 2.6, 0, 7); g.fill(); }); g.restore(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  function tafelMalen(S, w) {
    const g = S.vg, sp = R.spiel; g.fillStyle = '#0b1030'; g.fillRect(0, 0, 640, 288); const v = g.createLinearGradient(0, 0, 640, 0); v.addColorStop(0, '#d4261a'); v.addColorStop(0.5, '#ff9a1e'); v.addColorStop(1, '#d4261a'); g.fillStyle = v; g.fillRect(0, 0, 640, 50);
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '900 34px "Arial Black",Arial,sans-serif'; const s = w ? Math.ceil(w.rest) : 0; g.fillText(w ? 'NOCH ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : 'GLEICH GEHT’S LOS!', 320, 27);
    if (!w || !sp || !w.trucks.length || w.trucks[0].kraft === undefined) { g.fillStyle = '#ffd23a'; g.font = '900 120px "Arial Black",Arial,sans-serif'; g.fillText(NAME, 320, 168, 600); return; }
    const l = w.trucks.map((k, i) => ({ k, f: sp.fahrzeuge[i], n: M.fahrerName(sp, i) })).filter((q) => q.f).sort((a, b) => (a.k.raus - b.k.raus) || b.k.punkte - a.k.punkte), h = 232 / Math.max(4, l.length);
    l.forEach((q, i) => { const y = 54 + h * (i + 0.5); g.fillStyle = i % 2 ? '#141b46' : '#1b2459'; g.fillRect(0, y - h / 2, 640, h - 2); g.globalAlpha = q.k.raus ? 0.4 : 1; g.fillStyle = '#' + q.f.auto.farbe.toString(16).padStart(6, '0'); g.fillRect(0, y - h / 2, 12, h - 2); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '900 ' + Math.min(32, h * 0.66) + 'px Arial,sans-serif'; g.fillText((i + 1) + '.  ' + q.n, 26, y, 300);
      g.fillStyle = '#39415f'; g.fillRect(345, y - 7, 110, 14); g.fillStyle = q.k.kraft > 50 ? '#3ed060' : q.k.kraft > 25 ? '#ffb02a' : '#ff3b2a'; g.fillRect(345, y - 7, 110 * Math.min(1, q.k.kraft / (q.k.ki ? GF.kraftKi : GF.kraft)), 14); g.textAlign = 'right'; g.fillStyle = '#ffd23a'; g.fillText(q.k.raus ? 'RAUS' : q.k.punkte.toLocaleString('de-DE'), 624, y); g.globalAlpha = 1; });
  }

  // ---------- Zuschauer ----------
  const VS_HOPP = 'attribute vec2 aP; uniform float uT; uniform float uJ;\n';
  function hopp(mat, U) {
    mat.onBeforeCompile = (s) => { s.uniforms.uT = U.uT; s.uniforms.uJ = U.uJ; s.vertexShader = VS_HOPP + s.vertexShader.replace('#include <color_vertex>', 'vColor = color.r > 0.985 && color.b > 0.985 ? instanceColor.rgb : color.rgb;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float w = fract(aP.y - uT * 0.055), ola = smoothstep(0.0, 0.02, w) * smoothstep(0.06, 0.025, w); transformed.y += abs(sin(uT * mix(3.4, 10.0, uJ) + aP.x * 6.283)) * mix(0.12, 0.85, uJ) * (0.4 + fract(aP.x * 7.3)) + ola * 1.15; }'); }; mat.customProgramCacheKey = () => 'monster-publikum'; return mat;
  }
  const TEAM = [0xe23b2e, 0x2f7fe0, 0x3fae3a, 0xf08a1c, 0xffd23a, 0xffffff];
  function publikum(g, U) {
    const plaetze = Array.from({ length: 12 }, () => []); [RANG1, RANG2].forEach((T, t) => { for (let r = 0; r < T.n; r++) umfang(T.r + r * T.tief + 0.75, 1.02, (x, z, a, i) => { const gang = Math.abs(((a * 13 / Math.PI) % 1) - 0.5) > 0.47; if (gang || wahl(i * 3.1 + r * 577 + t * 99) < 0.1) return; plaetze[Math.floor(((Math.atan2(z, x) / 6.2832 + 1) % 1) * 12) % 12].push([x, T.y + r * T.hoch, z, Math.atan2(x, z - Math.max(-A.halb, Math.min(A.halb, z))), i * 7 + r * 131 + t * 17]); }); });
    const b = new Bau(); b.add(new THREE.CylinderGeometry(0.3, 0.42, 0.95, 5, 1, true), 0xffffff, 0, 0.5, 0); b.box(0xffffff, 0.16, 0.7, 0.18, -0.45, 1.16, -0.05, 0.1, 0, 0.32); b.box(0xffffff, 0.16, 0.7, 0.18, 0.45, 1.16, -0.05, 0.1, 0, -0.32); b.add(new THREE.SphereGeometry(0.23, 6, 4), 0xe8b48c, 0, 1.27, 0); b.add(new THREE.SphereGeometry(0.255, 6, 2, 0, 6.2832, 0, 1.45), 0x3a2618, 0, 1.31, 0.03);
    const geo = R.Leute ? R.Leute.geometrie(1.2, 2.3) : b.geo(), mat = R.Leute ? R.Leute.material({ uT: U.uT, uniforms: { uJ: U.uJ }, kopf: 'attribute vec2 aP; uniform float uJ;', schluessel: 'S', hell: 1.25, jubel: 'float w = fract(aP.y - lZ * 0.055), ola = smoothstep(0.0, 0.02, w) * smoothstep(0.075, 0.03, w), j = clamp(max(uJ, ola) + 0.22, 0.0, 1.0);' }) : hopp(new THREE.MeshLambertMaterial({ vertexColors: true }), U), m = new THREE.Matrix4(), q = new THREE.Quaternion(), hochA = new THREE.Vector3(0, 1, 0), e = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), f = new THREE.Color(), netze = [], alle = [];
    plaetze.forEach((l, nr) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(wahl(i + nr * 5000) * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; }      // gemischt: weniger Zuschauer = überall lichter
      const ge = geo.clone(), im = new THREE.InstancedMesh(ge, mat, l.length), ap = new Float32Array(l.length * 2); l.forEach((s, i) => { p.set(s[0], s[1], s[2]); q.setFromAxisAngle(hochA, s[3]); im.setMatrixAt(i, m.compose(p, q, e)); const z = wahl(s[4]); if (z < 0.62) f.set(TEAM[(Math.floor((nr + (z < 0.1 ? 1 : 0)) / 2)) % TEAM.length]).multiplyScalar(0.72 + wahl(s[4] + 9) * 0.38); else f.setHSL(wahl(s[4] + 31), 0.55, 0.35 + wahl(s[4] + 77) * 0.35); im.setColorAt(i, f); ap[i * 2] = z; ap[i * 2 + 1] = (Math.atan2(s[2], s[0]) / 6.2832 + 1) % 1; if (i % 16 === 0) alle.push(s); });
      ge.setAttribute('aP', new THREE.InstancedBufferAttribute(ap, 2)); im.computeBoundingSphere(); im.name = 'MonsterPublikum'; im.userData.voll = l.length; g.add(im); netze.push(im); });
    // Fahnen
    const fb = new Bau(); fb.add(new THREE.PlaneGeometry(1.9, 1.15, 1, 1), 0xffffff, 0.95, 3.0, 0); fb.box(0x8a6a3a, 0.08, 2.4, 0.08, 0, 2.4, 0); const fg = fb.geo(), n = Math.min(260, alle.length), fm = new THREE.InstancedMesh(fg, hopp(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), U), n), fp = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const s = alle[(i * 7919) % alle.length]; p.set(s[0], s[1], s[2]); q.setFromAxisAngle(hochA, s[3] + (wahl(i) - 0.5)); fm.setMatrixAt(i, m.compose(p, q, e)); fm.setColorAt(i, f.set(TEAM[i % TEAM.length])); fp[i * 2] = wahl(i + 5); fp[i * 2 + 1] = (Math.atan2(s[2], s[0]) / 6.2832 + 1) % 1; } fg.setAttribute('aP', new THREE.InstancedBufferAttribute(fp, 2)); fm.frustumCulled = false; g.add(fm);
    // Handyblitze
    const pg = new THREE.BufferGeometry(), po = [], ps = []; alle.forEach((s, i) => { po.push(s[0], s[1] + 1.3, s[2]); ps.push(wahl(i * 3 + 1)); }); pg.setAttribute('position', new THREE.Float32BufferAttribute(po, 3)); pg.setAttribute('aS', new THREE.Float32BufferAttribute(ps, 1));
    const blitz = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, uniforms: { uT: U.uT, uJ: U.uJ, uH: U.uH }, vertexShader: 'attribute float aS; uniform float uT; uniform float uJ; uniform float uH; varying float vA;\nvoid main(){ float k = uT * 2.6 + aS * 40.0, z = fract(sin(floor(k) * 12.9 + aS * 78.2) * 43758.5); vA = z > mix(0.982, 0.93, uJ) ? 1.0 - fract(k) : 0.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = vA > 0.0 ? clamp(1.7 * projectionMatrix[1][1] * uH * 0.5 / max(1.0, gl_Position.w), 3.0, 26.0) : 0.0; }', fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0 || vA <= 0.0) discard; gl_FragColor = vec4(vec3(1.0, 0.98, 0.9), vA * pow(1.0 - r, 2.0)); }' })); blitz.frustumCulled = false; g.add(blitz);
    return netze;
  }

  function bauen(g) {
    const S = { uT: { value: 0 }, uJ: { value: 0 }, uH: { value: 720 }, takt: 0 }, fest = (m) => { m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); return m; }, F = M.festBau;
    // Bande: Betonsockel, Polster in bunten Feldern, Zaun
    const bunt = [0xe23b2e, 0xf4f4f4, 0x2f6fe0, 0xffd02a], stein = [0x67739a, 0x5b6790];
    S.bande = fest(new THREE.Mesh(zug([[W0 + 0.3, 0], [W0 + 0.3, 1.75], [W0 + 1.5, 1.75], [W0 + 1.5, 0.2], [W0 + 4.2, 0.2], [W0 + 4.2, RANG1.y]], (j, i) => (j < 1 ? bunt[i % 4] : j === 1 ? 0xffffff : 0x3b4360)), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    // Ränge (Stufen), Gang mit Lichtband, Rückwand, Dach
    const stufen = (T) => { const p = []; for (let r = 0; r < T.n; r++) { const x = T.r + r * T.tief - 0.3, y = T.y + r * T.hoch; p.push([x, y - (r ? 0 : 0)], [x + T.tief, y]); if (r + 1 < T.n) p.push([x + T.tief, y + T.hoch]); } return p.filter((q, i) => !i || q[0] !== p[i - 1][0] || q[1] !== p[i - 1][1]); };
    const e1 = RANG1.r + RANG1.n * RANG1.tief - 0.3, e2 = RANG2.r + RANG2.n * RANG2.tief - 0.3, block = [0x3c57b4, 0x4a68c4, 0xa83545, 0x3c57b4, 0x4a68c4, 0x3a8a68];
    const rangFarbe = (j, i) => { const k = block[Math.floor(i / 9) % block.length]; return j % 2 ? k : new THREE.Color(k).multiplyScalar(0.8).getHex(); };
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    S.rang = [fest(new THREE.Mesh(zug(stufen(RANG1), rangFarbe), mat)), fest(new THREE.Mesh(zug(stufen(RANG2), rangFarbe), mat)),
      fest(new THREE.Mesh(zug([[e1, RANG1.y + (RANG1.n - 1) * RANG1.hoch], [e1, 11], [e1 + 3.5, 11], [e1 + 3.5, 15.2], [RANG2.r - 0.9, 13.2], [RANG2.r - 0.9, 16.9], [RANG2.r - 0.3, 16.9], [RANG2.r - 0.3, RANG2.y]], (j, i) => (j === 4 ? 0x14182c : stein[(i + j) % 2])), mat)),
      fest(new THREE.Mesh(zug([[e2, RANG2.y + (RANG2.n - 1) * RANG2.hoch], [e2, 37], [e2 + 1.5, 45], [W0 + 14, 41.6], [W0 + 14, 40.2], [e2 + 1.5, 43]], (j, i) => (j < 1 ? stein[i % 2] : j === 4 ? (i % 3 ? 0x2b3350 : 0x3a4468) : 0x3f4a70)), mat))];
    S.licht = fest(new THREE.Mesh(zug([[e1 + 3.3, 11.6], [e1 + 3.3, 12.5]], (j, i) => (i % 3 === 0 ? 0x2a3050 : 0xffd9a0)), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })));
    // Leuchtschrift: vor dem oberen Rang und an der Dachkante
    const bt = bandTex(); S.band = bt.t; const U2 = bt.meter; [[RANG2.r - 1.05, 13.4, 16.0], [W0 + 13.8, 40.3, 42.6]].forEach(([r, y0, y1], i) => { const ge = zug([[r, y0], [r, y1]], () => 0xffffff, i ? U2 * 0.9 : U2), uv = ge.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k)); const m = new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ map: bt.t, side: THREE.DoubleSide, fog: false, toneMapped: false })); fest(m); });
    // 23.12.: Logenring an der Rückwand des oberen Rangs, bedruckte Bande, Geländer, Lichtband unter dem Dach
    { const lt = logenTex(), y0 = RANG2.y + (RANG2.n - 1) * RANG2.hoch + 2.3, ring = (r, a, b, t, m, hell) => fest(new THREE.Mesh(zug([[r, a], [r, b]], () => (hell || 0xffffff), m), new THREE.MeshBasicMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false })));
      ring(e2 - 0.25, y0, y0 + 6.4, lt, 25, 0xd8d8d8); S.bandeBild = fest(new THREE.Mesh(zug([[W0 + 0.24, 0.02], [W0 + 0.24, 1.76]], () => 0xffffff, 27.8), new THREE.MeshLambertMaterial({ map: bandeTex(), vertexColors: true, side: THREE.DoubleSide, emissive: 0x2a2a2a })));
      const gb = new Bau(); [[W0 + 4.1, RANG1.y, 1.1], [RANG2.r - 0.6, 16.9, 0.75]].forEach(([r, y, h]) => { umfang(r, 2.6, (x, z) => gb.add(new THREE.CylinderGeometry(0.045, 0.045, h, 5, 1, true), 0xc9ced6, x, y + h / 2, z)); }); fest(new THREE.Mesh(gb.geo(), mat));
      [[W0 + 4.1, RANG1.y + 1.1], [W0 + 4.1, RANG1.y + 0.6], [RANG2.r - 0.6, 17.65]].forEach(([r, y]) => fest(new THREE.Mesh(zug([[r - 0.05, y], [r + 0.05, y + 0.09]], () => 0xdfe4ea), mat)));
      fest(new THREE.Mesh(zug([[e2 + 0.9, 39.4], [e2 + 0.9, 39.9]], (j, i) => [0x3aa0ff, 0x3aa0ff, 0xff4a8a, 0xff4a8a, 0xffc23a, 0xffc23a][i % 6]), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false }))); }
    // Traversen, Strahler, Lichtkegel
    const tb = new Bau(), lb = new Bau(), kegel = [], gl = []; umfang(W0 + 15, 21, (x, z, a, i) => { const az = Math.max(-A.halb, Math.min(A.halb, z)), nx = x / (W0 + 15), nz = (z - az) / (W0 + 15), k = Math.atan2(nx, nz), o = (r, y) => [nx * r, y, az + nz * r];
      let q = o(W0 + 33, 42.3); tb.box(0x59637f, 0.8, 1.6, 40, q[0], q[1], q[2], -0.07, k, 0); q = o(W0 + 13, 38.4); tb.box(0x2c3348, 9, 3.6, 0.9, q[0], q[1], q[2], 0.35, k, 0); for (let u = 0; u < 5; u++) for (let v = 0; v < 2; v++) { const c = Math.cos(k), s = Math.sin(k), ox = (u - 2) * 1.7, p = o(W0 + 12.4 + v * 0.35, 37.6 + v * 1.6); lb.box(0xfffdf0, 1.35, 1.25, 0.5, p[0] + c * ox, p[1], p[2] - s * ox, 0.35, k, 0); }
      const p = o(W0 + 11.6, 38.3); gl.push(p[0], p[1], p[2]); if (i % 3 === 0) kegel.push([p, [nx * W0 * 0.45, 0, az * 0.7 + nz * W0 * 0.45]]); });
    S.rang.push(fest(new THREE.Mesh(tb.geo(), mat))); fest(new THREE.Mesh(lb.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false })));
    const kg = new THREE.BufferGeometry(), kp = [], ka = [], hoch = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), qq = new THREE.Quaternion(); kegel.forEach(([a, b]) => { v.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); const l = v.length() * 0.92; qq.setFromUnitVectors(hoch, v.normalize()); const n = 14; for (let i = 0; i < n; i++) { const P = (w, r, y) => { const t = new THREE.Vector3(Math.cos(w) * r, y, Math.sin(w) * r).applyQuaternion(qq); return [a[0] + t.x, a[1] + t.y, a[2] + t.z]; }, w0 = i / n * 6.2832, w1 = (i + 1) / n * 6.2832, A0 = P(w0, 1.6, 0), B0 = P(w1, 1.6, 0), A1 = P(w0, 13, -l), B1 = P(w1, 13, -l); kp.push(...A0, ...B0, ...B1, ...A0, ...B1, ...A1); ka.push(1, 1, 0, 1, 0, 0); } });
    kg.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3)); kg.setAttribute('aA', new THREE.Float32BufferAttribute(ka, 1)); kg.computeVertexNormals();
    S.kegel = fest(new THREE.Mesh(kg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false, vertexShader: 'attribute float aA; varying float vA; varying vec3 vN; varying vec3 vV; void main(){ vA = aA; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vA; varying vec3 vN; varying vec3 vV; void main(){ float k = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(1.0, 0.95, 0.82), vA * vA * k * k * 0.2); }' }))); S.kegel.renderOrder = 6; S.kegel.frustumCulled = false;
    { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,252,235,1)'); r.addColorStop(0.18, 'rgba(255,244,205,.55)'); r.addColorStop(0.5, 'rgba(255,225,160,.12)'); r.addColorStop(1, 'rgba(255,220,150,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(gl, 3)); const p = new THREE.Points(pg, new THREE.PointsMaterial({ size: 24, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); p.frustumCulled = false; p.renderOrder = 7; g.add(p); }
    // Videowände: ein Bild für alle vier
    const vc = document.createElement('canvas'); vc.width = 640; vc.height = 288; S.vg = vc.getContext('2d'); S.video = new THREE.CanvasTexture(vc); S.video.colorSpace = THREE.SRGBColorSpace; S.video.anisotropy = 4; tafelMalen(S, null);
    const vp = [], vu = [], vb = new Bau(), B = 40, H = 18, Y = 29.5, ab = W0 + 15; [[0, -(A.halb + ab), 0], [0, A.halb + ab, Math.PI], [ab, 0, -Math.PI / 2], [-ab, 0, Math.PI / 2]].forEach(([x, z, k]) => { const c = Math.cos(k), s = Math.sin(k), P = (u, y, w) => [x + u * c + w * s, y, z - u * s + w * c], e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, y]) => ({ p: P(u * B / 2, Y + y * H / 2, 0.7), u: [(u + 1) / 2, (y + 1) / 2] })); [0, 1, 2, 0, 2, 3].forEach((i) => { vp.push(...e[i].p); vu.push(...e[i].u); }); let m = P(0, Y, 0); vb.box(0x20263a, B + 1.6, H + 1.6, 1.2, m[0], m[1], m[2], 0, k, 0); [-0.4, 0.4].forEach((u) => { m = P(u * B, 40.5, 0); vb.box(0x59637f, 0.5, 4.5, 0.5, m[0], m[1], m[2], 0, k, 0); }); });
    const vgeo = new THREE.BufferGeometry(); vgeo.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); vgeo.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2)); fest(new THREE.Mesh(vgeo, new THREE.MeshBasicMaterial({ map: S.video, fog: false, toneMapped: false }))); fest(new THREE.Mesh(vb.geo(), mat));
    S.pub = publikum(g, S); dichte(S, (R.Grafik && R.Grafik.stufe) || 'normal'); return S;
  }
  /** Zuschauerzahl je Grafikstufe (zu zweit weniger: alles wird zweimal gezeichnet). */
  function dichte(S, stufe) { const zwei = R.spiel && R.spiel.kameras && R.spiel.kameras.length === 2, f = (R.Leute ? (stufe === 'normal' ? 0.75 : 1) * (zwei ? 0.85 : 1) : (stufe === 'ultra' ? 1 : stufe === 'schoen' ? 0.8 : 0.5) * (zwei ? 0.6 : 1)); S.pub.forEach((m) => { m.count = Math.round(m.userData.voll * f); }); }
  function bild(S, w, dt, jubel) {
    S.uT.value += dt; S.uJ.value += ((jubel > 0 ? 1 : 0) - S.uJ.value) * Math.min(1, dt * 4); S.band.offset.x -= dt * 0.03; if (S.band.offset.x < -1) S.band.offset.x += 1; const sp = R.spiel; if (sp && sp.renderer) S.uH.value = sp.renderer.domElement.height;
    S.takt -= dt; if (S.takt <= 0 && w) { S.takt = 0.5; tafelMalen(S, w); S.video.needsUpdate = true; }
  }
  M.stadion = { bauen, bild, dichte, bodenNetz, erdig, zug, umfang };
})();
