// ============================================================
// Monster Show – die Gefahren sehen: Lava, Wasser, Stachelgraben, Feuerdüsen, Abrissbirnen, Robo-Dino, Vulkanbomben, Feuerringe, Werkzeugkisten, Rauch und Flammen an beschädigten Trucks.
//   Zustand kommt nur aus gefahr.js (w.gef, w.trucks); hier wird nie gerechnet, was zählt. In allen drei Grafikstufen gleich da.
//   Teilchen: EIN Points-Objekt (Flugbahn im Shader), Feuer leuchtet (additiv), Rauch/Wasser/Staub decken.
// ============================================================
(function () {
  const R = window.Rennspiel; if (window.MONSTER !== true || !R || !R.Monster || !R.Monster.Bau || !R.Monster.gefahr) return;
  const M = R.Monster, A = M.arena, Bau = M.Bau, G = M.gefahr, S = M.gefahrSchritt, H0 = 0.16;
  let saat = 4242; const z = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, zw = (a, b) => a + (b - a) * z();

  // ---------- Teilchen ----------
  const VOLL = 7000;
  function funken(g) {
    const geo = new THREE.BufferGeometry(), at = (n) => new THREE.BufferAttribute(new Float32Array(VOLL * n), n).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', at(3)); geo.setAttribute('aV', at(3)); geo.setAttribute('aT', at(4)); geo.setAttribute('aC', at(4)); geo.setAttribute('aD', at(4)); geo.setAttribute('aE', at(2)); geo.attributes.aT.array.fill(-99);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: { value: 0 }, uH: { value: 720 } },
      vertexShader: 'attribute vec3 aV; attribute vec4 aT; attribute vec4 aC; attribute vec4 aD; attribute vec2 aE; uniform float uT; uniform float uH; varying vec4 vC; varying float vL; varying float vW;\n' +
        'void main(){ float t = uT - aT.x, q = t / aT.y; if (t < 0.0 || q >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }\n' +
        ' float e = aE.y > 0.01 ? (1.0 - exp(-aE.y * t)) / aE.y : t; vec3 p = position + aV * e; p.y -= 0.5 * aE.x * t * t; vC = vec4(mix(aC.rgb, aD.rgb, q), aC.a * min(1.0, q * 12.0) * (1.0 - q * q)); vL = aD.a; vW = position.x * 3.1 + aV.y * 5.0 + t * 1.4;\n' +
        ' gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp(mix(aT.z, aT.w, q) * projectionMatrix[1][1] * uH * 0.5 / max(0.6, gl_Position.w), 1.0, 420.0); }',
      fragmentShader: 'varying vec4 vC; varying float vL; varying float vW; void main(){ vec2 d = (gl_PointCoord - 0.5) * 2.0; float a = atan(d.y, d.x), r = length(d) * (1.0 + 0.16 * sin(a * 3.0 + vW) + 0.1 * sin(a * 5.0 - vW * 1.7)); if (r > 1.0) discard; float s = smoothstep(1.0, 0.15, r) * vC.a; vec3 c = mix(vC.rgb, vec3(1.0, 0.95, 0.75), vL * smoothstep(0.55, 0.0, r) * 0.6); gl_FragColor = vec4(c * s, s * (1.0 - vL * 0.85)); }' });
    const o = new THREE.Points(geo, mat); o.frustumCulled = false; o.renderOrder = 9; o.name = 'MonsterFunken'; g.add(o); return { o, geo, mat, kopf: 0, von: 1e9, bis: -1, t: 0 };
  }
  /** x, y, z in Arena-Koordinaten. licht: 0 = Rauch/Wasser, 1 = Feuer. */
  function funke(K, x, y, zz, vx, vy, vz, leben, g0, g1, c0, c1, a, licht, schwer, zieh, spaet) {
    const i = K.kopf, B = K.geo.attributes; K.kopf = (i + 1) % VOLL; B.position.setXYZ(i, x, y, zz); B.aV.setXYZ(i, vx, vy, vz); B.aT.setXYZW(i, K.t + (spaet || 0), leben, g0, g1); B.aC.setXYZW(i, c0[0], c0[1], c0[2], a); B.aD.setXYZW(i, c1[0], c1[1], c1[2], licht); B.aE.setXY(i, schwer || 0, zieh || 0); K.von = Math.min(K.von, i); K.bis = Math.max(K.bis, i);
  }
  const GELB = [1, 0.78, 0.22], ROT = [0.95, 0.16, 0.02], ORANGE = [1, 0.45, 0.05], RAUCH = [0.13, 0.12, 0.13], GRAU = [0.42, 0.41, 0.42], WASSER = [0.62, 0.86, 1], GISCHT = [0.92, 0.98, 1], ERDE = [0.55, 0.4, 0.26];
  const flamme = (K, x, y, zz, gr, vx, vy, vz, l) => funke(K, x, y, zz, vx || zw(-0.5, 0.5), vy || zw(2, 4), vz || zw(-0.5, 0.5), l || zw(0.35, 0.7), gr, gr * 0.35, GELB, ROT, 0.85, 1, -2, 0.4);
  const qualm = (K, x, y, zz, gr, c, l) => funke(K, x, y, zz, zw(-0.6, 0.6), zw(1.6, 3), zw(-0.6, 0.6), l || zw(1.2, 2.2), gr, gr * 3.2, c || RAUCH, GRAU, 0.5, 0, -0.5, 0.5);
  function knall(K, x, y, zz, gross) {
    for (let i = 0; i < 70 * gross; i++) { const a = z() * 6.283, u = zw(-0.2, 1), r = Math.sqrt(1 - u * u), v = zw(4, 15) * gross; flamme(K, x, y, zz, zw(1.4, 3) * gross, Math.cos(a) * r * v, u * v + 2, Math.sin(a) * r * v, zw(0.4, 1)); }
    for (let i = 0; i < 26 * gross; i++) { const a = z() * 6.283, v = zw(2, 7) * gross; funke(K, x, y + 1, zz, Math.cos(a) * v, zw(2, 7), Math.sin(a) * v, zw(1.6, 3), 2 * gross, 6 * gross, RAUCH, GRAU, 0.55, 0, -0.6, 1); }
    for (let i = 0; i < 40 * gross; i++) { const a = z() * 6.283, v = zw(8, 22); funke(K, x, y, zz, Math.cos(a) * v, zw(6, 18), Math.sin(a) * v, zw(0.7, 1.5), 0.45, 0.12, [1, 0.9, 0.5], ORANGE, 1, 1, 22, 0.3); }
  }
  function platsch(K, x, zz) { for (let i = 0; i < 90; i++) { const a = z() * 6.283, v = zw(1, 7); funke(K, x + Math.cos(a) * 1.5, -0.6, zz + Math.sin(a) * 1.5, Math.cos(a) * v, zw(6, 15), Math.sin(a) * v, zw(0.8, 1.5), 0.7, 1.5, WASSER, GISCHT, 0.75, 0, 17, 0.2); } for (let i = 0; i < 26; i++) funke(K, x, -0.4, zz, zw(-5, 5), zw(2, 6), zw(-5, 5), zw(0.8, 1.6), 2, 5, GISCHT, GISCHT, 0.35, 0, 3, 1); }

  // ---------- Flüssigkeit (ein Shader für Lava und Wasser) ----------
  function fluessig(geo, lava, uT) {
    return new THREE.Mesh(geo, new THREE.ShaderMaterial({ fog: false, toneMapped: false, uniforms: { uT, uL: { value: lava ? 1 : 0 } }, vertexShader: 'varying vec3 vP; varying vec3 vV; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying vec3 vP; varying vec3 vV; uniform float uT; uniform float uL;\nfloat h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); } float w(vec2 p){ return n(p) * 0.55 + n(p * 2.1 + 7.0) * 0.3 + n(p * 4.3 + 3.0) * 0.15; }\n' +
        'void main(){ vec2 p = vP.xz * 0.42; float t = uT * 0.22; if (uL > 0.5) { float a = w(p + vec2(t, -t * 0.7) + w(p * 1.3 - t) * 1.4), k = smoothstep(0.36, 0.62, a); vec3 c = mix(vec3(1.0, 0.86, 0.25), vec3(1.0, 0.34, 0.03), smoothstep(0.28, 0.45, a)); c = mix(c, vec3(0.2, 0.035, 0.02), k); gl_FragColor = vec4(c * (1.05 + 0.15 * sin(uT * 2.0 + a * 9.0)), 1.0); }\n' +
        ' else { float e = 0.12, a = w(p * 2.0 + vec2(t * 2.0, t)), b = w(p * 2.0 + vec2(t * 2.0 + e, t)), d = w(p * 2.0 + vec2(t * 2.0, t + e)); vec3 N = normalize(vec3((a - b) * 2.2, 1.0, (a - d) * 2.2)), V = normalize(vV), L = normalize(vec3(-0.42, 0.82, 0.38)); float f = pow(1.0 - max(0.0, dot(N, V)), 3.0), s = pow(max(0.0, dot(reflect(-L, N), V)), 60.0); vec3 c = mix(vec3(0.004, 0.06, 0.14), vec3(0.03, 0.26, 0.4), a); c = mix(c, vec3(0.45, 0.5, 0.7), f * 0.45) + s * 0.7 + smoothstep(0.7, 0.8, a) * 0.16; gl_FragColor = vec4(c, 1.0); }\n#include <colorspace_fragment>\n }' }));
  }

  function bauen(g) {
    const W = { K: funken(g), uT: { value: 0 }, birnen: [], kisten: [], ringe: [], bomben: [], acc: {}, wirft: [], lichter: [] }, lam = () => new THREE.MeshLambertMaterial({ vertexColors: true }), fest = (m) => { m.position.y += H0; g.add(m); return m; };
    // Gruben: Wände, Boden, Rand
    const b = new Bau(), st = new Bau();
    G.gruben.forEach((q) => {
      const kante = q.r ? Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 6.28319; return [q.x + Math.cos(a) * q.r, q.z + Math.sin(a) * q.r]; }) : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [q.x + u * q.b / 2, q.z + v * q.l / 2]), wand = q.art === 'lava' ? 0x4a2418 : q.art === 'wasser' ? 0x7d8794 : 0x6a5140;
      kante.forEach((p, i) => { const n = kante[(i + 1) % kante.length], l = Math.hypot(n[0] - p[0], n[1] - p[1]), k = Math.atan2(n[0] - p[0], n[1] - p[1]), mx = (p[0] + n[0]) / 2, mz = (p[1] + n[1]) / 2, dx = Math.cos(k), dz = -Math.sin(k), raus = (mx - q.x) * dx + (mz - q.z) * dz > 0 ? 1 : -1; b.box(wand, 0.6, q.tief + 0.4, l + 0.1, mx + dx * raus * 0.3, -(q.tief + 0.4) / 2, mz + dz * raus * 0.3, 0, k, 0);
        if (q.r) { const h = 0.35 + z() * 0.45; if (i % 2) b.add(new THREE.DodecahedronGeometry(0.75, 0), i % 4 === 1 ? 0x3a2a26 : 0x54403a, mx + dx * raus * 0.9, h * 0.35, mz + dz * raus * 0.9, z() * 3, z() * 3, 0, 1.1, h, 1.1); }
        else { const m = Math.round(l / 1.6); for (let j = 0; j < m; j++) { const t = (j + 0.5) / m; b.box(j % 2 ? 0x1c1c20 : 0xffc21a, 0.7, 0.14, l / m + 0.02, p[0] + (n[0] - p[0]) * t + dx * raus * 0.36, 0.05, p[1] + (n[1] - p[1]) * t + dz * raus * 0.36, 0, k, 0); } } });
      const w = q.r ? new THREE.CircleGeometry(q.r + 0.1, 44) : new THREE.PlaneGeometry(q.b + 0.1, q.l + 0.1); w.rotateX(-Math.PI / 2);
      if (q.art === 'stachel') { b.add(w, 0x3a2c24, q.x, -q.tief, q.z); for (let u = -q.b / 2 + 1; u < q.b / 2; u += 1.7) for (let v = -q.l / 2 + 1; v < q.l / 2; v += 1.7) st.kegel(0xc9ced6, 0.42, 2.3, q.x + u + zw(-0.2, 0.2), -q.tief + 1.1, q.z + v + zw(-0.2, 0.2), zw(-0.12, 0.12), 0, zw(-0.12, 0.12), 6); }
      else { w.translate(q.x, 0, q.z); const f = fluessig(w, q.art === 'lava', W.uT); f.position.y = q.art === 'lava' ? -0.75 : -0.85; fest(f); if (q.art === 'lava') { const gl = new THREE.Mesh(new THREE.CircleGeometry(q.r * 2.1, 40), new THREE.MeshBasicMaterial({ color: 0xff5a14, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, map: scheinTex() })); gl.rotation.x = -Math.PI / 2; gl.position.set(q.x, 0.06, q.z); gl.renderOrder = 2; fest(gl); W.schein = gl; } }
    });
    // Haifischflossen im Wasser
    { const f = new Bau(); f.platte(0x4a5a6a, [[0, -0.9], [1.35, 0.35], [1.2, 0.6], [0, 0.8]], 0.16, 0); W.flossen = [0, 1, 2].map(() => fest(new THREE.Mesh(f.geo(), lam()))); }
    // Feuerdüsen
    G.duesen.forEach((d) => { b.rohr(0x2a2e38, 1.25, 0.22, d.x, 0.1, d.z, 0, 0, 0, 14); b.rohr(0xe23b2e, 1.32, 0.12, d.x, 0.06, d.z, 0, 0, 0, 14); b.rohr(0x0c0d10, 0.6, 0.26, d.x, 0.13, d.z, 0, 0, 0, 10); });
    // Abrissbirnen: Tore
    const B = G.birne; G.birnen.forEach((q) => {
      [-1, 1].forEach((s) => { for (let i = 0; i < 7; i++) b.rohr(i % 2 ? 0xffffff : 0xe23b2e, 0.85, 2.02, q.x + s * B.halb, 1 + i * 2, q.z, 0, 0, 0, 12); b.box(0x3a4258, 2.8, 0.7, 2.8, q.x + s * B.halb, 0.35, q.z); }); b.box(0x59637f, B.halb * 2 + 2.4, 1.1, 1.3, q.x, B.hoch + 0.9, q.z); b.box(0xffc21a, 2.2, 1.5, 1.7, q.x, B.hoch + 0.7, q.z);
      const p = new THREE.Group(), pb = new Bau(); pb.rohr(0x2c313c, 0.13, B.seil - B.r, 0, -(B.seil - B.r) / 2, 0, 0, 0, 0, 6); pb.kugel(0x353b48, B.r, 0, -B.seil, 0); pb.rohr(0xffc21a, B.r * 1.02, 0.4, 0, -B.seil, 0, 0, 0, 0, 20); pb.rohr(0x1c2028, 0.5, 0.7, 0, -B.seil + B.r, 0, 0, 0, 0, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; pb.kegel(0xc9ced6, 0.32, 0.7, Math.cos(a) * B.r * 1.05, -B.seil - 0.75, Math.sin(a) * B.r * 1.05, 0, -a, -Math.PI / 2 - 0.4, 6); }
      const m = new THREE.Mesh(pb.geo(), new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x99a4bb, shininess: 50 })); p.add(m); p.position.set(q.x, B.hoch, q.z); fest(p); W.birnen.push(p); W.wirft.push(m); });
    // Feuerringe an Pfosten
    G.ringe.forEach((r) => { b.box(0x3a4258, 0.5, r.y + r.r + 1, 0.5, r.x - r.r - 1.4 - (G.gruben[1].b / 2 - 4), (r.y + r.r + 1) / 2, r.z - 7.6); b.box(0x3a4258, 0.5, r.y + r.r + 1, 0.5, r.x + r.r + 1.4 + (G.gruben[1].b / 2 - 4), (r.y + r.r + 1) / 2, r.z - 7.6); const q = r.r + 1.4 + (G.gruben[1].b / 2 - 4); b.box(0x59637f, q * 2 + 0.5, 0.45, 0.45, r.x, r.y + r.r + 0.8, r.z - 7.6); b.box(0x59637f, 0.35, 0.35, 7.6, r.x, r.y + r.r + 0.8, r.z - 3.8);
      const t = new THREE.Mesh(new THREE.TorusGeometry(r.r, 0.24, 8, 40), new THREE.MeshBasicMaterial({ color: 0xff8a1e, toneMapped: false })); t.position.set(r.x, r.y, r.z); fest(t); W.ringe.push(t); });
    W.wirft.push(fest(new THREE.Mesh(b.geo(), lam())), fest(new THREE.Mesh(st.geo(), new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: 80 }))));
    // Arztkoffer: gewölbter roter Koffer mit weißem Kreuz, Griff, Beschlägen
    const kb = new Bau(), kf = new THREE.Shape(); { const w = 0.95, h = 0.6, r = 0.26; kf.moveTo(-w + r, -h); kf.lineTo(w - r, -h); kf.quadraticCurveTo(w, -h, w, -h + r); kf.lineTo(w, h - r); kf.quadraticCurveTo(w, h, w - r, h); kf.lineTo(-w + r, h); kf.quadraticCurveTo(-w, h, -w, h - r); kf.lineTo(-w, -h + r); kf.quadraticCurveTo(-w, -h, -w + r, -h); }
    const kform = (d, f, x) => { const q = new THREE.ExtrudeGeometry(kf, { depth: d, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelOffset: -0.08, bevelSegments: 3, curveSegments: 6 }); q.translate(0, 0, -d / 2); kb.add(q, f, 0, 0, 0, 0, 0, 0, x, x, 1); };
    kform(0.62, 0xe0261e, 1); kform(0.1, 0xc9ced6, 1.03); { const gr = new THREE.TorusGeometry(0.3, 0.065, 8, 16, Math.PI); kb.add(gr, 0x2a2e38, 0, 0.66, 0); kb.paar((q) => { kb.box(0xc9ced6, 0.16, 0.14, 0.2, q * 0.3, 0.63, 0); kb.box(0xe8c24a, 0.2, 0.17, 0.14, q * 0.55, 0.5, 0.36); kb.box(0xe8c24a, 0.2, 0.17, 0.14, q * 0.55, 0.5, -0.36); }); }
    [0.42, -0.42].forEach((q) => { kb.rohr(0xffffff, 0.42, 0.03, 0, -0.04, q, Math.PI / 2, 0, 0, 24); kb.box(0xe0261e, 0.2, 0.56, 0.05, 0, -0.04, q * 1.03); kb.box(0xe0261e, 0.56, 0.2, 0.05, 0, -0.04, q * 1.03); }); const kg = kb.geo(), km = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: 60 });
    G.kisten.forEach((c) => { const o = new THREE.Group(), m = new THREE.Mesh(kg, km), r = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.4, 40), new THREE.MeshBasicMaterial({ color: 0x4dff7a, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.1; m.position.y = 2; m.scale.setScalar(1.3); { const s = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 7, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, vertexShader: 'varying float vY; void main(){ vY = position.y / 7.0 + 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vY; void main(){ gl_FragColor = vec4(0.35, 1.0, 0.55, (1.0 - vY) * (1.0 - vY) * 0.34); }' })); s.position.y = 3.5; s.renderOrder = 5; o.add(s); } o.add(m, r); o.position.set(c[0], 0, c[1]); fest(o); W.kisten.push({ o, m, r }); W.wirft.push(m); });
    // Bomben: Warnkreis + glühender Brocken (Vorrat)
    for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 36), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })), k = new THREE.Mesh(new THREE.CircleGeometry(1, 30), new THREE.MeshBasicMaterial({ color: 0xff4a1a, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false })), s = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), new THREE.MeshBasicMaterial({ color: 0xff7a22, toneMapped: false })); r.rotation.x = k.rotation.x = -Math.PI / 2; [r, k, s].forEach((o) => { o.visible = false; g.add(o); }); r.renderOrder = k.renderOrder = 3; W.bomben.push({ r, k, s }); }
    // Schutzblase (je Truck eine)
    W.blasen = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT: W.uT, uA: { value: 1 } }, vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uT; uniform float uA; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2), w = 0.5 + 0.5 * sin(vP.y * 16.0 - uT * 7.0); gl_FragColor = vec4(mix(vec3(0.15, 0.6, 1.0), vec3(0.5, 1.0, 0.85), w), (f * 0.85 + w * 0.07) * uA); }' })); m.visible = false; m.renderOrder = 10; g.add(m); return m; });
    dinoBauen(g, W, fest); return W;
  }
  let _schein = null; function scheinTex() { if (_schein) return _schein; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 20, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.45, '#999'); r.addColorStop(1, '#000'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); _schein = new THREE.CanvasTexture(c); _schein.dispose = function () { /* wiederverwendet */ }; return _schein; }

  /** Robo-Dino aus Stahl, ~13 m hoch. Vorn = −z. Kopf und Oberkörper drehen sich. */
  function dinoBauen(g, W, fest) {
    const D = G.dino, stahl = 0x8b95a6, dunkel = 0x39404f, akz = 0x2fae4a, gelb = 0xffc21a, o = new THREE.Group(), unten = new Bau(), oben = new Bau(), kopf = new Bau(), kiefer = new Bau(), phong = () => new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x8899bb, shininess: 45 });
    unten.rohr(0x2c313c, D.r, 0.9, 0, 0.45, 0, 0, 0, 0, 28); unten.rohr(gelb, D.r + 0.1, 0.25, 0, 0.85, 0, 0, 0, 0, 28); unten.rohr(dunkel, D.r - 1.2, 0.6, 0, 1.1, 0, 0, 0, 0, 24);
    unten.paar((s) => { unten.box(dunkel, 2.2, 1.0, 3.6, s * 2.3, 1.7, -0.6); for (let i = 0; i < 3; i++) unten.kegel(0xe8ecf2, 0.32, 1.1, s * 2.3 + (i - 1) * 0.7, 1.6, -2.8, -Math.PI / 2, 0, 0, 6); unten.box(stahl, 1.5, 3.2, 1.7, s * 2.3, 3.5, 0.2, -0.2, 0, 0); unten.kugel(gelb, 0.85, s * 2.35, 5.0, 0.4); });
    oben.box(stahl, 4.6, 4.4, 4.2, 0, 7.4, 0.4, 0.1, 0, 0); oben.box(akz, 4.7, 1.0, 4.3, 0, 8.6, 0.4, 0.1, 0, 0); oben.box(dunkel, 3.2, 2.8, 0.4, 0, 7.0, -1.9, 0.1, 0, 0); for (let i = 0; i < 4; i++) oben.box(gelb, 2.6, 0.22, 0.2, 0, 6.1 + i * 0.6, -2.12 + i * 0.05, 0.1, 0, 0);
    oben.rohr(dunkel, 1.25, 2.6, 0, 10.3, -0.5, -0.35, 0, 0, 12); for (let i = 0; i < 3; i++) oben.rohr(gelb, 1.35, 0.2, 0, 9.6 + i * 0.7, -0.25 - i * 0.25, -0.35, 0, 0, 12);
    oben.paar((s) => { oben.kugel(gelb, 0.7, s * 2.6, 8.3, -0.8); oben.box(stahl, 0.7, 0.7, 2.4, s * 2.9, 7.6, -1.9, 0.5, 0, 0); for (let i = 0; i < 2; i++) oben.kegel(0xe8ecf2, 0.2, 0.8, s * (2.75 + i * 0.35), 6.9, -3.2, -2.2, 0, 0, 5); });
    for (let i = 0; i < 6; i++) oben.kegel(akz, 0.85 - i * 0.08, 1.9 - i * 0.18, 0, 10.6 - i * 0.95, 1.9 + i * 0.75, 0.5 + i * 0.1, 0, 0, 4);
    for (let i = 0; i < 5; i++) oben.box(i % 2 ? dunkel : stahl, 2.4 - i * 0.4, 2.0 - i * 0.34, 1.7, 0, 5.6 - i * 0.75, 3.0 + i * 1.5, -0.3, 0, 0);
    kopf.box(stahl, 2.9, 1.7, 2.6, 0, 0.9, 0); kopf.box(stahl, 2.3, 1.1, 3.0, 0, 0.75, -2.6); kopf.box(akz, 2.95, 0.5, 2.7, 0, 1.85, 0.05); kopf.paar((s) => { kopf.box(dunkel, 0.5, 0.75, 1.1, s * 1.35, 1.35, -0.9); kopf.kegel(gelb, 0.3, 1.3, s * 1.0, 2.6, 0.7, 0.4, 0, s * -0.3, 5); kopf.rohr(0x111318, 0.22, 0.2, s * 0.5, 1.2, -4.1, Math.PI / 2, 0, 0, 8); for (let i = 0; i < 5; i++) kopf.kegel(0xf2f5fa, 0.19, 0.6, s * 0.98, 0.0, -1.5 - i * 0.55, Math.PI, 0, 0, 5); }); for (let i = 0; i < 3; i++) kopf.kegel(0xf2f5fa, 0.19, 0.6, -0.5 + i * 0.5, 0.0, -4.0, Math.PI, 0, 0, 5);
    kiefer.box(dunkel, 2.0, 0.5, 3.6, 0, -0.35, -1.9); kiefer.box(0xa3241a, 1.5, 0.12, 3.2, 0, -0.06, -1.9); kiefer.paar((s) => { for (let i = 0; i < 5; i++) kiefer.kegel(0xf2f5fa, 0.17, 0.5, s * 0.85, 0.1, -1.4 - i * 0.52, 0, 0, 0, 5); });
    const m = (b) => { const q = new THREE.Mesh(b.geo(), phong()); W.wirft.push(q); return q; }, dreh = new THREE.Group(), kp = new THREE.Group(), kf = m(kiefer); o.add(m(unten)); dreh.add(m(oben)); kp.position.set(0, 11.3, -1.3); kp.add(m(kopf), kf); kf.position.set(0, 0, -0.4);
    const auge = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false })), auge2 = auge.clone(); auge.position.set(-1.5, 1.4, -1.2); auge2.position.set(1.5, 1.4, -1.2); kp.add(auge, auge2); dreh.add(kp); o.add(dreh); o.position.set(D.x, 0, D.z); fest(o);
    const kegel = new THREE.Mesh(new THREE.CircleGeometry(D.weit, 24, Math.PI / 2 - D.breit, D.breit * 2), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); kegel.rotation.x = -Math.PI / 2; const kh = new THREE.Group(); kh.add(kegel); kh.position.set(D.x, 0.1, D.z); fest(kh);
    // Balken über dem Dino
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: false, toneMapped: false, depthWrite: false })); sp.scale.set(12, 3, 1); sp.position.set(D.x, 18, D.z); g.add(sp);
    W.dino = { o, dreh, kp, kf, auge, kegel, kh, sp, c: c.getContext('2d'), tex, stand: -1, fall: 0 };
  }
  function dinoTafel(N, n) { if (N.stand === n) return; N.stand = n; const g = N.c; g.clearRect(0, 0, 256, 64); g.fillStyle = 'rgba(12,14,30,.82)'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = '900 24px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('ROBO-DINO', 128, 25); for (let i = 0; i < G.dino.leben; i++) { g.fillStyle = i < n ? '#ff3b2a' : '#444b63'; g.fillRect(14 + i * 39, 36, 33, 18); } N.tex.needsUpdate = true; }

  const _o = {}, _v = new THREE.Vector3();
  /** Menge je Sekunde → ganze Zahl für dieses Bild. */
  function takt(W, n, rate, dt) { const a = (W.acc[n] || 0) + rate * dt, i = Math.floor(a); W.acc[n] = a - i; return Math.min(i, 24); }
  function bild(W, w, dt) {
    const K = W.K, sp = R.spiel; K.t += dt; W.uT.value += dt; K.mat.uniforms.uT.value = K.t; if (sp && sp.renderer) K.mat.uniforms.uH.value = sp.renderer.domElement.height;
    const t = w && w.gef ? w.zeit : K.t, F = w && w.gef, N = W.dino;
    // Lava blubbert, Haie kreisen
    { const q = G.gruben[0]; for (let i = takt(W, 'lava', 16, dt); i > 0; i--) { const a = z() * 6.283, r = Math.sqrt(z()) * (q.r - 1); if (z() < 0.4) for (let j = 0; j < 4; j++) funke(K, q.x + Math.cos(a) * r, -0.5, q.z + Math.sin(a) * r, zw(-1.6, 1.6), zw(4, 9), zw(-1.6, 1.6), zw(0.6, 1.2), 0.6, 0.2, GELB, ROT, 1, 1, 12, 0); else flamme(K, q.x + Math.cos(a) * r, -0.5, q.z + Math.sin(a) * r, zw(1, 2)); } W.schein.material.opacity = 0.3 + Math.sin(K.t * 3.1) * 0.05 + Math.sin(K.t * 7.7) * 0.03; }
    { const q = G.gruben[1]; W.flossen.forEach((f, i) => { const a = K.t * (0.55 + i * 0.12) + i * 2.1, rx = q.b / 2 - 2.5 - i * 2.2, rz = q.l / 2 - 1.8 - i * 0.9; f.position.set(q.x + Math.cos(a) * rx, H0 - 1.0 + Math.sin(K.t * 2 + i) * 0.12, q.z + Math.sin(a) * rz); f.rotation.y = Math.atan2(Math.sin(a) * rx, -Math.cos(a) * rz); }); }
    // Feuerdüsen
    G.duesen.forEach((d, i) => { const q = S.duese(t, d); if (!q) return; for (let n = takt(W, 'd' + i, q === 1 ? 62 : 12, dt); n > 0; n--) { if (q === 1) flamme(K, d.x + zw(-0.35, 0.35), 0.4, d.z + zw(-0.35, 0.35), zw(1.3, 2.3), zw(-0.7, 0.7), zw(9, 14), zw(-0.7, 0.7), zw(0.45, 0.75)); else flamme(K, d.x, 0.4, d.z, 0.7, 0, 2.4, 0, 0.3); } });
    // Birnen, Ringe, Kisten
    G.birnen.forEach((b, i) => { W.birnen[i].rotation.z = S.birneOrt(t, b, _o).w; });
    G.ringe.forEach((r, i) => { for (let n = takt(W, 'r' + i, 85, dt); n > 0; n--) { const a = z() * 6.283; flamme(K, r.x + Math.cos(a) * r.r, r.y + H0 + Math.sin(a) * r.r, r.z, zw(0.9, 1.6), zw(-0.4, 0.4), zw(1.5, 3.2), zw(-0.4, 0.4), zw(0.3, 0.6)); } });
    W.kisten.forEach((q, i) => { const da = !F || F.kisten[i] <= 0; q.o.visible = da; if (da) { q.m.rotation.y = K.t * 1.6 + i; q.m.position.y = 2 + Math.sin(K.t * 2.4 + i) * 0.25; q.r.scale.setScalar(0.45 + (K.t * 0.7 % 1) * 0.55); q.r.material.opacity = 0.8 * (1 - (K.t * 0.7 % 1)); } });
    // Bomben
    W.bomben.forEach((q, i) => { const b = F && F.bomben[i], an = !!b && b.t > 0; q.r.visible = q.k.visible = q.s.visible = an; if (!an) return; const u = b.t / G.bombe.warn, h = 26 * 4 * u * (1 - u); q.r.position.set(b.x, M.hoeheHuegel(A.mx + b.x, A.mz + b.z) + 0.35, b.z); q.k.position.copy(q.r.position); q.r.scale.setScalar(G.bombe.r); q.k.scale.setScalar(G.bombe.r * u); q.r.material.opacity = Math.sin(b.t * 18) > -0.3 ? 0.95 : 0.35; q.s.position.set(b.x * u, h + 0.5, b.z * u); q.s.rotation.set(b.t * 5, b.t * 4, 0); for (let n = takt(W, 'b' + i, 60, dt); n > 0; n--) flamme(K, b.x * u, h + 0.5, b.z * u, zw(1, 1.8), zw(-1, 1), zw(-1, 1), zw(-1, 1), 0.5); });
    // Robo-Dino
    { const q = F ? F.dino : { kopf: Math.PI + Math.sin(K.t * 0.4) * 0.8, leben: G.dino.leben, tot: 0, zuck: 0 }, tot = q.tot > 0; N.fall += ((tot ? 1 : 0) - N.fall) * Math.min(1, dt * 2.5); N.dreh.rotation.y = q.kopf + (q.zuck > 0 ? Math.sin(q.zuck * 50) * 0.08 : 0); N.kp.rotation.x = (q.warn ? 0.35 : q.feuer ? -0.32 : Math.sin(K.t * 1.4) * 0.05 - 0.12) - N.fall * 0.9; N.kf.rotation.x = -(q.feuer ? 0.55 : q.warn ? 0.4 : 0.08 + Math.max(0, Math.sin(K.t * 0.9)) * 0.12); N.dreh.rotation.x = -N.fall * 0.35; N.dreh.position.y = -N.fall * 2.2;
      N.auge.material.color.setHex(tot ? 0x222222 : q.warn ? (Math.sin(K.t * 30) > 0 ? 0xffff66 : 0xff2a1a) : 0xff2a1a); N.kh.rotation.y = q.kopf; N.kegel.material.opacity = q.warn ? 0.22 + Math.sin(K.t * 20) * 0.1 : 0; dinoTafel(N, tot ? 0 : q.leben); N.sp.visible = !tot;
      if (q.feuer) { N.kp.updateWorldMatrix(true, false); _v.set(0, 0.2, -4.2).applyMatrix4(N.kp.matrixWorld); const x = _v.x - A.mx, y = _v.y, zz = _v.z - A.mz; for (let n = takt(W, 'dino', 210, dt); n > 0; n--) { const a = q.kopf + zw(-1, 1) * G.dino.breit * 0.8, v = zw(20, 28); funke(K, x, y, zz, -Math.sin(a) * v, -9 + zw(-2, 2), -Math.cos(a) * v, zw(0.7, 1.05), 1.3, zw(4, 6), GELB, ROT, 0.7, 1, -5, 0.35); } }
      if (tot) for (let n = takt(W, 'dt', 14, dt); n > 0; n--) { qualm(K, G.dino.x + zw(-2, 2), 7, G.dino.z + zw(-2, 2), zw(1.5, 2.6)); if (z() < 0.4) flamme(K, G.dino.x + zw(-2, 2), 6.5, G.dino.z + zw(-2, 2), 1.8); } }
    // Trucks: Rauch, Flammen, Blinken
    if (F && sp && sp.zustand !== 'menue') w.trucks.forEach((k, i) => { const f = sp.fahrzeuge[i], m = f && f.mesh, U = m && m.userData; if (!U || !U.monster) return; const x = m.position.x - A.mx, y = m.position.y, zz = m.position.z - A.mz, voll = k.ki ? G.kraftKi : G.kraft, q = k.kraft / voll;
      const bl = W.blasen[i]; if (bl) { bl.visible = k.schild > 0; if (bl.visible) { bl.position.set(x, y + 2.1, zz); bl.scale.set(4.3, 3.6, 4.9); bl.material.uniforms.uA.value = k.schild < 1.2 && Math.sin(K.t * 22) > 0 ? 0.35 : 1; } }
      U.kippe.visible = !(k.schutz > 0.05 && k.schutz < 2.6 && !k.sturz && w.zeit > 2.5 && Math.sin(w.zeit * 26) > 0.35);
      if (k.ko || k.raus || q < 0.5) for (let n = takt(W, 'q' + i, k.ko ? 30 : k.raus ? 12 : q < 0.25 ? 20 : 9, dt); n > 0; n--) qualm(K, x + zw(-0.6, 0.6) + Math.sin(f.anzeige.heading) * -1.2, y + 2.6, zz + zw(-0.6, 0.6) - Math.cos(f.anzeige.heading) * 1.2, zw(0.7, 1.2), q < 0.25 || k.ko ? RAUCH : GRAU);
      if (k.brennt > 0 || k.ko || (q < 0.25 && !k.raus)) for (let n = takt(W, 'f' + i, k.brennt > 0 || k.ko ? 46 : 16, dt); n > 0; n--) flamme(K, x + zw(-1.2, 1.2), y + zw(1.4, 2.6), zz + zw(-1.6, 1.6), zw(0.8, 1.7));
      if (k.sturz && k.sturz.g.art === 'lava') for (let n = takt(W, 's' + i, 70, dt); n > 0; n--) flamme(K, x + zw(-2, 2), -0.4, zz + zw(-2, 2), zw(1.2, 2.4)); if (k.sturz && k.sturz.g.art === 'wasser') for (let n = takt(W, 's' + i, 40, dt); n > 0; n--) funke(K, x + zw(-2, 2), -0.6, zz + zw(-2, 2), zw(-1, 1), zw(1, 4), zw(-1, 1), 0.7, 0.5, 1, WASSER, GISCHT, 0.6, 0, 9, 0); });
    if (K.bis >= 0) { ['position', 'aV', 'aT', 'aC', 'aD', 'aE'].forEach((n) => { const a = K.geo.attributes[n]; const o = K.von * a.itemSize, m = (K.bis - K.von + 1) * a.itemSize; if (a.addUpdateRange) { if (a.updateRanges.length > 40) a.clearUpdateRanges(), a.addUpdateRange(0, a.array.length); else a.addUpdateRange(o, m); } else { a.updateRange.offset = o; a.updateRange.count = m; } a.needsUpdate = true; }); K.von = 1e9; K.bis = -1; }
  }
  /** Ereignisse der Show. */
  function ereignis(sp, w, e) {
    const W = sp.monsterWelt && sp.monsterWelt.gefahr; if (!W) return; const K = W.K, f = e.nr !== undefined ? sp.fahrzeuge[e.nr] : null, v = f && f.vehicle, x = v ? v.x - A.mx : 0, zz = v ? v.z - A.mz : 0, k = e.nr !== undefined ? w.trucks[e.nr] : null, y = k ? k.y : 0;
    if (e.art === 'sturz') { if (e.grube === 'wasser') platsch(K, x, zz); else if (e.grube === 'lava') for (let i = 0; i < 60; i++) { const a = z() * 6.283, q = zw(2, 8); funke(K, x, -0.5, zz, Math.cos(a) * q, zw(5, 14), Math.sin(a) * q, zw(0.7, 1.4), 0.9, 0.3, GELB, ROT, 1, 1, 14, 0.2); } else for (let i = 0; i < 24; i++) funke(K, x + zw(-2, 2), -0.5, zz + zw(-2, 2), zw(-3, 3), zw(2, 6), zw(-3, 3), zw(0.8, 1.5), 1.2, 3.4, ERDE, ERDE, 0.5, 0, 4, 1); }
    else if (e.art === 'ko') { knall(K, x, y + 1.6, zz, 1.25); teile(sp, f, 26); }
    else if (e.art === 'schaden') { if (e.teil) teile(sp, f, 8); if (e.von === 'rammen' || e.von === 'birne') for (let i = 0; i < 26; i++) funke(K, x + zw(-1, 1), y + 1.6, zz + zw(-1, 1), zw(-9, 9), zw(3, 11), zw(-9, 9), zw(0.35, 0.8), 0.35, 0.1, [1, 0.95, 0.6], ORANGE, 1, 1, 20, 0.5); }
    else if (e.art === 'einschlag') knall(K, e.x - A.mx, M.hoeheHuegel(e.x, e.z) + 0.6, e.z - A.mz, 0.75);
    else if (e.art === 'vulkan') { for (let i = 0; i < 110; i++) { const a = z() * 6.283, q = zw(0, 6); flamme(K, Math.cos(a) * 2, 0, Math.sin(a) * 2, zw(1.6, 3.4), Math.cos(a) * q, zw(14, 26), Math.sin(a) * q, zw(0.7, 1.3)); } for (let i = 0; i < 20; i++) qualm(K, zw(-3, 3), 3, zw(-3, 3), zw(2.5, 4), RAUCH, 3); }
    else if (e.art === 'dinoTreffer') { for (let i = 0; i < 50; i++) funke(K, x, y + 2.5, zz, zw(-10, 10), zw(4, 14), zw(-10, 10), zw(0.5, 1), 0.45, 0.1, [1, 0.95, 0.6], ORANGE, 1, 1, 20, 0.4); }
    else if (e.art === 'dinoTot') { knall(K, G.dino.x, 8, G.dino.z, 2); knall(K, G.dino.x, 3, G.dino.z, 1.4); }
    else if (e.art === 'repariert') for (let i = 0; i < 90; i++) { const a = z() * 6.283; funke(K, x + Math.cos(a) * 2.2, y + zw(0.3, 3), zz + Math.sin(a) * 2.2, 0, zw(1.5, 4), 0, zw(0.6, 1.2), 0.5, 0.15, [0.5, 1, 0.55], [0.2, 0.9, 0.4], 1, 1, 0, 0); }
    else if (e.art === 'ring') for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; funke(K, x + Math.cos(a) * 3, y + 2 + Math.sin(a) * 3, zz, Math.cos(a) * 7, Math.sin(a) * 7, 0, 0.8, 0.8, 0.2, [1, 0.9, 0.4], ORANGE, 1, 1, 5, 1); }
    else if (e.art === 'neuDa') for (let i = 0; i < 40; i++) { const a = z() * 6.283; funke(K, x + Math.cos(a) * 2.5, zw(0, 9), zz + Math.sin(a) * 2.5, 0, 2, 0, zw(0.5, 1), 0.7, 0.2, [0.6, 0.85, 1], [0.3, 0.5, 1], 0.9, 1, 0, 0); }
  }
  /** Stücke in Truckfarbe wegfliegen lassen (Trümmer-Vorrat aus welt.js). */
  function teile(sp, f, n) { const W = sp.monsterWelt; if (!W || !f) return; M.welt.truemmer(W, { x: f.vehicle.x, z: f.vehicle.z, nr: 0, farbe: f.auto.farbe }, n); }
  M.gefahrWelt = { bauen, bild, ereignis, knall, funke };
})();
