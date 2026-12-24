// ============================================================
// Jonas Werkstatt (22.12.) – Teile-Katalog, Speicher und Optik für ALLE Fahrzeuge (Auto, Motorrad, Monstertruck). Add-on: ohne gespeicherten Look bleibt jedes Fahrzeug bitgleich.
//   R.Pimp.GRUPPEN / TEILE        Katalog { id, name, preis, … } je Gruppe (lack, muster, finish, farbe2, felge, licht, dach, heck, spur, schild)
//   R.Pimp.look(fahrer, id, modus) / setzen / besitzt / kaufen      Speicher <garage>.pimp ; modus 'frei' (alles da) | 'verdient' (nur Gekauftes, Goldstücke der Garage)
//   R.Pimp.anbauen(mesh, auto, look, { renderer, fahrer }) → Griff { update(zeit), weg() }
//   Lack/Muster/Felgen: ein eigenes MeshStandardMaterial, das Muster rechnet der Shader aus der Lage am Fahrzeug (Attribut wP = Ort in Fahrzeug-Koordinaten + Lack-Anteil).
//   Lackflächen werden an der Vertex-Farbe erkannt (Lackfarbe bzw. deren dunkler Ton), Felgen am Abstand zur Achse.
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R) return;
  const P = (R.Pimp = R.Pimp || {});
  const F = (id, name, hex, preis) => ({ id, name, hex, preis });
  // ---------- Katalog ----------
  const FARBEN = [F('rot', 'Feuerrot', 0xe3202b, 10), F('orange', 'Orange', 0xff7a12, 10), F('gelb', 'Sonnengelb', 0xffc800, 10), F('gruen', 'Froschgrün', 0x25b34b, 10), F('blau', 'Himmelblau', 0x1f7bff, 10), F('lila', 'Lila', 0x7d3cff, 10), F('pink', 'Pink', 0xff3fa0, 10), F('weiss', 'Weiß', 0xf6f7fa, 10),
    F('schwarz', 'Schwarz', 0x15171c, 15), F('silber', 'Silber', 0xb9c0c9, 15), F('tuerkis', 'Türkis', 0x00c4c0, 15), F('limette', 'Giftgrün', 0x9dff1a, 20), F('nacht', 'Nachtblau', 0x16246b, 15), F('bordeaux', 'Weinrot', 0x7a1030, 15), F('mint', 'Mint', 0x8cf0c8, 15), F('gold', 'Goldgelb', 0xe0a11b, 25)];
  const M = (id, nr, name, preis, zusatz) => Object.assign({ id, nr, name, preis }, zusatz);
  const TEILE = {
    lack: FARBEN,
    farbe2: FARBEN.map((f) => Object.assign({}, f, { preis: 5 })),
    muster: [M('streifen', 1, 'Rennstreifen', 25), M('flammen', 2, 'Flammen', 45), M('blitz', 3, 'Blitz', 35), M('karo', 4, 'Zielflagge', 35), M('zebra', 5, 'Zebra', 40), M('tarn', 6, 'Tarnfarbe', 40), M('punkte', 7, 'Punkte', 25), M('sterne', 8, 'Sterne', 35), M('verlauf', 9, 'Verlauf', 30), M('schuppen', 13, 'Drachenhaut', 50), M('herzen', 14, 'Herzen', 35),
      M('regenbogen', 10, 'Regenbogen', 70), M('galaxie', 11, 'Galaxie', 90), M('lava', 12, 'Lava', 110)],
    finish: [M('matt', 1, 'Matt', 20, { rauh: 0.95, met: 0 }), M('metallic', 2, 'Metallic', 35, { rauh: 0.34, met: 0.6 }), M('perl', 3, 'Zauberlack', 60, { rauh: 0.22, met: 0.45 }), M('glitzer', 4, 'Glitzer', 60, { rauh: 0.3, met: 0.4 }), M('chrom', 5, 'Chrom', 90, { rauh: 0.06, met: 1 }), M('neon', 6, 'Leuchtlack', 80, { rauh: 0.5, met: 0, glut: 0.75 })],
    felge: [M('gold', 0, 'Gold', 30, { hex: 0xffb81c, met: 1, rauh: 0.18 }), M('chrom', 0, 'Chrom', 30, { hex: 0xe8edf4, met: 1, rauh: 0.06 }), M('schwarz', 0, 'Schwarz', 20, { hex: 0x14161a, met: 0.4, rauh: 0.35 }), M('rot', 0, 'Rot', 20, { hex: 0xf02028, met: 0.3, rauh: 0.3 }), M('blau', 0, 'Blau', 20, { hex: 0x1f7bff, met: 0.3, rauh: 0.3 }), M('gruen', 0, 'Grün', 20, { hex: 0x35d34a, met: 0.3, rauh: 0.3 }), M('pink', 0, 'Pink', 20, { hex: 0xff3fa0, met: 0.3, rauh: 0.3 }),
      M('neon', 0, 'Leuchtfelge', 60, { hex: 0x28e8ff, met: 0, rauh: 0.5, glut: 1.1 }), M('regenbogen', 20, 'Regenbogen', 70, { hex: 0xffffff, met: 0.2, rauh: 0.3, glut: 0.35 }), M('spirale', 21, 'Zauberspirale', 80, { hex: 0xffffff, met: 0, rauh: 0.4, glut: 0.2 })],
    licht: [F('blau', 'Blau', 0x1f7bff, 35), F('rot', 'Rot', 0xff2030, 35), F('gruen', 'Grün', 0x28ff50, 35), F('lila', 'Lila', 0xa030ff, 35), F('pink', 'Pink', 0xff40b0, 35), F('gelb', 'Gelb', 0xffc020, 35), Object.assign(F('regenbogen', 'Regenbogen', 0xffffff, 80), { bunt: true }), Object.assign(F('disco', 'Disco', 0xffffff, 90), { bunt: true, disco: true })],
    dach: [M('krone', 0, 'Krone', 60), M('muetze', 0, 'Weihnachtsmütze', 30), M('hasenohren', 0, 'Hasenohren', 35), M('hoerner', 0, 'Hörner', 35), M('partyhut', 0, 'Partyhut', 25), M('haiflosse', 0, 'Haiflosse', 30), M('propeller', 0, 'Propeller', 50), M('ente', 0, 'Quietsche-Ente', 40), M('blaulicht', 0, 'Blaulicht', 60), M('donut', 0, 'Riesen-Donut', 45), M('fahne', 0, 'Namens-Fahne', 40), M('pizza', 0, 'Pizza-Schild', 40)],
    heck: [M('spoiler', 0, 'Sport-Spoiler', 40), M('fluegel', 0, 'Riesen-Flügel', 70), M('duese', 0, 'Raketen-Düsen', 90), M('schluessel', 0, 'Aufzieh-Schlüssel', 60), M('engel', 0, 'Engelsflügel', 80), M('fuchs', 0, 'Fuchsschwanz', 45)],
    spur: [M('feuer', 0, 'Feuer', 50, { art: 0, farben: [[1, 0.82, 0.25], [1, 0.25, 0.05]] }), M('eis', 0, 'Eis', 50, { art: 0, farben: [[0.7, 0.95, 1], [0.2, 0.55, 1]] }), M('gift', 0, 'Gift', 50, { art: 0, farben: [[0.75, 1, 0.3], [0.1, 0.7, 0.2]] }), M('herzen', 0, 'Herzen', 60, { art: 1, farben: [[1, 0.25, 0.5], [1, 0.5, 0.75]] }), M('sterne', 0, 'Sterne', 60, { art: 2, farben: [[1, 0.85, 0.15], [1, 0.6, 0.1]] }), M('blasen', 0, 'Seifenblasen', 60, { art: 3, farben: [[0.6, 0.9, 1], [1, 0.7, 1]] }), M('regenbogen', 0, 'Regenbogen', 100, { art: 0, bunt: true, farben: [[1, 1, 1], [1, 1, 1]] }), M('konfetti', 0, 'Konfetti', 70, { art: 4, bunt: true, farben: [[1, 1, 1], [1, 1, 1]] })],
    schild: [M('name', 0, 'Name', 0), M('nummer', 0, 'Startnummer', 15), M('beides', 0, 'Name + Nummer', 15)],
  };
  const GRUPPEN = [['lack', '🎨', 'Farbe'], ['muster', '🔥', 'Muster'], ['farbe2', '🖌️', 'Musterfarbe'], ['finish', '✨', 'Glanz'], ['felge', '🛞', 'Felgen'], ['licht', '💡', 'Neonlicht'], ['dach', '👑', 'Aufsätze'], ['heck', '🚀', 'Heck'], ['spur', '🌈', 'Turbo-Spur'], ['schild', '🔢', 'Schilder']];
  /** Fertige Looks (nur Bezeichner aus dem Katalog). */
  const LOOKS = [
    { name: 'Feuerteufel', emoji: '🔥', l: { lack: 'schwarz', muster: 'flammen', farbe2: 'orange', finish: 'metallic', felge: 'rot', licht: 'rot', dach: 'hoerner', heck: 'duese', spur: 'feuer' } },
    { name: 'Eisprinz', emoji: '❄️', l: { lack: 'weiss', muster: 'verlauf', farbe2: 'blau', finish: 'perl', felge: 'chrom', licht: 'blau', dach: 'krone', heck: 'fluegel', spur: 'eis' } },
    { name: 'Einhorn', emoji: '🦄', l: { lack: 'weiss', muster: 'regenbogen', farbe2: 'pink', finish: 'glitzer', felge: 'regenbogen', licht: 'pink', dach: 'hasenohren', heck: 'engel', spur: 'regenbogen' } },
    { name: 'Weltall', emoji: '🚀', l: { lack: 'nacht', muster: 'galaxie', farbe2: 'lila', finish: 'metallic', felge: 'neon', licht: 'lila', dach: 'haiflosse', heck: 'duese', spur: 'sterne' } },
    { name: 'Goldschatz', emoji: '🏆', l: { lack: 'gold', muster: null, farbe2: null, finish: 'chrom', felge: 'gold', licht: 'gelb', dach: 'krone', heck: 'fluegel', spur: 'sterne' } },
    { name: 'Rennprofi', emoji: '🏁', l: { lack: 'rot', muster: 'streifen', farbe2: 'weiss', finish: null, felge: 'schwarz', licht: null, dach: null, heck: 'spoiler', spur: 'feuer', schild: 'beides' } },
    { name: 'Gifttiger', emoji: '🐯', l: { lack: 'limette', muster: 'zebra', farbe2: 'schwarz', finish: 'neon', felge: 'gruen', licht: 'gruen', dach: 'hoerner', heck: 'fuchs', spur: 'gift' } },
    { name: 'Spielzeug', emoji: '🧸', l: { lack: 'gelb', muster: 'punkte', farbe2: 'rot', finish: null, felge: 'blau', licht: 'gelb', dach: 'ente', heck: 'schluessel', spur: 'blasen' } },
    { name: 'Weihnachten', emoji: '🎄', l: { lack: 'rot', muster: 'sterne', farbe2: 'weiss', finish: 'glitzer', felge: 'gold', licht: 'gruen', dach: 'muetze', heck: null, spur: 'konfetti' } },
    { name: 'Vulkan', emoji: '🌋', l: { lack: 'schwarz', muster: 'lava', farbe2: 'orange', finish: 'matt', felge: 'schwarz', licht: 'rot', dach: null, heck: 'duese', spur: 'feuer' } },
  ];
  const teil = (g, id) => (id && TEILE[g] ? TEILE[g].find((t) => t.id === id) || null : null);

  // ---------- Speicher ----------
  let _ram = {};
  const sp = () => { try { return window.localStorage || null; } catch (e) { return null; } };
  const key = () => ((R.config && R.config.garage && R.config.garage.speicherSchluessel) || 'rennspiel.garage.v1') + '.pimp';
  function laden() { let o = null; const s = sp(); if (s) { try { o = JSON.parse(s.getItem(key()) || 'null'); } catch (e) { o = null; } } else o = JSON.parse(JSON.stringify(_ram)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  function speichern(o) { _ram = JSON.parse(JSON.stringify(o)); const s = sp(); if (s) try { s.setItem(key(), JSON.stringify(o)); } catch (e) { /* voll/gesperrt */ } }
  const eintrag = (o, n) => { const f = o[n] && typeof o[n] === 'object' ? o[n] : (o[n] = {}); if (!f.b || typeof f.b !== 'object') f.b = {}; if (!f.l || typeof f.l !== 'object') f.l = {}; return f; };
  function sauber(l) { const n = {}; if (l && typeof l === 'object') { GRUPPEN.forEach(([g]) => { if (teil(g, l[g])) n[g] = l[g]; }); if (Number.isInteger(l.nr) && l.nr > 0 && l.nr < 100) n.nr = l.nr; if (l.t && typeof l.t === 'object') { n.t = {}; ['motor', 'reifen', 'bremsen'].forEach((k) => { n.t[k] = Math.max(0, Math.min(5, Math.floor(l.t[k]) || 0)); }); } } return n; }
  const besitzt = (o, g, id) => { const t = teil(g, id); return !t || !t.preis || !!(o && o.b && o.b[g + ':' + id]); };
  P.look = (name, id, modus) => { const f = laden()[name], l = sauber(f && f.l && f.l[id] && f.l[id][modus]); if (modus === 'verdient') GRUPPEN.forEach(([g]) => { if (l[g] && !besitzt(f, g, l[g])) delete l[g]; }); return l; };
  P.setzen = (name, id, modus, l) => { if (!name || !id) return; const o = laden(), f = eintrag(o, name); if (!f.l[id]) f.l[id] = {}; f.l[id][modus] = sauber(l); f.l[id].zuletzt = modus; f.l[id].wann = Date.now(); speichern(o); };
  /**
   * 24.12.2026: Womit wird gefahren? Immer mit dem Auto, das man in der Werkstatt zuletzt gebaut hat – egal unter welchem Reiter (Alles frei / Verdienen) und unter welchem Namen.
   * Vorher las jedes Rennen nur seinen eigenen Reiter: unter „Verdienen“ gebaut, normales Rennen gefahren → das Auto kam ungetunt. Liefert { l, modus, name }.
   */
  P.renn = function (name, id) {
    const o = laden(), hat = (q) => !!q && (GRUPPEN.some(([g]) => q[g]) || (q.t && (q.t.motor || q.t.reifen || q.t.bremsen))), von = (n) => { const e = o[n] && o[n].l && o[n].l[id]; if (!e) return null; const m = e.zuletzt || (hat(e.frei) ? 'frei' : 'verdient'), w = hat(e[m]) || e.zuletzt ? m : m === 'frei' ? 'verdient' : 'frei'; return e[w] ? { l: P.look(n, id, w), modus: w, name: n, wann: e.wann || 0, da: hat(e[w]), selbst: !!e.zuletzt } : null; };
    const ich = von(name); if (ich && (ich.da || ich.selbst)) return ich; let best = null; Object.keys(o).forEach((n) => { if (n === name) return; const q = von(n); if (q && q.da && (!best || q.wann > best.wann)) best = q; }); return best || ich || { l: {}, modus: 'frei', name };
  };
  P.besitzt = (name, g, id) => besitzt(laden()[name], g, id);
  P.kaufen = (name, g, id) => {
    const t = teil(g, id); if (!t || !name) return { ok: false, grund: 'teil' }; const o = laden(), f = eintrag(o, name); if (besitzt(f, g, id)) return { ok: true, kosten: 0 };
    const b = R.Garage ? R.Garage.abbuchen(name, t.preis) : { ok: false, konto: 0 }; if (!b.ok) return { ok: false, grund: 'geld', fehlt: t.preis - b.konto, konto: b.konto };
    f.b[g + ':' + id] = 1; speichern(o); return { ok: true, kosten: t.preis, konto: b.konto };
  };
  /** Startgeld: einmal je Fahrer beim ersten Besuch unter „Verdienen“. */
  P.startgeld = (name) => { const o = laden(), f = eintrag(o, name); if (f.start || !R.Garage) return 0; f.start = 1; speichern(o); R.Garage.gutschreiben(name, 60); return 60; };
  P.anzahl = (name) => { const f = laden()[name]; return f && f.b ? Object.keys(f.b).length : 0; };
  P.alle = () => GRUPPEN.reduce((n, [g]) => n + TEILE[g].filter((t) => t.preis).length, 0);
  P.zufall = (rnd, darf) => { const l = {}, r = rnd || Math.random; GRUPPEN.forEach(([g]) => { if (g === 'schild') return; const w = TEILE[g].filter((t) => !darf || darf(g, t.id)); if (w.length && (g === 'lack' || g === 'farbe2' || r() < 0.72)) l[g] = w[Math.floor(r() * w.length)].id; }); return l; };
  Object.assign(P, { _speichern: speichern, GRUPPEN, TEILE, LOOKS, teil, laden, sauber });
  if (typeof THREE === 'undefined') return;

  // ---------- Shader ----------
  const LIN = 'vec3 lin(vec3 c){ return c * c; }\n';
  const KOPF = 'varying vec4 vWP; varying vec3 vWN; uniform vec3 uF1; uniform vec3 uF2; uniform vec3 uAlt; uniform float uMu; uniform float uFi; uniform float uZeit; uniform float uRauh; uniform float uMet; uniform float uGlut; uniform float uEnth;\n' + LIN +
    `float wh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }
float wf(vec2 p){ return wn(p) * 0.55 + wn(p * 2.1 + 7.3) * 0.3 + wn(p * 4.3 + 1.7) * 0.15; }
vec3 whue(float h){ return lin(clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0) * 0.92 + 0.05); }
float wstern(vec2 p){ float a = atan(p.x, p.y), r = length(p), s = 6.2831853 / 5.0; a = mod(a + s * 0.5, s) - s * 0.5; vec2 q = r * vec2(cos(a), abs(sin(a))); return dot(q - vec2(1.0, 0.0), normalize(vec2(0.5878, 0.62))); }
float wherz(vec2 p){ p.y -= 0.12; p.x = abs(p.x); p *= 1.15; return length(p - vec2(0.0, sqrt(p.x) * 0.62)) - 0.72; }
vec3 wLack(vec3 p, vec3 n, out float glut){
  vec3 a = abs(n); float t = (p.z + 2.2) / 4.4; glut = 0.0; bool seite = a.x > max(a.y, a.z), oben = a.y >= max(a.x, a.z);
  vec2 q = seite ? vec2(p.z, p.y) : oben ? vec2(p.z, p.x) : vec2(p.x, p.y); int m = int(uMu + 0.5);
  if (m == 0) return uF1;
  if (m == 1) { float k = seite ? 0.0 : 1.0 - smoothstep(0.1, 0.115, abs(abs(p.x) - 0.2)); if (seite) k = 1.0 - smoothstep(0.035, 0.045, abs(p.y - 0.42)); return mix(uF1, uF2, k); }
  if (m == 2) { float w = seite ? p.y * 2.3 : p.x * 1.9 + 3.0, z1 = abs(fract(w * 1.5) - 0.5) * 2.0, z2 = abs(fract(w * 2.7 + 0.35) - 0.5) * 2.0, kante = 0.2 + 0.42 * z1 * z1 + 0.18 * z2 + 0.05 * sin(p.z * 9.0 + w * 5.0);
    float k = 1.0 - smoothstep(-0.008, 0.008, t - kante), k2 = 1.0 - smoothstep(-0.03, 0.05, t - kante * 0.62); return mix(uF1, mix(uF2, mix(uF2, vec3(1.0, 0.78, 0.12), 0.85), k2), k); }
  if (m == 3) { float zg = (abs(fract(p.z * 0.9) - 0.5) * 4.0 - 1.0) * 0.15, d = seite ? abs(p.y - 0.62 - zg) : oben ? abs(abs(p.x) - 0.38 - zg) : 1.0; return mix(uF1, uF2, 1.0 - smoothstep(0.065, 0.075, d)); }
  if (m == 4) { vec2 c = floor(q / 0.27 + 0.001); return mix(uF1, uF2, mod(c.x + c.y, 2.0)); }
  if (m == 5) { float s = sin(q.x * 11.0 + wf(q * 2.2) * 9.0 + q.y * 2.0); return mix(uF1, uF2, smoothstep(0.1, 0.18, s)); }
  if (m == 6) { float x = wf(q * 2.1 + 3.0), y = wf(q * 2.6 + 11.0); vec3 c = mix(uF1, uF2, smoothstep(0.52, 0.54, x)); return mix(c, uF1 * 0.28, smoothstep(0.58, 0.6, y)); }
  if (m == 7) { vec2 g = q / 0.34; g.x += mod(floor(g.y), 2.0) * 0.5; return mix(uF1, uF2, 1.0 - smoothstep(0.29, 0.32, length(fract(g) - 0.5))); }
  if (m == 8) { vec2 g = q / 0.46; g.x += mod(floor(g.y), 2.0) * 0.5; vec2 c = (fract(g) - 0.5) / 0.4; if (!oben && !seite) c.y = c.y; if (oben) c = c.yx; return mix(uF1, uF2, 1.0 - smoothstep(-0.02, 0.03, wstern(c))); }
  if (m == 9) return mix(uF1, uF2, smoothstep(0.12, 0.88, t + (p.y - 0.6) * 0.12));
  if (m == 10) return whue(fract(t * 1.05 + p.y * 0.12));
  if (m == 11) { float x = wf(q * 1.5 + 2.0), y = wf(q * 3.0 + 9.0); vec3 c = mix(vec3(0.008, 0.008, 0.045), uF2 * 0.55, smoothstep(0.38, 0.75, x)); c = mix(c, vec3(0.02, 0.28, 0.5), smoothstep(0.55, 0.8, y) * 0.8); vec2 g = floor(q * 26.0); float s = step(0.965, wh(g)) * (0.6 + 0.4 * sin(uZeit * 3.0 + wh(g + 3.0) * 30.0)); s *= 1.0 - smoothstep(0.15, 0.4, length(fract(q * 26.0) - 0.5)); glut = s * 1.4 + 0.12; return c + s; }
  if (m == 12) { float x = abs(wf(q * 2.0 + vec2(uZeit * 0.05, 0.0)) - 0.5) * 2.0 + abs(wn(q * 5.0 - uZeit * 0.08) - 0.5) * 0.35, k = 1.0 - smoothstep(0.03, 0.26, x); glut = k * (1.15 + 0.25 * sin(uZeit * 2.0 + q.x * 3.0)); return mix(uF1 * 0.6, mix(uF2, vec3(1.0, 0.75, 0.15), smoothstep(0.55, 1.0, k)), k); }
  if (m == 13) { vec2 g = q / vec2(0.2, 0.17); g.y += mod(floor(g.x), 2.0) * 0.5; vec2 c = fract(g) - vec2(0.0, 0.5); float r = length(c * vec2(1.0, 1.15)); return mix(uF2, mix(uF1, uF2, 0.25 + 0.6 * smoothstep(0.2, 0.9, r)), step(r, 0.88)) * (0.75 + 0.4 * r); }
  if (m == 14) { vec2 g = q / 0.42; g.x += mod(floor(g.y), 2.0) * 0.5; vec2 c = (fract(g) - 0.5) / 0.36; if (oben) c = vec2(c.y, -c.x); return mix(uF1, uF2, 1.0 - smoothstep(-0.03, 0.03, wherz(c))); }
  if (m == 20) return whue(atan(p.y, p.z) / 6.2831853 + 0.5);
  if (m == 21) { float s = sin(atan(p.y, p.z) * 3.0 + length(p.yz) * 22.0); return mix(vec3(0.95), uF2, smoothstep(-0.12, 0.12, s)); }
  return uF1;
}
`;
  const MITTE = `
  if (vWP.w > 0.01) {
    float wg; vec3 wl = wLack(vWP.xyz, normalize(vWN), wg); float wt = (vWP.z + 2.2) / 4.4;
    if (uEnth < 1.2) { float d = wt - uEnth; if (d > 0.0) { wl = uAlt; wg = 0.0; } wg += 1.6 * (1.0 - smoothstep(0.0, 0.05, abs(d))); }
    vec3 wv = normalize(vViewPosition); float wd = clamp(dot(normal, wv), 0.0, 1.0);
    if (uFi > 2.5 && uFi < 3.5) wl = mix(wl, whue(fract(0.55 + wd * 0.75 + vWP.z * 0.06)), 0.62 * (1.0 - wd * 0.55));
    if (uFi > 3.5 && uFi < 4.5) { vec3 g = floor(vWP.xyz * 46.0); float h = fract(sin(dot(g, vec3(12.9, 78.2, 37.7))) * 43758.5); float gl = step(0.9, h) * pow(abs(sin(h * 90.0 + dot(wv, vec3(31.0, 23.0, 17.0)))), 6.0); wl += gl * 0.9; wg += gl * 0.7; }
    if (uFi > 4.5 && uFi < 5.5) wl = mix(wl, vec3(1.0), 0.18);
    diffuseColor.rgb = wl * vWP.w; roughnessFactor = uRauh; metalnessFactor = uMet; totalEmissiveRadiance += wl * (uGlut + wg);
  } else { roughnessFactor = 0.62; metalnessFactor = 0.0; }
`;
  let _nr = 0;
  function material(U) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, envMapIntensity: 0.75 });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 wP; attribute vec3 wN; varying vec4 vWP; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = wP; vWN = wN;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + KOPF).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + MITTE); };
    m.customProgramCacheKey = () => 'pimp1'; m.name = 'pimp'; m.userData.pimp = ++_nr; return m;
  }
  // Studio-Spiegelung (je Renderer einmal)
  const ENV = new WeakMap();
  P.umgebung = function (r) {
    if (!r) return null; let e = ENV.get(r); if (e) return e;
    const s = new THREE.Scene(), kugel = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 16, 10), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(mix(vec3(0.10, 0.10, 0.12), mix(vec3(0.34, 0.42, 0.55), vec3(0.55, 0.7, 0.95), y), smoothstep(-0.08, 0.1, y)), 1.0); }' })));
    [[-7, 9, 0, 3, 16, 7], [0, 10, 0, 2.4, 16, 9], [7, 9, 0, 3, 16, 7]].forEach(([x, y, z, b, l, k]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, l), kugel(0xffffff, k)); m.position.set(x, y, z); m.rotation.x = Math.PI / 2; s.add(m); });
    const pm = new THREE.PMREMGenerator(r); e = pm.fromScene(s, 0.02).texture; pm.dispose(); s.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); e.dispose = function () { /* bleibt über alle Rennen */ }; ENV.set(r, e); return e;
  };

  // ---------- Geometrie-Baukasten ----------
  class Klotz {
    constructor() { this.p = []; this.n = []; this.c = []; }
    add(g, f, x, y, z, rx, ry, rz, sx, sy, sz) { const q = g.index ? g.toNonIndexed() : g, m = new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1)); q.applyMatrix4(m); if (!q.attributes.normal) q.computeVertexNormals(); const a = q.attributes.position, b = q.attributes.normal, c = new THREE.Color(f); for (let i = 0; i < a.count; i++) { this.p.push(a.getX(i), a.getY(i), a.getZ(i)); this.n.push(b.getX(i), b.getY(i), b.getZ(i)); this.c.push(c.r, c.g, c.b); } q.dispose(); if (q !== g) g.dispose(); return this; }
    box(f, b, h, l, ...r) { return this.add(new THREE.BoxGeometry(b, h, l), f, ...r); }
    kugel(f, r, ...a) { return this.add(new THREE.SphereGeometry(r, 18, 12), f, ...a); }
    kegel(f, r, h, ...a) { return this.add(new THREE.ConeGeometry(r, h, 16), f, ...a); }
    rohr(f, r1, r2, h, ...a) { return this.add(new THREE.CylinderGeometry(r1, r2, h, 20), f, ...a); }
    ring(f, r, d, ...a) { return this.add(new THREE.TorusGeometry(r, d, 10, 28), f, ...a); }
    netz(opt) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.38, metalness: 0.05, envMap: opt.env, envMapIntensity: 0.7 }, opt.mat))); m.name = 'pimpTeil'; m.castShadow = true; return m; }
  }
  P.Klotz = Klotz;
  const paar = (fn) => { fn(-1); fn(1); };
  // Jede Funktion: (b, env, G) → { netz: Mesh, dreh?: Mesh, blink? }; Einheit: Auto ≈ 4,4 m lang; Ursprung = Auflagepunkt, vorn = −z
  const FLACH = { roughness: 0.6 }, GOLD = { metalness: 1, roughness: 0.18, envMapIntensity: 1.1 };
  const BAU = {
    krone(b, e) { b.rohr(0xffb81c, 0.36, 0.33, 0.2, 0, 0.12, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.kegel(0xffb81c, 0.11, 0.3, Math.sin(a) * 0.33, 0.34, Math.cos(a) * 0.33); } const n = b.netz({ env: e, mat: GOLD }), j = new Klotz(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; j.kugel([0xff2040, 0x2080ff, 0x30d050][i % 3], 0.055, Math.sin(a) * 0.35, 0.51, Math.cos(a) * 0.35); j.kugel(0xff2040, 0.04, Math.sin(a + 0.45) * 0.355, 0.13, Math.cos(a + 0.45) * 0.355); } n.add(j.netz({ env: e, mat: { roughness: 0.08 } })); return { netz: n }; },
    muetze(b, e) { b.ring(0xffffff, 0.34, 0.1, 0, 0.08, 0, Math.PI / 2); b.rohr(0xe01624, 0.2, 0.34, 0.34, 0, 0.27, 0); b.rohr(0xe01624, 0.09, 0.2, 0.28, 0.1, 0.52, 0, 0, 0, -0.55); b.kegel(0xe01624, 0.1, 0.3, 0.29, 0.56, 0, 0, 0, -1.9); b.kugel(0xffffff, 0.11, 0.44, 0.48, 0); return { netz: b.netz({ env: e, mat: { roughness: 0.9 } }) }; },
    hasenohren(b, e) { paar((s) => { b.kugel(0xffffff, 0.14, s * 0.2, 0.42, 0, 0.1, 0, s * -0.22, 0.9, 3.0, 0.5); b.kugel(0xff8fbd, 0.09, s * 0.2, 0.42, -0.045, 0.1, 0, s * -0.22, 0.9, 3.2, 0.5); }); return { netz: b.netz({ env: e, mat: { roughness: 0.85 } }) }; },
    hoerner(b, e) { paar((s) => { for (let i = 0; i < 6; i++) { const t = i / 6; b.kegel(i > 3 ? 0xfff0d0 : 0xd81522, 0.13 * (1 - t * 0.75), 0.24, s * (0.28 + 0.16 * Math.sin(t * 2.2)), 0.06 + t * 0.5, -t * 0.1, -0.15, 0, s * (-0.9 + t * 1.5)); } }); return { netz: b.netz({ env: e, mat: { roughness: 0.22 } }) }; },
    partyhut(b, e) { b.kegel(0xff3fa0, 0.3, 0.75, 0, 0.375, 0); [[0.12, 0x28d8ff], [0.3, 0xffd020], [0.47, 0x60e040]].forEach(([y, f]) => b.ring(f, 0.3 * (1 - y / 0.75) + 0.005, 0.028, 0, y, 0, Math.PI / 2)); b.kugel(0xffffff, 0.09, 0, 0.77, 0); return { netz: b.netz({ env: e, mat: FLACH }) }; },
    haiflosse(b, e) { const s = new THREE.Shape(); s.moveTo(-0.5, -0.05); s.quadraticCurveTo(-0.1, 0.5, 0.42, 0.72); s.quadraticCurveTo(0.2, 0.35, 0.42, -0.05); const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -0.03); b.add(g, 0x5d7f9c, 0, 0, 0, 0, -Math.PI / 2, 0); return { netz: b.netz({ env: e, mat: { roughness: 0.3 } }) }; },
    propeller(b, e) { b.rohr(0xe02030, 0.3, 0.34, 0.16, 0, 0.06, 0); b.kugel(0x2060ff, 0.31, 0, 0.13, 0, 0, 0, 0, 1, 0.6, 1); b.rohr(0xd0d4da, 0.03, 0.03, 0.3, 0, 0.42, 0); const d = new Klotz(); [0, 1].forEach((i) => d.box(i ? 0xffd020 : 0x30c050, 0.95, 0.03, 0.15, 0, 0, 0, 0.25, i * Math.PI / 2, 0)); d.kugel(0xff3030, 0.07, 0, 0.02, 0); const dn = d.netz({ env: e, mat: FLACH }), n = b.netz({ env: e, mat: FLACH }); dn.position.y = 0.58; n.add(dn); return { netz: n, dreh: dn, tempo: 9 }; },
    ente(b, e) { b.kugel(0xffd21a, 0.34, 0, 0.27, 0.05, 0, 0, 0, 1, 0.78, 1.25); b.kegel(0xffd21a, 0.16, 0.3, 0, 0.42, 0.44, 0.9); b.kugel(0xffd21a, 0.23, 0, 0.66, -0.2); b.kugel(0xff7a12, 0.11, 0, 0.63, -0.43, 0, 0, 0, 1.2, 0.45, 1); paar((s) => { b.kugel(0xffffff, 0.06, s * 0.1, 0.74, -0.37); b.kugel(0x101010, 0.035, s * 0.105, 0.745, -0.42); b.kugel(0xf5bd00, 0.18, s * 0.3, 0.32, 0.1, 0, 0, 0, 0.4, 0.75, 1.2); }); return { netz: b.netz({ env: e, mat: { roughness: 0.22 } }) }; },
    blaulicht(b, e) { b.box(0x20242c, 1.0, 0.07, 0.3, 0, 0.035, 0); b.box(0xd8dde4, 0.26, 0.15, 0.26, 0, 0.14, 0); const n = b.netz({ env: e }), l = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.17, 0.26), new THREE.MeshStandardMaterial({ color: s < 0 ? 0x1040ff : 0xff1020, emissive: s < 0 ? 0x1060ff : 0xff1020, roughness: 0.15 })); m.position.set(s * 0.32, 0.155, 0); m.name = 'pimpTeil'; n.add(m); return m; }); return { netz: n, blink: l }; },
    donut(b, e) { b.ring(0xd99a52, 0.33, 0.17, 0, 0.46, 0); b.ring(0xff6fb4, 0.33, 0.172, 0, 0.46, -0.035, 0, 0, 0, 1, 1, 0.85); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.33 + 0.09 * Math.sin(i * 5.1), f = [0xffffff, 0x28d8ff, 0xffe030, 0x60e040][i % 4]; b.box(f, 0.03, 0.09, 0.03, Math.cos(a) * r, 0.46 + Math.sin(a) * r, -0.175, 0, 0, a * 3); } return { netz: b.netz({ env: e, mat: { roughness: 0.3 } }) }; },
    fahne(b, e, G) { b.rohr(0xd0d4da, 0.025, 0.025, 1.5, 0, 0.75, 0.1); b.kugel(0xffb81c, 0.06, 0, 1.52, 0.1); const n = b.netz({ env: e }), t = text(G.name, 512, 200, '#ffffff', '#e01624', '#ffc21a'), g = new THREE.PlaneGeometry(1.05, 0.42, 14, 1); g.translate(0.525, 0, 0); g.rotateY(-Math.PI / 2); const f = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 })); f.position.set(0, 1.27, 0.12); f.name = 'pimpTeil'; f.userData.basis = g.attributes.position.array.slice(); n.add(f); return { netz: n, wehen: f }; },
    pizza(b, e) { b.box(0x20242c, 0.9, 0.07, 0.4, 0, 0.035, 0); const s = new THREE.Shape(); s.moveTo(0, -0.42); s.lineTo(-0.4, 0.3); s.quadraticCurveTo(0, 0.48, 0.4, 0.3); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); g.translate(0, 0, -0.06); b.add(g, 0xffc83a, 0, 0.5, 0); for (let i = -4; i <= 4; i++) b.kugel(0xb8702c, 0.085, i * 0.1, 0.85 - i * i * 0.006, 0, 0, 0, 0, 1, 1, 1.3); [[0, 0.62], [-0.17, 0.7], [0.16, 0.69], [0.03, 0.38]].forEach(([x, y]) => b.rohr(0xd02818, 0.075, 0.075, 0.15, x, y, 0, Math.PI / 2)); return { netz: b.netz({ env: e, mat: { roughness: 0.5, emissive: 0x332200 } }) }; },
    // --- Heck
    spoiler(b, e) { b.box(0x15171c, 1.45, 0.05, 0.32, 0, 0.3, 0.06, 0.12); paar((s) => { b.box(0x15171c, 0.05, 0.3, 0.2, s * 0.5, 0.14, 0.02); b.box(0xe02030, 0.04, 0.2, 0.36, s * 0.73, 0.32, 0.06); }); return { netz: b.netz({ env: e, mat: { roughness: 0.22 } }) }; },
    fluegel(b, e) { b.box(0xe02030, 2.0, 0.06, 0.42, 0, 0.72, 0.12, 0.16); b.box(0xffc21a, 1.8, 0.05, 0.26, 0, 0.9, 0.2, 0.3); paar((s) => { b.box(0x15171c, 0.06, 0.74, 0.2, s * 0.45, 0.36, 0.06, 0.1); b.box(0x15171c, 0.05, 0.5, 0.62, s * 1.01, 0.76, 0.14); }); return { netz: b.netz({ env: e, mat: { roughness: 0.2 } }) }; },
    duese(b, e) { const n0 = new Klotz(); paar((s) => { b.rohr(0xdfe4ea, 0.17, 0.17, 0.85, s * 0.34, 0.2, 0, Math.PI / 2); b.rohr(0xe02030, 0.175, 0.175, 0.16, s * 0.34, 0.2, -0.12, Math.PI / 2); b.kegel(0xe02030, 0.17, 0.34, s * 0.34, 0.2, -0.58, -Math.PI / 2); b.rohr(0x2a2e36, 0.21, 0.13, 0.22, s * 0.34, 0.2, 0.5, Math.PI / 2); n0.rohr(0xff8a1a, 0.15, 0.15, 0.03, s * 0.34, 0.2, 0.6, Math.PI / 2); }); const n = b.netz({ env: e, mat: { metalness: 0.7, roughness: 0.22 } }), g = n0.netz({ env: e, mat: { emissive: 0xff6a10, emissiveIntensity: 1.6 } }); n.add(g); return { netz: n, puls: g }; },
    schluessel(b, e) { b.rohr(0xffb81c, 0.05, 0.05, 0.6, 0, 0, 0); b.ring(0xffb81c, 0.2, 0.06, -0.24, 0.42, 0); b.ring(0xffb81c, 0.2, 0.06, 0.24, 0.42, 0); const d = b.netz({ env: e, mat: GOLD }), n = new THREE.Group(); d.rotation.order = 'YXZ'; const h = new THREE.Group(); h.rotation.x = 0.9; h.add(d); h.position.set(0, 0.25, 0.12); n.add(h); return { netz: n, dreh: d, tempo: 2.4 }; },
    engel(b, e) { paar((s) => { for (let i = 0; i < 7; i++) { const a = 0.25 + i * 0.2, l = 0.95 - i * 0.07; b.kugel(0xffffff, 0.12, s * (0.22 + Math.cos(a) * l * 0.55), 0.2 + Math.sin(a) * l * 0.55, 0.05 + i * 0.012, 0, s * 0.25, s * (a - Math.PI / 2), 0.75, l * 4.2, 0.28); } }); return { netz: b.netz({ env: e, mat: { roughness: 0.7, emissive: 0x222230 } }), flattern: true }; },
    fuchs(b, e) { for (let i = 0; i < 9; i++) { const t = i / 8; b.kugel(t > 0.74 ? 0xffffff : 0xf07818, 0.06 + 0.17 * Math.sin(Math.PI * (0.12 + t * 0.8)), 0, 0.12 + t * t * 0.75, 0.1 + t * 0.75); } return { netz: b.netz({ env: e, mat: { roughness: 0.95 } }), wedeln: true }; },
  };
  P.BAU = BAU;
  /** Text-Textur (Name, Nummer). */
  function text(t, w, h, grund, farbe, rand, rund) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (rund) { g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 7); g.fillStyle = grund; g.fill(); g.lineWidth = w * 0.06; g.strokeStyle = rand; g.stroke(); } else { g.fillStyle = rand; g.fillRect(0, 0, w, h); g.fillStyle = grund; g.fillRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88); }
    g.fillStyle = farbe; g.font = '900 ' + Math.round(h * 0.66) + 'px "Arial Black",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(t).toUpperCase(), w / 2, h * 0.53, w * (rund ? 0.68 : 0.88)); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x;
  }
  let _glanz = null;
  function glanzTex() { if (_glanz) return _glanz; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 8, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); _glanz = new THREE.CanvasTexture(c); _glanz.dispose = function () { /* geteilt */ }; return _glanz; }

  // ---------- Fahrzeug vermessen ----------
  const ORT = { 'lkw-kipper': { dach: [0, 3.72, -2.5], heck: [0, 2.62, 3.6] }, 'lkw-koffer': { dach: [0, 3.72, -2.5], heck: [0, 3.74, 3.2] }, 'lkw-tank': { dach: [0, 3.72, -2.5], heck: [0, 3.3, 3.5] }, 'lkw-holz': { dach: [0, 3.72, -2.5], heck: [0, 3.36, 3.2] }, 'lkw-sattel': { dach: [0, 3.72, -2.5], heck: [0, 3.92, 7.4] }, 'monster-dino': { dach: [0, 4.06, -1.85], heck: [0, 2.95, 1.9] }, 'monster-hai': { dach: [0, 3.4, -1.7], heck: [0, 3.2, 2.0] }, 'monster-feuerwehr': { dach: [0, 3.46, -2.35], heck: [0, 3.12, 2.3] }, 'monster-drache': { dach: [0, 3.72, -2.35], heck: [0, 2.45, 1.95] } };
  function vermessen(mesh, auto) {
    mesh.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(mesh.matrixWorld).invert(), U = mesh.userData, moto = auto.sonderbau === 'motorrad' || !!U.moto, monster = !!U.monster, v = new THREE.Vector3(), mm = new THREE.Matrix4(), box = new THREE.Box3(), pk = [], fk = [];
    mesh.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.position || /schatten|pimpTeil|licht|kegel/i.test(o.name) || o.userData.pimp) return; const rolle = /^(rad|felge)$/.test(o.name), mensch = moto && /fahrer|arm|hand/i.test(o.name); mm.multiplyMatrices(inv, o.matrixWorld); const a = o.geometry.attributes.position, st = Math.max(1, Math.floor(a.count / 3000)); for (let i = 0; i < a.count; i += st) { v.fromBufferAttribute(a, i).applyMatrix4(mm); if (mensch) { if (o.name === 'fahrer') fk.push(v.x, v.y, v.z); continue; } box.expandByPoint(v); if (!rolle) pk.push(v.x, v.y, v.z); } });
    const s = box.getSize(new THREE.Vector3()), L = monster ? 5.6 : s.z, E = moto ? 0.55 : monster ? 1.35 : Math.max(0.85, Math.min(1.1, L / 4.4)), hoch = (z0, dz, dx) => { let y = -9; for (let i = 0; i < pk.length; i += 3) if (Math.abs(pk[i + 2] - z0) < dz && Math.abs(pk[i]) < dx && pk[i + 1] > y) y = pk[i + 1]; return y; };
    let dach, heck; const O = ORT[auto.id];
    if (O) { dach = O.dach; heck = O.heck; } else if (moto) { let y = -9, z = 0; for (let i = 0; i < fk.length; i += 3) if (fk[i + 1] > y) y = fk[i + 1]; let n = 0; for (let i = 0; i < fk.length; i += 3) if (fk[i + 1] > y - 0.12) { z += fk[i + 2]; n++; } dach = [0, y - 0.05, n ? z / n : 0]; const zh = box.max.z - 0.28; heck = [0, Math.max(0.6, hoch(zh, 0.12, 0.2)), zh]; }
    else { let bz = 0, by = -9; for (let z = -0.9; z <= 0.95; z += 0.12) { const y = hoch(z, 0.12, s.x * 0.22); if (y > by + 0.03) { by = y; bz = z; } } const flach = []; for (let z = -0.9; z <= 0.95; z += 0.12) if (hoch(z, 0.12, s.x * 0.22) > by - 0.07) flach.push(z); if (flach.length) bz = flach[Math.floor(flach.length / 2)]; dach = [0, hoch(bz, 0.16, 0.3), bz]; const zh = box.max.z - 0.42; heck = [0, hoch(zh, 0.16, s.x * 0.35), zh]; }
    const strahl = (von, richt) => { const rc = new THREE.Raycaster(new THREE.Vector3(...von).applyMatrix4(mesh.matrixWorld), new THREE.Vector3(...richt).transformDirection(mesh.matrixWorld), 0, 12), ms = []; mesh.traverse((o) => { if (o.isMesh && !/schatten|pimpTeil|licht|kegel/i.test(o.name) && !(moto && /fahrer|arm|hand/i.test(o.name)) && !/^(rad|felge)$/.test(o.name)) ms.push(o); }); const t = rc.intersectObjects(ms, false)[0]; return t ? t.point.clone().applyMatrix4(inv) : null; };
    return { inv, box, L, E, dach, heck, moto, monster, strahl, eltern: monster ? U.aufbau : moto && U.inhalt && U.inhalt.isObject3D ? U.inhalt : mesh };
  }
  function backen(o, V, art, basis) {
    const g = o.geometry, n = g.attributes.position.count, wp = new Float32Array(n * 4), wn = new Float32Array(n * 3), p = new THREE.Vector3(), q = new THREE.Vector3(), m = new THREE.Matrix4().multiplyMatrices(V.inv, o.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(m), c = g.attributes.color, k = 4.4 / V.L, mz = (V.box.min.z + V.box.max.z) / 2 * (V.monster ? 0 : 1), F2 = new THREE.Color();
    const br = basis >> 16 & 255, bg = basis >> 8 & 255, bb = basis & 255; let rMax = 0; const a = g.attributes.position; if (art === 'rad') for (let i = 0; i < n; i++) rMax = Math.max(rMax, Math.hypot(a.getY(i), a.getZ(i)));
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(a, i); let w = 0;
      if (art === 'alles') w = 1; else if (art === 'rad') { const r = Math.hypot(p.y, p.z) / rMax; w = r < 0.69 ? 1 : 0; }
      else { F2.setRGB(c.getX(i), c.getY(i), c.getZ(i)); const h = F2.getHex(), r = h >> 16 & 255, gg = h >> 8 & 255, b = h & 255, gleich = (f) => Math.abs(r - br * f) < 2.6 && Math.abs(gg - bg * f) < 2.6 && Math.abs(b - bb * f) < 2.6; if (gleich(1)) w = 1; else if (gleich(0.75)) w = 0.56; }
      if (art === 'rad') { wp[i * 4] = p.x; wp[i * 4 + 1] = p.y / rMax * 0.35; wp[i * 4 + 2] = p.z / rMax * 0.35; } else { p.applyMatrix4(m); wp[i * 4] = p.x * k; wp[i * 4 + 1] = p.y * k; wp[i * 4 + 2] = (p.z - mz) * k; } wp[i * 4 + 3] = w;
      q.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); wn[i * 3] = q.x; wn[i * 3 + 1] = q.y; wn[i * 3 + 2] = q.z;
    }
    const g2 = new THREE.BufferGeometry(); Object.keys(g.attributes).forEach((x) => g2.setAttribute(x, g.attributes[x])); if (g.index) g2.setIndex(g.index); if (!c) g2.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g2.setAttribute('wP', new THREE.BufferAttribute(wp, 4)); g2.setAttribute('wN', new THREE.BufferAttribute(wn, 3)); g2.boundingSphere = g.boundingSphere; return g2;
  }
  // Felgen drehen sich: die Kanten-Dreiecke zwischen Felge und Reifen nicht vermischen → je Dreieck einheitlich
  function kanten(g) { if (g.index) return; const w = g.attributes.wP; for (let i = 0; i + 2 < w.count; i += 3) { const m = Math.min(w.getW(i), w.getW(i + 1), w.getW(i + 2)); w.setW(i, m); w.setW(i + 1, m); w.setW(i + 2, m); } }

  // ---------- Anbauen ----------
  P.leer = (l) => !l || !GRUPPEN.some(([g]) => g !== 'farbe2' && l[g]);
  P.anbauen = function (mesh, auto, look, opt) {
    const l = sauber(look), o = opt || {}, env = P.umgebung(o.renderer), V = vermessen(mesh, auto), alt = [], neu = [], lauf = [], basis = mesh.userData.lackFarbe !== undefined && mesh.userData.lackFarbe !== null ? mesh.userData.lackFarbe : auto.farbe, G = { name: o.fahrer || 'Jonas' }, u = (x) => ({ value: x });
    const f1 = teil('lack', l.lack), f2 = teil('farbe2', l.farbe2), mu = teil('muster', l.muster), fi = teil('finish', l.finish), fe = teil('felge', l.felge), griff = { V, l, uniforms: null };
    const hin = (n, wo, eltern) => { const e = eltern || V.eltern, s = V.E; n.scale.multiplyScalar(s); if (e === mesh) n.position.set(...wo); else { const m = new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().copy(e.matrixWorld).invert(), mesh.matrixWorld); n.position.set(...wo).applyMatrix4(m); } e.add(n); neu.push(n); return n; };
    if (f1 || mu || fi) {
      const U = griff.uniforms = { uF1: u(new THREE.Color(f1 ? f1.hex : basis)), uF2: u(new THREE.Color(f2 ? f2.hex : mu && mu.id === 'galaxie' ? 0x7d3cff : mu && (mu.id === 'flammen' || mu.id === 'lava') ? 0xff5a10 : f1 && (f1.id === 'weiss' || f1.id === 'silber') ? 0xe3202b : 0xf6f7fa)), uAlt: u(new THREE.Color(o.alt !== undefined ? o.alt : basis)), uMu: u(mu ? mu.nr : 0), uFi: u(fi ? fi.nr : 0), uZeit: u(0), uRauh: u(fi ? fi.rauh : 0.24), uMet: u(fi ? fi.met : 0.08), uGlut: u(fi && fi.glut ? fi.glut : 0), uEnth: u(2) }, m = material(U); m.envMap = env; if (fi && fi.id === 'chrom') m.envMapIntensity = 1.25;
      const weiss = V.moto; mesh.traverse((x) => { if (!x.isMesh || !/^(karosserie|dach|kotfluegel)$/.test(x.name) || Array.isArray(x.material)) return; alt.push([x, x.material, x.geometry, x.castShadow]); const g = backen(x, V, weiss || !x.geometry.attributes.color ? 'alles' : 'lack', basis); x.geometry = g; x.material = m; x.castShadow = true; }); griff.mat = m; lauf.push((t) => { U.uZeit.value = t; });
    }
    if (fe) {
      const U = { uF1: u(new THREE.Color(fe.hex)), uF2: u(new THREE.Color(0xff3fa0)), uAlt: u(new THREE.Color(0)), uMu: u(fe.nr), uFi: u(0), uZeit: u(0), uRauh: u(fe.rauh), uMet: u(fe.met), uGlut: u(fe.glut || 0), uEnth: u(2) }, m = material(U); m.envMap = env; const eigen = []; mesh.traverse((x) => { if (x.isMesh && x.name === 'felge') eigen.push(x); });
      mesh.traverse((x) => { if (!x.isMesh || x.name !== (eigen.length ? 'felge' : 'rad') || Array.isArray(x.material)) return; alt.push([x, x.material, x.geometry, x.castShadow]); x.geometry = backen(x, V, eigen.length ? 'alles' : 'rad', basis); if (!eigen.length) kanten(x.geometry); x.material = m; x.castShadow = true; }); griff.felgeMat = m;
    }
    const li = teil('licht', l.licht);
    if (li) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glanzTex(), color: li.hex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), s = V.box.getSize(new THREE.Vector3()); m.name = 'pimpTeil'; m.userData.pimpLicht = true; m.rotation.x = -Math.PI / 2; const b = V.moto ? 2.0 : s.x * 2.0, h = V.moto ? 3.4 : s.z * 1.5; m.scale.set(b, h, 1); m.position.set(0, V.monster ? 0.12 : 0.045, 0); m.renderOrder = 2; mesh.add(m); neu.push(m);
      lauf.push((t) => { if (li.disco) m.material.color.setHSL(Math.floor(t * 4) * 0.27 % 1, 1, 0.55); else if (li.bunt) m.material.color.setHSL(t * 0.18 % 1, 1, 0.55); const p = li.disco ? 1 : 0.92 + 0.08 * Math.sin(t * 3); m.scale.set(b * p, h * p, 1); }); }
    const aufsatz = (id, wo) => { const r = BAU[id](new Klotz(), env, G), n = hin(r.netz, wo); if (r.dreh) lauf.push((t) => { r.dreh.rotation.y = t * r.tempo; }); if (r.blink) lauf.push((t) => { r.blink.forEach((x, i) => { x.material.emissiveIntensity = (t * 3 + i * 0.5) % 1 < 0.5 ? 2.4 : 0.15; }); }); if (r.puls) lauf.push((t) => { r.puls.material.emissiveIntensity = 1.5 + Math.sin(t * 17) * 0.5; }); if (r.flattern) lauf.push((t) => { n.rotation.x = Math.sin(t * 3) * 0.08; n.scale.set(V.E * (1 + 0.05 * Math.sin(t * 6)), V.E, V.E); }); if (r.wedeln) lauf.push((t) => { n.rotation.y = Math.sin(t * 4.5) * 0.45; });
      if (r.wehen) lauf.push((t) => { const a = r.wehen.geometry.attributes.position, b = r.wehen.userData.basis; for (let i = 0; i < a.count; i++) { const z = b[i * 3 + 2]; a.setX(i, Math.sin(z * 6 - t * 9) * 0.09 * z); } a.needsUpdate = true; }); return n; };
    if (l.dach) aufsatz(l.dach, V.dach); if (l.heck) aufsatz(l.heck, V.heck);
    if (l.schild) {
      const E = V.E, tafel = (t, w, h, p, n, r) => { if (!p) return; const m = new THREE.Mesh(r ? new THREE.CircleGeometry(w / 2, 26) : new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.lookAt(n[0], n[1], n[2]); hin(m, [p.x + n[0] * 0.035 * E, p.y + n[1] * 0.035 * E, p.z + n[2] * 0.035 * E]); m.name = 'pimpTeil'; };
      if (l.schild !== 'nummer') { const t = text(G.name, 512, 128, '#fdfdfd', '#101418', '#1d3fae'), y = V.monster ? 2.0 : V.moto ? V.heck[1] - 0.12 : V.box.min.y + (V.box.max.y - V.box.min.y) * 0.36; tafel(t, V.moto ? 0.6 : 0.78, V.moto ? 0.17 : 0.2, V.strahl([0, y, 9], [0, 0, -1]), [0, 0, 1]); if (!V.moto) tafel(t, 0.7, 0.18, V.strahl([0, V.monster ? 1.95 : y * 0.8, -9], [0, 0, 1]), [0, 0, -1]); }
      if (l.schild !== 'name') { const t = text(l.nr || 7, 256, 256, '#ffffff', '#101418', '#e01624', true), y = V.monster ? 2.35 : V.moto ? 0.7 : V.box.min.y + (V.box.max.y - V.box.min.y) * 0.44, d = V.moto ? 0.42 : 0.52; [-1, 1].forEach((s) => tafel(t, d, d, V.strahl([s * 9, y, V.monster ? 0.4 : 0.05], [-s, 0, 0]), [s, 0, 0], true)); }
    }
    const spr = teil('spur', l.spur); if (spr) { griff.spur = spr; griff.auspuff = V.monster ? [0, 1.6, 3.0] : V.moto ? [0.16, 0.5, 0.95] : [0, 0.34, V.box.max.z - 0.05]; }
    griff.update = (t) => { for (let i = 0; i < lauf.length; i++) lauf[i](t); }; griff.update(0);
    griff.weg = () => { alt.forEach(([x, m, g, c]) => { if (x.geometry !== g) x.geometry.dispose(); x.material = m; x.geometry = g; x.castShadow = c; }); neu.forEach((n) => { if (n.parent) n.parent.remove(n); n.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); }); [griff.mat, griff.felgeMat].forEach((m) => m && m.dispose()); };
    return griff;
  };

  // ---------- Turbo-Spur: ein Points-Objekt für alle ----------
  P.Spur = class {
    constructor(n) { const g = new THREE.BufferGeometry(), at = (k) => new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage); this.n = n; this.k = 0; this.d = Array.from({ length: n }, () => ({ t: 9, l: 1 })); g.setAttribute('position', at(3)); g.setAttribute('aC', at(4)); g.setAttribute('aS', at(2)); this.g = g;
      this.o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { uH: { value: 720 } }, vertexShader: 'attribute vec4 aC; attribute vec2 aS; uniform float uH; varying vec4 vC; varying float vA; void main(){ vC = aC; vA = aS.y; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = aC.a <= 0.003 ? 0.0 : clamp(aS.x * projectionMatrix[1][1] * uH * 0.5 / max(0.2, -p.z), 0.0, 160.0); }',
        fragmentShader: 'varying vec4 vC; varying float vA; void main(){ vec2 q = (gl_PointCoord - 0.5) * 2.0; q.y = -q.y; float r = length(q), a = 0.0; vec3 c = vC.rgb; if (vA < 0.5) { a = smoothstep(1.0, 0.1, r); c = mix(c, vec3(1.0), 0.35 * smoothstep(0.5, 0.0, r)); } else if (vA < 1.5) { vec2 p = q * 1.2; p.y += 0.12; p.x = abs(p.x); a = 1.0 - smoothstep(-0.04, 0.04, length(p - vec2(0.0, sqrt(p.x) * 0.62)) - 0.72); } else if (vA < 2.5) { float w = atan(q.x, q.y), s = 1.2566; w = mod(w + s * 0.5, s) - s * 0.5; vec2 p = r * vec2(cos(w), abs(sin(w))); a = 1.0 - smoothstep(-0.03, 0.03, dot(p - vec2(0.95, 0.0), normalize(vec2(0.5878, 0.62)))); } else if (vA < 3.5) { a = smoothstep(1.0, 0.94, r) * (0.16 + 0.8 * smoothstep(0.74, 0.96, r)) + 0.8 * smoothstep(0.2, 0.08, length(q - vec2(-0.35, 0.4))); } else a = step(max(abs(q.x), abs(q.y) * 1.7), 0.75); a *= vC.a; if (a < 0.01) discard; gl_FragColor = vec4(c, a); }' })); this.o.frustumCulled = false; this.o.renderOrder = 7; this.o.name = 'pimpSpur'; }
    los(T, x, y, z, vx, vy, vz, gr) { const d = this.d[this.k], z1 = Math.random(); this.k = (this.k + 1) % this.n; const F1 = T.farben[0], F2 = T.farben[1]; let c1 = F1, c2 = F2; if (T.bunt) { const h = new THREE.Color().setHSL(T.art === 4 ? Math.random() : (performance.now() / 900) % 1, 1, 0.58, THREE.SRGBColorSpace).convertLinearToSRGB(); c1 = c2 = [h.r, h.g, h.b]; } Object.assign(d, { t: 0, l: T.art === 0 ? 0.35 + z1 * 0.3 : 0.8 + z1 * 0.6, x, y, z, vx, vy, vz, c1, c2, a: T.art, g: T.art === 0 ? gr * 0.62 : gr * 0.42, s: T.art === 3 ? -0.6 : T.art === 1 || T.art === 2 ? -0.9 : T.art === 4 ? 5 : -1.2 }); }
    schritt(dt, h) { const p = this.g.attributes.position, c = this.g.attributes.aC, s = this.g.attributes.aS; let an = false; for (let i = 0; i < this.n; i++) { const d = this.d[i]; if (d.t >= d.l) { if (d.w) { c.setW(i, 0); d.w = false; an = true; } continue; } an = d.w = true; d.t += dt; const k = Math.min(1, d.t / d.l); d.vy -= d.s * dt; const r = Math.exp(-2.2 * dt); d.vx *= r; d.vz *= r; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; p.setXYZ(i, d.x, d.y, d.z); c.setXYZW(i, d.c1[0] + (d.c2[0] - d.c1[0]) * k, d.c1[1] + (d.c2[1] - d.c1[1]) * k, d.c1[2] + (d.c2[2] - d.c1[2]) * k, k >= 1 ? 0 : (1 - k * k) * 0.9); s.setXY(i, d.g * (d.a === 0 ? 0.6 + k * 1.1 : 0.7 + k * 0.4), d.a); } this.o.visible = an; if (an) p.needsUpdate = c.needsUpdate = s.needsUpdate = true; this.o.material.uniforms.uH.value = h; }
  };
})();
