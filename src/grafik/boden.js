// ============================================================
// Grafik – Boden (23.12.2026): Wiese, Sand, Erde und Berge bekommen Körnung, Halme und Flecken statt einer glatten Farbfläche. Nur „Schön“/„Ultra“.
//   Die vorhandenen Farben bleiben Grundlage; der Shader multipliziert eine kachelbare Struktur über die Weltkoordinaten (nah fein, fern große Flecken).
//   G.Boden.tauschen(sp, stufe, st) / zurueck(st) – gerufen aus umgebung.js
// ============================================================
(function () {
  const R = window.Rennspiel, G = R && R.Grafik;
  if (!G || typeof THREE === 'undefined') return;
  const NAMEN = { Boden: 1, Boeschung: 1, Bergmassiv: 1, Bergkranz: 1, Tafelberge: 1, Vulkan: 1, Senke: 1, 'F1 Boden': 1, PastellHuegel: 1, Mond: 1, MondBerge: 1, MondFelsen: 1, OzeanFelsen: 1, Tunnel: 1, SchluchtFelsen: 1, Gabelung: 1 };
  const tex = {};
  /** R = feine Struktur (128 = unverändert), G = große Flecken, B = zweite Fleckenlage. Art: gras | sand | fels */
  function struktur(art, renderer) {
    if (tex[art]) return tex[art];
    const N = 512, a = new Float32Array(N * N), b = new Float32Array(N * N), d = new Float32Array(N * N); let s = 99; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, w = (i) => ((i % N) + N) % N;
    const wellig = (Z, stufen) => { for (let o = 0; o < stufen.length; o++) { const [n, st] = stufen[o], g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r() * 2 - 1; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * n, v = y / N * n, i = u | 0, j = v | 0, f = u - i, h = v - j, sf = f * f * (3 - 2 * f), sh = h * h * (3 - 2 * h), i1 = (i + 1) % n, j1 = (j + 1) % n; Z[y * N + x] += st * ((g[j * n + i] * (1 - sf) + g[j * n + i1] * sf) * (1 - sh) + (g[j1 * n + i] * (1 - sf) + g[j1 * n + i1] * sf) * sh); } } };
    wellig(b, [[4, 0.5], [9, 0.3], [21, 0.2], [50, 0.12]]); wellig(d, [[5, 0.5], [11, 0.32], [27, 0.2]]);
    const strich = (x, y, dx, dy, n, v) => { for (let i = 0; i < n; i++) { const k = w(Math.round(y + dy * i)) * N + w(Math.round(x + dx * i)); a[k] = a[k] * 0.35 + v * (0.4 + 0.6 * i / n); } };
    if (art === 'gras') { wellig(a, [[40, 0.16], [90, 0.12]]); for (let i = 0; i < 26000; i++) { const q = -Math.PI / 2 + (r() - 0.5) * 1.5; strich(r() * N, r() * N, Math.cos(q), Math.sin(q), 5 + r() * 10, (r() - 0.46) * 1.05); } }
    else if (art === 'sand') { wellig(a, [[24, 0.14], [70, 0.12], [170, 0.16]]); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) a[y * N + x] += 0.13 * Math.sin((y + 9 * Math.sin(x / N * 6.2832 * 3) + 14 * b[y * N + x]) / N * 6.2832 * 22) + (r() - 0.5) * 0.24; for (let i = 0; i < 900; i++) strich(r() * N, r() * N, 1, 0, 2, r() > 0.5 ? 0.6 : -0.6); }
    else if (art === 'mond') { wellig(a, [[30, 0.1], [90, 0.12], [180, 0.12]]); for (let i = 0; i < 95; i++) { const q = i < 7 ? 26 + r() * 22 : 3 + r() * r() * 15, x = r() * N, y = r() * N; for (let v = -Math.ceil(q * 1.5); v <= q * 1.5; v++) for (let u = -Math.ceil(q * 1.5); u <= q * 1.5; u++) { const e = Math.hypot(u, v) / q; if (e > 1.5) continue; const l = (u * 0.8 + v * 0.6) / (q * Math.max(0.2, e)), k = e < 0.95 ? -0.2 - l * 0.75 * e * e : l * 0.6 * (1.5 - e) / 0.55 + 0.2 * (1.5 - e); const j = w(Math.round(y + v)) * N + w(Math.round(x + u)); a[j] = a[j] * 0.4 + k; } } }      // kleine Krater mit Licht- und Schattenseite
    else { wellig(a, [[10, 0.22], [26, 0.2], [64, 0.2], [150, 0.16]]); for (let i = 0; i < 420; i++) { let x = r() * N, y = r() * N, q = r() * 6.28; for (let k = 0; k < 6; k++) { strich(x, y, Math.cos(q), Math.sin(q), 9, -0.75); x += Math.cos(q) * 9; y += Math.sin(q) * 9; q += (r() - 0.5) * 1.4; } } }
    const c = new Uint8Array(N * N * 4), k = (v) => Math.max(0, Math.min(255, 128 + v * 127)); for (let i = 0; i < N * N; i++) { c[i * 4] = k(a[i]); c[i * 4 + 1] = k(b[i]); c[i * 4 + 2] = k(d[i]); c[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(c, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = renderer && renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4; t.needsUpdate = true; return (tex[art] = t);
  }
  // Unterwasser: tanzende Lichtnetze am Grund
  const KAUSTIK = `
          vec2 kq = vBp.xz * 0.05; float k1 = texture2D(bT, kq + vec2(uT * 0.011, uT * 0.008)).g, k2 = texture2D(bT, kq * 1.35 - vec2(uT * 0.009, -uT * 0.012) + 0.37).b; float kn = pow(max(0.0, 1.0 - abs(k1 - k2) * 9.0), 3.0); diffuseColor.rgb *= 1.0 + kn * 1.5 * n.y;`;
  function shader(m, T, F, st, schluessel, zeit) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.bT = { value: T }; sh.uniforms.bF = { value: F }; sh.uniforms.bS = { value: st }; if (zeit) sh.uniforms.uT = zeit;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp;\nvarying vec3 vBn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 bw = vec4(position, 1.0);\nvec3 bn = normal;\n#ifdef USE_INSTANCING\nbw = instanceMatrix * bw; bn = mat3(instanceMatrix) * bn;\n#endif\nvBp = (modelMatrix * bw).xyz; vBn = mat3(modelMatrix) * bn;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp;\nvarying vec3 vBn;\nuniform sampler2D bT;\nuniform sampler2D bF;\nuniform vec4 bS;' + (zeit ? '\nuniform float uT;' : ''))
        .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 n = abs(normalize(vBn)); float steil = smoothstep(0.42, 0.72, 1.0 - n.y); vec2 q = vBp.xz;
          vec3 g1 = texture2D(bT, q * 0.19).rgb, g2 = texture2D(bT, q * 0.047 + 0.31).rgb, g3 = texture2D(bT, q * 0.0062 + 0.7).rgb;
          vec2 fu = n.x > n.z ? vBp.zy : vBp.xy; vec3 f1 = texture2D(bF, fu * 0.11).rgb, f2 = texture2D(bF, fu * 0.021).rgb;
          float fein = mix((g1.r - 0.5) * 1.1 + (g2.r - 0.5) * 0.75, (f1.r - 0.5) * 1.2 + (f2.r - 0.5) * 1.1, steil);
          float fleck = (g2.g - 0.5) * 0.35 + (g3.g - 0.5) * 0.95, gelb = clamp((g3.b - 0.5) * 1.6 + (g2.b - 0.5) * 0.5, -0.5, 0.8);
          diffuseColor.rgb *= max(0.25, 1.0 + fein * bS.x + fleck * bS.y) * bS.w;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.42, 1.06, 0.72), gelb * bS.z * (1.0 - steil));${zeit ? KAUSTIK : ''} }`);
    };
    m.customProgramCacheKey = () => 'boden1' + (zeit ? 'k' : '');
    void schluessel;
  }
  /** Teiche und Seen: Wellen aus zwei wandernden Strukturen, Himmel spiegelt sich, zum flachen Blick heller. */
  function wasser(alt, sp, st) {
    const m = new THREE.MeshStandardMaterial({ color: alt.color.clone().multiplyScalar(0.55), roughness: 0.12, metalness: 0.25, envMap: (sp._g1 && sp._g1.envTex) || null, envMapIntensity: 1.1, transparent: alt.transparent, opacity: Math.max(0.93, alt.opacity), side: alt.side, polygonOffset: alt.polygonOffset, polygonOffsetFactor: alt.polygonOffsetFactor, polygonOffsetUnits: alt.polygonOffsetUnits });
    m.onBeforeCompile = (sh) => { sh.uniforms.bT = { value: struktur('sand', sp.renderer) }; sh.uniforms.uT = st.natT || { value: 0 }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;\nuniform sampler2D bT;\nuniform float uT;\nfloat hoehe(vec2 q){ return texture2D(bT, q * 0.05 + vec2(uT * 0.011, uT * 0.007)).g + texture2D(bT, q * 0.11 - vec2(uT * 0.013, -uT * 0.009)).b * 0.6; }').replace('#include <normal_fragment_maps>', '{ float e = 0.16, h0 = hoehe(vWp.xz); vec3 w = normalize(vec3((h0 - hoehe(vWp.xz + vec2(e, 0.0))) * 0.75, 1.0, (h0 - hoehe(vWp.xz + vec2(0.0, e))) * 0.75)); normal = normalize((viewMatrix * vec4(w, 0.0)).xyz); }'); };
    m.customProgramCacheKey = () => 'wasser1'; return m;
  }
  function tauschen(sp, stufe, st) {
    st.boden = []; st.bodenMat = new Map(); const thema = (sp.strecke && sp.strecke.daten && sp.strecke.daten.thema) || 'wiese', sand = /wueste|ozean|mond/.test(thema), hell = { wald: 1.55, dino: 1.4, wiese: 1.12, alpen: 1.08, regenbogen: 1.3, fantasie: 1.12 }[thema] || 1.05;
    sp.szene.traverse((o) => {
      if (o.isMesh && (o.name === 'Wasser' || o.name === 'Bergsee') && o.material && !Array.isArray(o.material) && !o.userData.boden) { const m = wasser(o.material, sp, st); st.bodenMat.set(o.material, m); o.userData.boden = o.material; o.material = m; st.boden.push(o); return; }
      if (!o.isMesh || !NAMEN[o.name] || !o.material || Array.isArray(o.material) || !o.material.isMeshLambertMaterial || o.material.map || o.userData.boden) return;
      if (o.name === 'Gabelung' && !o.material.vertexColors) return;
      let m = st.bodenMat.get(o.material); if (!m) { m = o.material.clone(); const fels = /Berg|Felsen|Tafel|Vulkan|Schlucht|Tunnel/.test(o.name); shader(m, struktur(fels ? 'fels' : thema === 'mond' ? 'mond' : sand ? 'sand' : 'gras', sp.renderer), struktur('fels', sp.renderer), new THREE.Vector4(sand ? 0.42 : fels ? 0.75 : 0.95, sand ? 0.26 : 0.55, /fantasie|regenbogen|mond|ozean/.test(thema) ? 0 : sand || fels ? 0.12 : 0.5, fels || o.name === 'Gabelung' || o.name === 'Senke' ? 1.0 : hell), 0, thema === 'ozean' ? (st.natT || null) : null); st.bodenMat.set(o.material, m); }
      o.userData.boden = o.material; o.material = m; st.boden.push(o);
    });
  }
  function zurueck(st) { (st.boden || []).forEach((o) => { if (o.userData.boden) { o.material = o.userData.boden; delete o.userData.boden; } }); if (st.bodenMat) st.bodenMat.forEach((m) => m.dispose()); st.boden = []; }
  G.Boden = { tauschen, zurueck, struktur };
})();
