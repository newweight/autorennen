// ============================================================
// Zuschauer (23.12.2026): gemalte Fans statt Kästen – 16 Figuren (Gesicht, Frisur, Kappe, Schal, Brille, Schild …) mal zwei Haltungen (sitzt/klatscht · Arme hoch).
//   Ein Bild (Canvas) für alle; je Zuschauer nur 2 Dreiecke, die sich zur Kamera drehen. Das Hemd nimmt die Instanzfarbe an.
//   R.Leute.geometrie(b, h) · R.Leute.material({ uT, jubel: 'float j = …;' (GLSL, darf ip und h1 nutzen), kopf: 'uniform …;', uniforms, tief })
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R || typeof THREE === 'undefined' || typeof document === 'undefined') return;
  const B = 128, H = 256; let _t = null;
  const HAUT = ['#f3c9a5', '#e8b088', '#c98d62', '#8d5a3a', '#f7d6ba', '#6b4229'], HAAR = ['#2a1b12', '#5b3a1e', '#a8702f', '#e8c060', '#151313', '#b5462a', '#8f8f94', '#3b2a4a'];
  const HEMD = (v) => { const k = Math.round(255 * v); return `rgb(${k},0,${k})`; };      // Magenta = „Trikotfarbe“ (Shader ersetzt sie durch die Instanzfarbe)
  function mensch(g, i, hoch) {
    const kind = i % 5 === 3, haut = HAUT[i * 7 % 6], haar = HAAR[i * 5 % 8], frau = i % 2 === 1, s = kind ? 0.8 : 1; g.save(); g.translate(64, 250); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
    const form = (f, fn) => { g.fillStyle = f; g.beginPath(); fn(); g.closePath(); g.fill(); }, ell = (x, y, a, b, f, w) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, w || 0, 0, 7); g.fill(); }, strich = (p, w, f) => { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); p.forEach((q, k) => (k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); };
    const hose = ['#2c3f66', '#3a3a40', '#6b5a44', '#24304a', '#7a7f88'][i % 5]; strich([[-13, -62], [-15, -4]], 21, hose); strich([[13, -62], [15, -4]], 21, hose); strich([[0, -58], [0, -20]], 3, 'rgba(0,0,0,.35)'); ell(-17, -3, 13, 6, '#f0f0f0'); ell(17, -3, 13, 6, '#f0f0f0');
    const arm = (sg) => { const S = [sg * 25, -136]; if (hoch) { const E = [sg * (43 + i % 3 * 3), -152 - i % 4 * 3], Hd = [sg * (37 + (i * 3) % 14), -204 - (i * 5) % 12]; strich([S, E], 17, HEMD(0.82)); strich([E, Hd], 12, haut); ell(Hd[0], Hd[1] - 4, 8.5, 9.5, haut); [-5, 0, 5].forEach((d) => strich([[Hd[0] + d, Hd[1] - 8], [Hd[0] + d * 1.5, Hd[1] - 18]], 4.2, haut)); } else { const E = [sg * 38, -104], Hd = [sg * 7, -100 - i % 3 * 6]; strich([S, E], 17, HEMD(0.76)); strich([E, Hd], 12, haut); ell(Hd[0], Hd[1], 8.5, 8.5, haut); } };
    const schild = i % 8 === 5 && hoch; if (hoch) arm(-1), arm(1);
    // Oberkörper mit Licht und Trikotstreifen
    form(HEMD(0.95), () => { g.moveTo(-31, -138); g.quadraticCurveTo(-17, -152, 0, -150); g.quadraticCurveTo(17, -152, 31, -138); g.lineTo(26, -98); g.lineTo(27, -58); g.quadraticCurveTo(0, -52, -27, -58); g.lineTo(-26, -98); }); form(HEMD(0.72), () => { g.moveTo(14, -148); g.quadraticCurveTo(26, -146, 31, -138); g.lineTo(26, -98); g.lineTo(27, -58); g.lineTo(13, -55); });
    if (i % 3 === 0) { form('rgba(255,255,255,.9)', () => { g.moveTo(-29, -118); g.lineTo(28, -118); g.lineTo(27, -106); g.lineTo(-28, -106); }); } else if (i % 3 === 1) { g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '900 34px Arial'; g.textAlign = 'center'; g.fillText(String(i * 3 % 9 + 1), 0, -92); } else if (i % 4 === 2) { form('#30343c', () => { g.moveTo(-33, -140); g.lineTo(-12, -150); g.lineTo(-10, -56); g.lineTo(-30, -56); }); form('#262a31', () => { g.moveTo(33, -140); g.lineTo(12, -150); g.lineTo(10, -56); g.lineTo(30, -56); }); }
    if (!hoch) arm(-1), arm(1);
    // Kopf
    if (frau && i % 4 !== 1) form(haar, () => { g.moveTo(-23, -178); g.quadraticCurveTo(-34, -140, -25, -128); g.lineTo(25, -128); g.quadraticCurveTo(34, -140, 23, -178); });
    strich([[0, -156], [0, -146]], 15, haut); ell(0, -146, 9, 5, 'rgba(0,0,0,.18)'); ell(-22, -174, 5, 7, haut); ell(22, -174, 5, 7, haut); ell(0, -176, 22, 26, haut); ell(7, -174, 15, 22, 'rgba(120,50,20,.1)');
    ell(-8.5, -178, 4.6, 5.2, '#fff'); ell(8.5, -178, 4.6, 5.2, '#fff'); ell(-8, -177.5, 2.6, 3.2, '#20140e'); ell(9, -177.5, 2.6, 3.2, '#20140e'); strich([[-13, -187], [-5, -188]], 2.6, haar); strich([[5, -188], [13, -187]], 2.6, haar); ell(1, -170, 3, 3.6, 'rgba(150,60,30,.35)'); ell(-13, -168, 4.6, 3.2, 'rgba(240,90,70,.28)'); ell(14, -168, 4.6, 3.2, 'rgba(240,90,70,.28)');
    if (hoch || i % 3 === 0) { form('#6a1420', () => { g.moveTo(-10, -165); g.quadraticCurveTo(0, -163, 10, -165); g.quadraticCurveTo(8, -152, 0, -152); g.quadraticCurveTo(-8, -152, -10, -165); }); form('#fff', () => { g.moveTo(-8, -164.5); g.quadraticCurveTo(0, -162.5, 8, -164.5); g.lineTo(7, -161); g.lineTo(-7, -161); }); } else { g.strokeStyle = '#8c2f28'; g.lineWidth = 2.8; g.beginPath(); g.arc(0, -168, 8, 0.35, 2.8); g.stroke(); }
    if (i % 7 === 4) { form(haar, () => { g.moveTo(-20, -168); g.quadraticCurveTo(-16, -146, 0, -146); g.quadraticCurveTo(16, -146, 20, -168); g.quadraticCurveTo(11, -166, 11, -160); g.quadraticCurveTo(0, -168, -11, -160); g.quadraticCurveTo(-11, -166, -20, -168); }); }
    const m = i % 8; if (m === 0 || m === 4) { form(HEMD(0.98), () => { g.moveTo(-24, -183); g.quadraticCurveTo(-24, -208, 0, -208); g.quadraticCurveTo(24, -208, 24, -183); }); form(HEMD(0.6), () => { g.moveTo(-26, -184); g.quadraticCurveTo(0, -193, 27, -184); g.quadraticCurveTo(26, -178, 20, -178); g.quadraticCurveTo(0, -186, -20, -178); }); ell(0, -208, 3, 2.4, '#fff'); }
    else if (m === 6) { form(HEMD(0.95), () => { g.moveTo(-25, -182); g.quadraticCurveTo(-25, -212, 0, -212); g.quadraticCurveTo(25, -212, 25, -182); }); form('#fff', () => { g.moveTo(-26, -188); g.lineTo(26, -188); g.lineTo(26, -179); g.lineTo(-26, -179); }); ell(0, -214, 8, 8, '#fff'); }
    else if (m === 3) { form(haar, () => { g.moveTo(-24, -180); g.lineTo(-27, -199); g.lineTo(-17, -194); g.lineTo(-12, -213); g.lineTo(-3, -199); g.lineTo(5, -215); g.lineTo(12, -198); g.lineTo(22, -209); g.lineTo(23, -180); g.quadraticCurveTo(0, -198, -24, -180); }); }
    else if (m === 7) { for (let k = 0; k < 11; k++) ell(-22 + k * 4.4, -192 - 10 * Math.sin(k / 10 * 3.14), 9, 9, haar); ell(-24, -180, 7, 9, haar); ell(24, -180, 7, 9, haar); }
    else form(haar, () => { g.moveTo(-24, -172); g.quadraticCurveTo(-28, -207, 0, -206); g.quadraticCurveTo(28, -207, 24, -172); g.quadraticCurveTo(20, -190, frau ? -4 : 8, -192); g.quadraticCurveTo(-18, -190, -24, -172); });
    if (i % 6 === 2) { g.strokeStyle = '#1a1a1e'; g.lineWidth = 2.4; [[-9], [9]].forEach(([x]) => { g.beginPath(); g.ellipse(x, -177, 7.5, 6.5, 0, 0, 7); g.stroke(); g.fillStyle = i % 4 === 0 ? 'rgba(20,20,26,.85)' : 'rgba(190,225,255,.25)'; g.fill(); }); strich([[-2, -178], [2, -178]], 2.4, '#1a1a1e'); }
    if (i % 5 === 1) { form(HEMD(1), () => { g.moveTo(-21, -153); g.lineTo(21, -153); g.lineTo(22, -141); g.lineTo(-22, -141); }); form('#fff', () => { g.moveTo(-9, -153); g.lineTo(0, -153); g.lineTo(0, -141); g.lineTo(-9, -141); }); form(HEMD(0.9), () => { g.moveTo(6, -142); g.lineTo(18, -142); g.lineTo(19, -104); g.lineTo(8, -104); }); form('#fff', () => { g.moveTo(7, -124); g.lineTo(18.5, -124); g.lineTo(19, -114); g.lineTo(7.5, -114); }); }
    if (schild) { form('#fffdf2', () => { g.moveTo(-52, -248); g.lineTo(52, -248); g.lineTo(52, -210); g.lineTo(-52, -210); }); g.strokeStyle = '#d8232a'; g.lineWidth = 4; g.strokeRect(-50, -246, 100, 34); g.fillStyle = '#1b2a6b'; g.font = '900 25px Arial'; g.textAlign = 'center'; g.fillText(i > 8 ? 'JONAS!' : 'LOS! ★', 0, -220); }
    g.restore();
  }
  function tafel() {
    if (_t) return _t; const c = document.createElement('canvas'); c.width = B * 8; c.height = H * 4; const g = c.getContext('2d');
    for (let i = 0; i < 16; i++) [false, true].forEach((h) => { g.save(); g.translate((i % 8) * B, (Math.floor(i / 8) * 2 + (h ? 1 : 0)) * H); g.beginPath(); g.rect(2, 1, B - 4, H - 2); g.clip(); mensch(g, i, h); g.restore(); });
    const d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 6) { a[i] = 150; a[i + 1] = 60; a[i + 2] = 130; a[i + 3] = 0; }
    const t = new THREE.DataTexture(new Uint8Array(a.buffer), c.width, c.height, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.needsUpdate = true; t.dispose = function () { /* für alle Rennen wiederverwendet */ }; return (_t = t);
  }
  function geometrie(b, h) { const g = new THREE.BufferGeometry(), x = b / 2; g.setAttribute('position', new THREE.Float32BufferAttribute([-x, 0, 0, x, 0, 0, x, h, 0, -x, 0, 0, x, h, 0, -x, h, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.5; return g; }
  function material(o) {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, o.uniforms || {}); s.uniforms.lT = { value: tafel() }; s.uniforms.lZ = o.uT;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float lZ;\nvarying vec2 vL;\nvarying vec3 vTr;\n' + (o.kopf || ''))
        .replace('#include <color_vertex>', 'vTr = vec3(1.0);\n#ifdef USE_INSTANCING_COLOR\nvTr = instanceColor.rgb; vColor.xyz = vec3(1.0);\n#endif')
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(0.0, 0.75, 0.0, 0.0)).xyz + vec3(0.0, 0.0, 0.65));')
        .replace('#include <project_vertex>', `vec4 lw = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 ip = instanceMatrix[3].xyz;
          float h1 = fract(sin(dot(ip.xz, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(h1 * 37.0 + 0.318), h3 = fract(h2 * 17.0 + 0.77), ph = h1 * 6.2832;
          ${o.jubel || 'float j = 0.0;'}
          float takt = sin(lZ * mix(1.1, 6.5, clamp(j, 0.0, 1.0)) * (0.8 + 0.4 * h2) + ph), oben = step(mix(0.93, -0.35, clamp(j, 0.0, 1.0)), takt);
          float fig = floor(h3 * 15.99), sp = mod(fig, 8.0), zl = floor(fig / 8.0) * 2.0 + oben, ux = h2 > 0.5 ? uv.x : 1.0 - uv.x; if (mod(fig, 8.0) == 5.0) ux = uv.x;
          vL = vec2((sp + mix(0.02, 0.98, ux)) / 8.0, (zl + 1.0 - mix(0.006, 0.994, uv.y)) / 4.0);
          vec3 rechts = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); float gr = length(instanceMatrix[0].xyz) * (0.92 + 0.16 * h1);
          lw.xyz += rechts * position.x * gr + vec3(0.0, position.y * gr + 0.02 * sin(lZ * 2.3 + ph) + j * 0.16 * abs(sin(lZ * (6.0 + 2.0 * h3) + ph)), 0.0);
          vec4 mvPosition = viewMatrix * lw; gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D lT;\nvarying vec2 vL;\nvarying vec3 vTr;')
        .replace('#include <map_fragment>', 'vec4 lc = texture2D(lT, vL); if (lc.a < 0.45) discard; float mk = clamp((min(lc.r, lc.b) - lc.g) * 2.2, 0.0, 1.0); vec3 lin = pow(lc.rgb, vec3(2.2)); diffuseColor.rgb = mix(lin, vTr * (0.25 + 0.95 * lc.r * lc.r), mk) * ' + (o.hell || 1).toFixed(2) + ';')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'leute' + (o.schluessel || ''); return m;
  }
  R.Leute = { geometrie, material, tafel };
})();
