// ============================================================
// Krasse Tasten – Anzeige für Motorrad und Monster Show. Rechnet nichts, liest nur sp._krass und die Wirkungen am Vehicle (krassKern.js).
//   Leiste    je Spieler Knöpfe mit Taste und Kraft-Balken, rechts am Rand; bei Touch-Bedienung waagrecht oben. Klick und Finger lösen aus.
//   Effekte   Flammen/Pups-Wolke, Flügel, Magnet, Beben (Ring + Brocken), Party-Licht, Funken; hängen an der Trick-Gruppe des Fahrzeugs und drehen sich mit.
//   Größe     Mega-Truck der Monster Show (Motorrad: spassZauberUI.js) · Menü  „🤪 Krasse Tasten: Aus / An / Unendlich“
// ============================================================
(function () {
  const R = window.Rennspiel, X = R && R.Krass;
  if (!X || !X.spiel || !R.Menue || !R.dach || typeof THREE === 'undefined') return;
  const W = X.W, MO = X.MONSTER;
  const css = document.createElement('style'); css.id = 'krass-stil';
  css.textContent = `.kr-leiste{position:fixed;z-index:92;right:.8vw;bottom:1.8vh;display:flex;flex-direction:column;gap:.35vh;font:800 clamp(11px,2.05vh,28px)/1 Arial,sans-serif;color:#fff;pointer-events:none;user-select:none;-webkit-user-select:none}
.kr-leiste button{all:unset;box-sizing:border-box;pointer-events:auto;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:.3em;width:4.3em;height:2.35em;border-radius:.7em;background:rgba(20,28,60,.78);border:.12em solid rgba(255,255,255,.55);touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.kr-leiste button span{font-size:1.35em}.kr-leiste button b{color:#ffd23a}.kr-leiste button.zu{opacity:.45}.kr-leiste button.an{border-color:#ffd23a;background:rgba(200,90,20,.9)}.kr-leiste button.warte{opacity:1;border-color:#6fe08b;animation:kr-warte .45s infinite alternate}@keyframes kr-warte{to{background:rgba(40,150,80,.95)}}.kr-leiste button.nein{animation:kr-nein .09s 4 alternate}@keyframes kr-nein{from{transform:translateX(-.25em)}to{transform:translateX(.25em)}}
.kr-kraft{height:.85em;width:4.3em;border-radius:.5em;background:rgba(20,28,60,.85);border:.12em solid rgba(255,255,255,.75);overflow:hidden;box-sizing:border-box}.kr-kraft i{display:block;height:100%;transform-origin:left;background:linear-gradient(90deg,#ff5a2a,#ffd23a 60%,#4fe07a)}
.kr-leiste.tacho{bottom:18.5vh;font-size:clamp(11px,1.75vh,24px)}html.touch-an .mo-feld .mo-blase{top:34%}.kr-leiste.leer .kr-kraft{animation:kr-leer .16s 4 alternate}@keyframes kr-leer{to{border-color:#ff3b3b;transform:scale(1.12)}}@media (prefers-reduced-motion:reduce){.kr-leiste button.nein{animation:none;border-color:#ff3b3b}.kr-leiste button.warte{animation:none;background:rgba(40,150,80,.95)}.kr-leiste.leer .kr-kraft{animation:none;border-color:#ff3b3b}}
.kr-leiste.quer{flex-direction:row;align-items:center;gap:5px}.kr-leiste.quer button{width:44px;height:44px;font-size:16px}.kr-leiste.quer button b{display:none}.kr-leiste.quer .kr-kraft{width:52px;height:13px}
.m-krass.fokus{outline:.2em solid var(--gelb,#ffd23a);outline-offset:.1em}`;
  document.head.appendChild(css);

  // ---------- Töne ----------
  const ton = (art) => { const A = R.Audio, f = TON[art]; try { if (f && A && A._bereit && A._bereit()) f((...q) => A._ton(...q)); } catch (e) { /* nur Ton */ } };
  const TON = {
    hupf: (t) => t(220, 760, 0.28, 'triangle', 0.4, 0),
    trick: (t) => { t(330, 990, 0.2, 'triangle', 0.35, 0); t(990, 1320, 0.16, 'triangle', 0.25, 0.16); },
    rakete: (t) => { t(90, 420, 0.9, 'sawtooth', 0.22, 0); t(180, 840, 0.7, 'square', 0.07, 0); },
    riese: (t) => t(160, 50, 0.7, 'sawtooth', 0.35, 0),
    fluegel: (t) => [523, 659, 784].forEach((q, i) => t(q, q * 1.02, 0.25, 'triangle', 0.25, i * 0.09)),
    magnet: (t) => [300, 450, 300, 450].forEach((q, i) => t(q, q, 0.09, 'square', 0.1, i * 0.1)),
    beben: (t) => { t(70, 28, 1.1, 'sawtooth', 0.6, 0); t(48, 24, 1.3, 'sine', 0.8, 0.05); },
    zufall: (t) => [523, 587, 659, 784, 1047].forEach((q, i) => t(q, q, 0.09, 'square', 0.12, i * 0.07)),
    leer: (t) => t(180, 120, 0.15, 'square', 0.12, 0),
    pups: (t) => { t(120, 62, 0.42, 'sawtooth', 0.45, 0); t(96, 70, 0.3, 'square', 0.2, 0.1); t(140, 58, 0.35, 'sawtooth', 0.35, 0.36); },
  };

  // ---------- Leiste ----------
  let leisten = [];
  const finger = () => document.documentElement.classList.contains('touch-an');
  X.anzeigeStart = function (sp) {
    leisten.forEach((l) => l.el.remove()); leisten = []; aufraeumen(); if (!sp._krass) return; if (sp.kameras.length > 1) riesenDurchsicht(sp);
    const zwei = sp.kameras.length > 1;
    for (let nr = 0; nr < sp.kameras.length; nr++) {
      const i = sp.fahrzeuge.findIndex((f) => f.istSpieler && f.spielerNr === nr); if (i < 0) continue;
      const el = document.createElement('div'), ids = zwei ? X.ZWEI : X.ARTEN.map((a) => a.id); el.className = 'kr-leiste' + (MO && R.Monster.show ? '' : ' tacho'); if (zwei && sp.halbe(nr) === 0) el.style.right = 'calc(50% + .8vw)';
      el.innerHTML = '<div class="kr-kraft" title="Kraft"><i></i></div>' + ids.map((id, n) => { const a = X.art(id), t = X.beschriftung(zwei, nr, n); return `<button data-id="${id}" title="${a.name} (Taste ${t})" aria-label="${a.name}, Taste ${t}"><span>${a.em}</span><b>${t}</b></button>`; }).join('');
      const knoepfe = [...el.querySelectorAll('button')];
      knoepfe.forEach((b) => {
        const id = b.dataset.id, los = () => { if (id === 'trick') X.halten(sp, i, false); };
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (id === 'trick') X.halten(sp, i, true); X.tu(sp, i, id); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => b.addEventListener(n, los));
        ['touchstart', 'touchmove', 'touchend', 'click'].forEach((n) => b.addEventListener(n, (e) => e.stopPropagation(), { passive: true }));      // nicht zusätzlich lenken
      });
      document.body.appendChild(el); leisten.push({ el, i, knoepfe, balken: el.querySelector('i'), kraft: -1, da: null, quer: null });
    }
  };
  function leisteZeigen(sp) {
    const an = X.aktiv(sp) && !sp.pausiert, quer = finger();
    leisten.forEach((l) => {
      const k = sp._krass && sp._krass.fz[l.i], f = sp.fahrzeuge && sp.fahrzeuge[l.i], t = sp.rennen && sp.rennen.teilnehmer[l.i], da = !!(an && k && f && !f.ausgeschieden && !(t && t.imZiel) && !document.getElementById('mo-karte'));
      if (l.da !== da) { l.da = da; l.el.style.display = da ? '' : 'none'; } if (!da) return;
      if (l.quer !== quer) { l.quer = quer; l.el.classList.toggle('quer', quer); querLegen(l, quer); }
      const kraft = X.wahl === 'unendlich' ? 100 : Math.round(k.kraft); if (kraft !== l.kraft) { l.kraft = kraft; l.balken.style.transform = `scaleX(${kraft / 100})`; }
      const v = f.vehicle, laeuft = { rakete: v._kRakete > 0, fluegel: v._kFluegel > 0, magnet: k.magnet > 0, riese: !!v._kRiese };
      l.knoepfe.forEach((b) => { const id = b.dataset.id, z = (kraft < X.art(id).preis ? 1 : 0) + (laeuft[id] ? 2 : 0) + (k.vormerk && k.vormerk.id === id ? 4 : 0); if (b._z !== z) { b._z = z; b.classList.toggle('zu', !!(z & 1)); b.classList.toggle('an', !!(z & 2)); b.classList.toggle('warte', !!(z & 4)); } });
    });
  }
  /** Touch: waagrecht oben, etwas rechts der Mitte (links stehen Pause und Knöpfe), unter Uhr und Aufgabe (Monster) bzw. Platz und Zeit (Motorrad). */
  function querLegen(l, quer) {
    const s = l.el.style, zwei = leisten.length > 1, sp = R.spiel, h = zwei && sp.halbe(sp.fahrzeuge[l.i].spielerNr);
    if (zwei) { Object.assign(s, quer ? { right: 'auto', left: h === 0 ? '27%' : '75%', bottom: 'auto', top: innerHeight < 500 && h === 0 ? '49vh' : MO ? '30vh' : '36vh', transform: 'translateX(-50%)' } : { right: h === 0 ? 'calc(50% + .8vw)' : '', left: '', bottom: '', top: '', transform: '' }); return; }
    Object.assign(s, quer ? { right: 'auto', left: '54%', bottom: 'auto', top: MO ? '17vh' : '15vh', transform: 'translateX(-50%)' } : { right: '', left: '', bottom: '', top: '', transform: '' });
  }

  // ---------- Teile am Fahrzeug ----------
  const teile = {}, einmal = (n, fn) => teile[n] || (teile[n] = fn());
  const leucht = (farbe, op) => new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  /** Gruppe, die Tricks mitmacht, mit Ursprung am Boden: Truck kippe → innen, Motorrad purzel → inhalt. */
  const halter = (m) => { const u = m.userData; return (u.kippe && u.kippe.children[0]) || u.inhalt || m; };
  const MASS = MO ? { flammeX: 0.95, flammeY: 1.5, flammeZ: 2.9, flamme: 1.9, fluegelX: 1.15, fluegelY: 2.7, fluegel: 1.7, magnetY: 5.4, magnet: 1.5, licht: 4.6 } : { flammeX: 0.17, flammeY: 0.55, flammeZ: 0.95, flamme: 0.75, fluegelX: 0.18, fluegelY: 0.95, fluegel: 0.72, magnetY: 2.6, magnet: 0.6, licht: 2.2 };
  function flammeBauen(m) {
    const geo = einmal('flammeG', () => { const c = new THREE.ConeGeometry(0.42, 2.6, 12, 1, true); c.rotateX(Math.PI / 2); c.translate(0, 0, 1.3); return c; }), aussen = einmal('flammeA', () => leucht(0xff6a14, 0.8)), kern = einmal('flammeK', () => leucht(0xffe89a, 0.95));
    const g = new THREE.Group(); [-1, 1].forEach((q) => { const p = new THREE.Group(), a = new THREE.Mesh(geo, aussen), b = new THREE.Mesh(geo, kern); b.scale.set(0.5, 0.5, 0.6); p.add(a, b); p.position.set(q * MASS.flammeX, MASS.flammeY, MASS.flammeZ); g.add(p); }); halter(m).add(g); return g;
  }
  function fluegelBauen(m) {
    const geo = einmal('fluegelG', () => { const s = new THREE.Shape(); s.moveTo(0, -0.7); s.quadraticCurveTo(1.6, -1.05, 3.2, -0.2); s.quadraticCurveTo(3.8, 0.2, 3.1, 0.5); s.quadraticCurveTo(2.8, 0.35, 2.5, 0.62); s.quadraticCurveTo(2.2, 0.5, 1.9, 0.86); s.quadraticCurveTo(1.55, 0.7, 1.2, 1.05); s.quadraticCurveTo(0.7, 0.85, 0, 1.0); const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false, curveSegments: 6 }); g.rotateX(Math.PI / 2); return g; });
    const weiss = einmal('fluegelW', () => new THREE.MeshLambertMaterial({ color: 0xfff6dc, emissive: 0x4a4230, side: THREE.DoubleSide })), gelb = einmal('fluegelY', () => new THREE.MeshLambertMaterial({ color: 0xffb52a, emissive: 0x3a2400, side: THREE.DoubleSide }));
    const g = new THREE.Group(); [1, -1].forEach((q) => { const a = new THREE.Group(), b = new THREE.Mesh(geo, weiss), c = new THREE.Mesh(geo, gelb); c.scale.set(0.6, 1, 0.62); c.position.y = 0.06; a.add(b, c); a.position.set(q * MASS.fluegelX, MASS.fluegelY, 0); a.userData.q = q; g.add(a); }); halter(m).add(g); return g;
  }
  function magnetBauen(m) {
    const bogen = einmal('magnetG', () => { const t = new THREE.TorusGeometry(0.62, 0.24, 10, 20, Math.PI); return t; }), bein = einmal('magnetB', () => new THREE.CylinderGeometry(0.24, 0.24, 0.5, 12)), rot = einmal('magnetR', () => new THREE.MeshLambertMaterial({ color: 0xe02a22, emissive: 0x3a0603 })), silber = einmal('magnetS', () => new THREE.MeshLambertMaterial({ color: 0xe8edf4, emissive: 0x30343a }));
    const g = new THREE.Group(); g.add(new THREE.Mesh(bogen, rot)); [-1, 1].forEach((q) => { const a = new THREE.Mesh(bein, rot), b = new THREE.Mesh(bein, silber); a.position.set(q * 0.62, -0.22, 0); b.position.set(q * 0.62, -0.62, 0); b.scale.y = 0.6; g.add(a, b); }); g.position.y = MASS.magnetY; g.scale.setScalar(MASS.magnet); m.add(g); return g;
  }
  function lichtBauen(m) { const l = new THREE.Mesh(einmal('lichtG', () => new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2)), leucht(0xffffff, 0.5)); l.position.y = 0.16; l.scale.setScalar(MASS.licht); m.add(l); return l; }

  // ---------- Teile in der Welt: Funken, Bebenring, Brocken ----------
  /** Funkenpunkt: rund mit weichem Rand, nah an der Kamera höchstens 22 Bildpunkte groß. */
  const punktBild = () => einmal('punkt', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 31); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.55, 'rgba(255,255,255,1)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); });
  function punktMaterial() {
    const m = new THREE.PointsMaterial({ size: MO ? 0.6 : 0.34, vertexColors: true, map: punktBild(), transparent: true, depthWrite: false });
    m.onBeforeCompile = (s) => { s.uniforms.krMax = { value: 22 * (R.spiel.renderer.getPixelRatio() || 1) }; s.vertexShader = 'uniform float krMax;\n' + s.vertexShader.replace(/}\s*$/, 'gl_PointSize = min(gl_PointSize, krMax); }'); }; return m;
  }
  let feld = null; const ringe = [], N = 260, ANZ = 46, PUFFS = 26;
  function aufraeumen() { ringe.length = 0; feld = null; }      // die Szene räumt ihre Netze selbst weg
  function feldHolen(sp) {
    if (feld && feld.szene === sp.szene) return feld;
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3).fill(-1000), col = new Float32Array(N * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const punkte = new THREE.Points(geo, punktMaterial()); punkte.frustumCulled = false; punkte.name = 'KrassFunken';
    const brocken = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshLambertMaterial({ color: 0x8a6a48 }), ANZ); brocken.frustumCulled = false; brocken.name = 'KrassBrocken'; brocken.visible = false;
    const wolke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ color: 0x9be25a, emissive: 0x2c5a10, transparent: true, opacity: 0.55, depthWrite: false }), PUFFS); wolke.frustumCulled = false; wolke.name = 'KrassWolke'; wolke.visible = false; sp.szene.add(punkte, brocken, wolke);
    return (feld = { szene: sp.szene, geo, pos, col, vel: new Float32Array(N * 3), leben: new Float32Array(N), kopf: 0, punkte, brocken, b: [], wolke, w: [] });
  }
  const BUNT = [0xff3b6b, 0xffc21a, 0x2ed3c6, 0x7ed321, 0x7a5cff, 0xff8a1a], ROTGELB = [0xffd23a, 0xff8a1a, 0xff4a1a], _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function funken(sp, ort, n, farben, kraft) {
    const F = feldHolen(sp); for (let j = 0; j < n; j++) { const i = F.kopf; F.kopf = (i + 1) % N; const w = Math.random() * 6.283, r = Math.random() * kraft; F.pos.set([ort.x, ort.y, ort.z], i * 3); F.vel.set([Math.cos(w) * r, kraft * (0.4 + Math.random()), Math.sin(w) * r], i * 3); _c.set(farben[Math.floor(Math.random() * farben.length)]); F.col.set([_c.r, _c.g, _c.b], i * 3); F.leben[i] = 1.1 + Math.random() * 0.9; } F.geo.attributes.color.needsUpdate = true; F.lebt = true;
  }
  /** Grünes Wölkchen: steigt auf, wird größer, verblasst durch Schrumpfen. */
  function pupsen(sp, p) { const F = feldHolen(sp); if (F.w.length >= PUFFS) F.w.shift(); F.w.push({ x: p.x, y: p.y, z: p.z, t: 0, g: (MO ? 0.95 : 0.42) * (0.7 + Math.random() * 0.6), d: Math.random() * 6 }); F.wolke.visible = true; }
  function bebenZeigen(sp, ort) {
    const F = feldHolen(sp), m = new THREE.Mesh(einmal('ringG', () => new THREE.RingGeometry(0.84, 1, 56).rotateX(-Math.PI / 2)), leucht(0xffa02a, 0.9)); m.position.set(ort.x, ort.y + 0.55, ort.z); sp.szene.add(m); ringe.push({ m, t: 0 });
    F.b = Array.from({ length: ANZ }, (_, i) => { const w = i / ANZ * 6.283 * 3, r = 5 + 26 * i / ANZ; return { x: ort.x + Math.cos(w) * r, y: ort.y, z: ort.z + Math.sin(w) * r, v: 7 + Math.random() * 7, h: 0, t: -r * 0.018, d: 2 + Math.random() * 7, g: 0.5 + Math.random() }; }); F.brocken.visible = true;
  }
  function weltBewegen(sp, dt) {
    for (let n = ringe.length - 1; n >= 0; n--) { const r = ringe[n], s = 2 + (r.t += dt) * 60; r.m.scale.set(s, 1, s); r.m.material.opacity = Math.max(0, 0.9 - r.t); if (r.t > 0.9) { sp.szene.remove(r.m); r.m.material.dispose(); ringe.splice(n, 1); } }
    const F = feld; if (!F || F.szene !== sp.szene) return;
    if (F.lebt) { F.lebt = false; for (let i = 0; i < N; i++) { if (F.leben[i] <= 0) continue; F.leben[i] -= dt; const o = i * 3; if (F.leben[i] <= 0) { F.pos[o + 1] = -1000; continue; } F.lebt = true; F.vel[o + 1] -= 12 * dt; for (let a = 0; a < 3; a++) F.pos[o + a] += F.vel[o + a] * dt; } F.geo.attributes.position.needsUpdate = true; }
    if (F.wolke.visible) { for (let i = 0; i < PUFFS; i++) { const w = F.w[i]; let g = 0; if (w) { w.t += dt; w.y += dt * 1.1; const q = w.t / 1.3; g = q < 1 ? w.g * Math.min(1, 0.35 + q * 2.2) * Math.min(1, (1 - q) * 2.5) : 0; _p.set(w.x, w.y, w.z); _e.set(w.d, w.d * 2 + w.t, 0); } F.wolke.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), _s.setScalar(g))); } F.wolke.instanceMatrix.needsUpdate = true; while (F.w.length && F.w[0].t > 1.3) F.w.shift(); if (!F.w.length) F.wolke.visible = false; }
    if (F.brocken.visible) { let an = false; F.b.forEach((b, i) => { b.t += dt; if (b.t > 0) { b.v -= 20 * dt; b.h += b.v * dt; } const da = b.t > 0 && b.h > -0.6; if (b.t <= 0 || da) an = true; _s.setScalar(da ? b.g : 0); F.brocken.setMatrixAt(i, _m.compose(_p.set(b.x, b.y + b.h, b.z), _q.setFromEuler(_e.set(b.t * b.d, b.t * b.d * 0.6, 0)), _s)); }); F.brocken.instanceMatrix.needsUpdate = true; if (!an) F.brocken.visible = false; }
  }
  /** Zu zweit: Steht ein fremder Riese zwischen Kamera und eigenem Fahrzeug, wird er (mit Schutzblase) nur in dieser Bildhälfte nicht gezeichnet. */
  function riesenDurchsicht(sp) {
    const r = sp.renderer; if (!r || r._krassSicht) return; r._krassSicht = true; const weg = [], zeichnen = r.render;      // nicht über Szene.onBeforeRender: das gehört innenraum.js
    r.render = function (szene, kamera) {
      const k = szene === sp.szene && sp._krass && sp.kameras.length > 1 && sp.kameras.find((q) => q.kamera === kamera); if (k) ausblenden(k, kamera);
      try { return zeichnen.apply(this, arguments); } finally { while (weg.length) weg.pop().visible = true; }
    };
    function ausblenden(k, kamera) {
      sp.fahrzeuge.forEach((f, i) => {
        if (f.vehicle === k.ziel || !f.mesh || !f.mesh.visible || !f.vehicle._kRiese) return;
        const p = f.mesh.position, c = kamera.position, dx = k.ziel.x - c.x, dz = k.ziel.z - c.z, l = Math.hypot(dx, dz) || 1, vorn = ((p.x - c.x) * dx + (p.z - c.z) * dz) / l, quer = Math.abs((p.x - c.x) * dz - (p.z - c.z) * dx) / l;
        if (vorn < -(MO ? 5 : 2.5) || vorn > l + (MO ? 2 : 1) || quer > (MO ? 4.5 : 1.6)) return;
        const w = MO && sp.monsterWelt && sp.monsterWelt.gefahr, b = w && w.blasen && w.blasen[i]; [f.mesh, b].forEach((o) => { if (o && o.visible) { o.visible = false; weg.push(o); } });
      });
    }
  }
  const ortVon = (sp, i, h) => { const p = sp.fahrzeuge[i].mesh.position; return { x: p.x, y: p.y + (h || 0), z: p.z }; };
  X.effekt = function (sp, art, i, x) {
    if (art === 'nein') { const l = leisten.find((q) => q.i === i), b = l && l.knoepfe.find((q) => q.dataset.id === x); if (b) { b.classList.remove('nein'); void b.offsetWidth; b.classList.add('nein'); } ton('leer'); return; }
    ton(art === 'zufall' && x === 'pups' ? 'pups' : art); if (!sp.fahrzeuge[i].istSpieler) return;
    if (art === 'leer') { const l = leisten.find((q) => q.i === i); if (l) { l.el.classList.remove('leer'); void l.el.offsetWidth; l.el.classList.add('leer'); } return; }
    if (art === 'beben') { bebenZeigen(sp, ortVon(sp, i)); sp.kameras.forEach((k) => k.wackeln(k.ziel === sp.fahrzeuge[i].vehicle ? 9 : 6)); }
    else if (art === 'zufall') funken(sp, ortVon(sp, i, 1.5), 70, BUNT, 9); else if (art === 'riese') funken(sp, ortVon(sp, i, 1), 50, ROTGELB, 9); else if (art === 'hupf' || art === 'fluegel') funken(sp, ortVon(sp, i, 0.3), 16, ROTGELB, 5);
  };

  // ---------- Je Bild ----------
  function teileZeigen(sp, dt) {
    const Q = sp._krass, t = performance.now() / 1000; if (!Q || !sp.fahrzeuge) return;
    sp.fahrzeuge.forEach((f, i) => {
      const v = f.vehicle, m = f.mesh, k = Q.fz[i]; if (!m || !k) return; const u = m.userData, fahrt = sp.zustand === 'rennen';
      const brennt = fahrt && v._kRakete > 0; if (brennt && !u.krFlamme) u.krFlamme = flammeBauen(m);
      if (u.krFlamme) { u.krFlamme.visible = brennt; if (brennt) {
          const pu = v._kPups > 0, s = MASS.flamme * Math.max(0.25, Math.min(1, v._kRakete / W.ausklingen)); u.krFlamme.children.forEach((p, j) => { p.visible = !pu; p.scale.set(s, s, s * (0.9 + 0.3 * Math.sin(t * 47 + j * 2) + 0.15 * Math.sin(t * 91))); });
          if (pu && dt > 0 && (k.puff = (k.puff || 0) - dt) <= 0) { k.puff = 0.07; pupsen(sp, _p.set((Math.random() - 0.5) * MASS.flammeX * 2, MASS.flammeY, MASS.flammeZ + 0.3).applyMatrix4(halter(m).matrixWorld)); }
        } }
      const segelt = fahrt && v._kFluegel > 0; if (segelt && !u.krFluegel) u.krFluegel = fluegelBauen(m);
      if (u.krFluegel) { const a = (u.krAuf = Math.max(0, Math.min(1, (u.krAuf || 0) + (segelt ? dt * 6 : -dt * 4)))); u.krFluegel.visible = a > 0.02; if (a > 0.02) u.krFluegel.children.forEach((c) => { const g = MASS.fluegel * a; c.scale.set(c.userData.q * g, g, g); c.rotation.z = c.userData.q * (0.16 + 0.36 * Math.sin(t * 8)); }); }
      const zieht = fahrt && k.magnet > 0; if (zieht && !u.krMagnet) u.krMagnet = magnetBauen(m); if (u.krMagnet) { u.krMagnet.visible = zieht; u.krMagnet.rotation.y = t * 3; u.krMagnet.position.y = MASS.magnetY + 0.15 * Math.sin(t * 5); }
      const feiert = fahrt && k.party > 0; if (feiert && !u.krLicht) u.krLicht = lichtBauen(m); if (u.krLicht) { u.krLicht.visible = feiert; if (feiert) { u.krLicht.material.color.copy(_c.setHSL((t * 0.9) % 1, 1, 0.55)); if (dt > 0 && (k.funkeln = (k.funkeln || 0) - dt) <= 0) { k.funkeln = 0.25; funken(sp, ortVon(sp, i, MO ? 4 : 1.8), 14, BUNT, 7); } } }
      if (MO) { const ziel = v._kRiese ? X.GROSS : 1, g0 = u.krGross || 1; if (g0 !== 1 || ziel !== 1) { const g = Math.abs(ziel - g0) < 0.004 ? ziel : g0 + (ziel - g0) * (1 - Math.exp(-dt / 0.14)); m.scale.multiplyScalar(g / g0); u.krGross = g; } }
    });
  }
  const frame = R.dach.frame; let gemeldet = false;
  R.dach.frame = function (sp, dt) { const r = frame.apply(this, arguments); try { leisteZeigen(sp); teileZeigen(sp, dt || 0); weltBewegen(sp, dt || 0); } catch (e) { if (!gemeldet) { gemeldet = true; console.error('Krasse Tasten (Bild):', e); } } return r; };

  // ---------- Menü ----------
  const MP = R.Menue.prototype, WAHL = ['aus', 'an', 'unendlich'], TEXT = { aus: 'Aus', an: 'An', unendlich: '♾️ Unendlich' }, HILFE = 'Sondertasten im Rennen: Hüpfer, Trick, Rakete, Riese, Flügel, Magnet, Erdbeben, Überraschung. Nicht online.' + (MO ? '' : ' Nicht in Kurz-Leveln.');
  if (MO) {
    const zeichnen = MP.zeichnen;
    MP.zeichnen = function () {
      const r = zeichnen.apply(this, arguments), unten = this.wurzel.querySelector('.mm-unten'); if (!unten) return r;
      const d = document.createElement('div'); d.className = 'mm-grafik mm-krass'; d.title = HILFE; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Krasse Tasten'); d.innerHTML = '<span>🤪 Krasse Tasten <kbd>J</kbd></span>' + WAHL.map((w) => `<button data-krass="${w}" class="${X.wahl === w ? 'an' : ''}">${TEXT[w]}</button>`).join('');
      d.addEventListener('click', (e) => { const q = e.target.closest('[data-krass]'); if (!q) return; e.stopPropagation(); X.setzen(q.dataset.krass); this.zeichnen(); }); unten.appendChild(d); return r;
    };
    const taste = MP.taste; MP.taste = function (c) { if (c === 'KeyJ' && !(R.Pimp && R.Pimp.offen && R.Pimp.offen.sichtbar)) { X.setzen(WAHL[(WAHL.indexOf(X.wahl) + 1) % 3]); this.zeichnen(); return true; } return taste.apply(this, arguments); };
  } else {
    const zeilen = MP.zeilen, wert = MP.zeilenWert, setzen = MP.wertSetzen, html = MP.htmlStart;
    MP.zeilen = function () { const z = zeilen.apply(this, arguments), i = z.indexOf('start'); z.splice(i < 0 ? z.length : i, 0, 'krass'); return z; };
    MP.zeilenWert = function (z, dx) { if (z !== 'krass') return wert.apply(this, arguments); if (dx) X.setzen(WAHL[Math.max(0, Math.min(2, WAHL.indexOf(X.wahl) + (dx > 0 ? 1 : -1)))]); return undefined; };
    MP.wertSetzen = function (z, k) { if (z !== 'krass') return setzen.apply(this, arguments); if (WAHL.includes(k)) X.setzen(k); return undefined; };
    MP.htmlStart = function () {
      const h = html.apply(this, arguments), z = this.zeilen(), vor = '<div class="m-aktionen">', i = h.indexOf(vor); if (i < 0) return h; const e = h.indexOf('</div></div>', i) + 6, w = WAHL[(WAHL.indexOf(X.wahl) + 1) % 3];
      return h.slice(0, e) + `<div class="knopf klein ton m-krass${z[this.fokus] === 'krass' ? ' fokus' : ''}" data-a="wert:krass:${w}" title="${HILFE}">🤪 Krasse Tasten: ${TEXT[X.wahl]}</div>` + h.slice(e);      // sichtbar neben „LOS GEHT'S!“
    };
  }
})();
