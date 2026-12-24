// ============================================================
// Tuning-Werkstatt für Autos, LKW und Motorräder (24.12.2026): echte Tuningteile statt Quatsch. Die Monster Show behält ihre bunte Werkstatt – dort tut diese Datei nichts.
//   Katalog      ersetzt Gruppen/Teile/Looks aus teile.js (gleicher Speicher, gleiche Bezeichner bei Farben). Zwei bis drei Spaßteile bleiben in der Gruppe „Spaß“.
//   Optik        P.anbauen wird umhüllt: Felgen, Bremssättel, breite Reifen, Tieferlegung, Stoßdämpfer, Kühlergrill, Front, Schweller, Heck, Auspuff, Dach, Scheiben, LED. weg() nimmt alles wieder ab.
//   Klang        P.auspuffKlang(look) → { ton, laut, bass, knall }; audio/klang.js liest R.Audio-Stimme .auspuff (gesetzt in ui.js)
//   Leistung     P.ps(auto, motorstufe) für die Anzeige
//   Gekaufte Teile, die es nicht mehr gibt, werden beim ersten Öffnen in Goldstücke zurückgetauscht (P.alteTeileErstatten).
// ============================================================
(function () {
  const R = window.Rennspiel, P = R && R.Pimp; if (!P || window.MONSTER === true) return;
  const MOTO = window.MOTORRAD === true, LKW = window.LKW === true, AUTO = !MOTO && !LKW; P.SERIOES = true;
  const F = (id, name, hex, preis, z) => Object.assign({ id, name, hex, preis }, z), T = (id, emo, name, preis, z) => Object.assign({ id, nr: 0, name, preis, emo }, z), alt = P.TEILE, ALT_PREIS = {};
  Object.keys(alt).forEach((g) => alt[g].forEach((t) => { ALT_PREIS[g + ':' + t.id] = t.preis; }));
  const FARBEN = [F('rot', 'Rennrot', 0xc4121c, 10), F('bordeaux', 'Weinrot', 0x5e0d18, 15), F('orange', 'Orange', 0xe8601a, 10), F('gelb', 'Rennsportgelb', 0xf2b705, 10), F('limette', 'Signalgrün', 0x6fb51e, 15), F('gruen', 'Renngrün', 0x0f4a2c, 10), F('tuerkis', 'Petrol', 0x0e6470, 15), F('blau', 'Rallyeblau', 0x1450c8, 10), F('nacht', 'Nachtblau', 0x101c4a, 15), F('lila', 'Tiefviolett', 0x35195c, 15), F('weiss', 'Alpinweiß', 0xf2f4f6, 10), F('sand', 'Sandbeige', 0xb9a27c, 15), F('silber', 'Silber', 0xb4bac2, 15), F('grau', 'Nardograu', 0x7c8288, 20), F('anthrazit', 'Anthrazit', 0x33373d, 15), F('schwarz', 'Schwarz', 0x0d0e11, 15), F('bronze', 'Bronze', 0x7a5230, 20), F('gold', 'Gold', 0xb98a2e, 30)];
  const nimm = (g, id, z) => Object.assign({}, alt[g].find((t) => t.id === id), z);
  const neu = {
    lack: FARBEN, farbe2: FARBEN.map((f) => Object.assign({}, f, { preis: 5 })),
    finish: [nimm('finish', 'metallic', { emo: '🔩' }), nimm('finish', 'matt', { name: 'Mattfolie' }), nimm('finish', 'perl', { name: 'Flip-Flop-Lack', preis: 50 }), nimm('finish', 'chrom', { name: 'Chromfolie', preis: 90 })],
    muster: [nimm('muster', 'streifen', { name: 'Rennstreifen' }), nimm('muster', 'verlauf', { name: 'Farbverlauf' }), nimm('muster', 'karo', { name: 'Zielflagge' }), nimm('muster', 'tarn', { name: 'Tarnfolie' }), nimm('muster', 'flammen', { name: 'Flammen' })],
    felge: [F('silber', 'Silber', 0xc4cad2, 15, { met: 0.9, rauh: 0.28, nr: 0 }), F('schwarz', 'Schwarz glänzend', 0x101215, 20, { met: 0.5, rauh: 0.22, nr: 0 }), F('grau', 'Mattgrau', 0x4a4f57, 20, { met: 0.4, rauh: 0.6, nr: 0 }), F('chrom', 'Poliert', 0xe8edf4, 30, { met: 1, rauh: 0.08, nr: 0 }), F('bronze', 'Bronze', 0x8a5a2c, 30, { met: 0.9, rauh: 0.32, nr: 0 }), F('gold', 'Gold', 0xc99a35, 30, { met: 1, rauh: 0.22, nr: 0 }), F('weiss', 'Weiß', 0xf0f2f4, 20, { met: 0, rauh: 0.35, nr: 0 }), F('rot', 'Rot', 0xb8141c, 25, { met: 0.3, rauh: 0.3, nr: 0 })],
    rad: [T('fuenf', '⭐', '5 Speichen', 30), T('doppel', '✳️', 'Doppelspeiche', 40), T('viel', '☀️', 'Vielspeiche', 45), T('kreuz', '🕸️', 'Kreuzspeiche', 55), T('turbine', '🌀', 'Turbine', 50), T('tief', '🥏', 'Tiefbett', 60), T('aero', '💿', 'Aero-Scheibe', 45)],
    reifen: [T('b1', '🛞', 'Etwas breiter', 25, { b: 1.14 }), T('b2', '🛞', 'Breit', 40, { b: 1.28 }), T('b3', '🛞', 'Extra breit', 60, { b: 1.45 })],
    bremse: [F('rot', 'Rot', 0xc4121c, 25), F('gelb', 'Gelb', 0xf2b705, 25), F('blau', 'Blau', 0x1450c8, 25), F('gruen', 'Giftgrün', 0x6fd01e, 25), F('schwarz', 'Schwarz', 0x15171b, 15), F('gold', 'Gold', 0xc99a35, 35)],
    tiefer: [T('t2', '⬇️', '2 cm tiefer', 20, { d: 0.02 }), T('t4', '⬇️', '4 cm tiefer', 35, { d: 0.04 }), T('t6', '⏬', '6 cm tiefer', 50, { d: 0.06 }), T('h5', '⬆️', '5 cm höher', 35, { d: -0.05 })],
    daempfer: [F('rot', 'Rot', 0xc4121c, 25), F('gelb', 'Gelb', 0xf2b705, 25), F('blau', 'Blau', 0x1450c8, 25), F('gold', 'Gold', 0xc99a35, 40), F('schwarz', 'Schwarz', 0x15171b, 15)],
    grill: [T('waben', '⬛', 'Waben schwarz', 25), T('sport', '🟥', 'Waben, roter Rahmen', 35), T('chrom', '🪞', 'Chrom-Lamellen', 35), T('carbon', '🏁', 'Carbon', 45), T('kuehler', '🌬️', 'Offen mit Ladeluftkühler', 50)],
    front: [T('lippe', '➖', 'Frontlippe', 25), T('carbon', '🏁', 'Splitter Carbon', 45), T('rot', '🟥', 'Splitter, rote Kante', 45)],
    seite: [T('schwarz', '⬛', 'Schweller schwarz', 25), T('carbon', '🏁', 'Schweller Carbon', 45), T('rot', '🟥', 'Schweller, rote Kante', 40)],
    heck: [T('lippe', '➖', 'Heckspoiler flach', 20), T('buerzel', '🦆', 'Entenbürzel', 35), T('spoiler', '🏎️', 'Sport-Spoiler', 40), T('fluegel', '🏁', 'Rennflügel Carbon', 70)],
    auspuff: [T('sport', '💨', 'Sportauspuff', 30, { klang: { ton: 0.98, laut: 1.12, bass: 3, knall: 0.35 } }), T('vier', '🎺', 'Vierrohr', 50, { klang: { ton: 0.95, laut: 1.2, bass: 5, knall: 0.6 } }), T('mitte', '🎯', 'Mittelrohr', 45, { klang: { ton: 1.02, laut: 1.16, bass: 1, knall: 0.7 } }), T('titan', '🟦', 'Rennanlage Titan', 80, { klang: { ton: 1.04, laut: 1.3, bass: 2, knall: 1.1 } }), T('seite', '↔️', 'Seitenrohre', 60, { klang: { ton: 0.92, laut: 1.26, bass: 7, knall: 0.8 } })],
    dach: [T('hutze', '🌬️', 'Lufthutze', 30), T('leiste', '🔦', 'Lichtleiste', 40), T('traeger', '🪜', 'Dachträger', 25), T('box', '🧳', 'Dachbox', 35)],
    scheiben: [F('leicht', 'Leicht getönt', 0x11181f, 15), F('schwarz', 'Schwarz getönt', 0x050608, 25), F('blau', 'Blau getönt', 0x122c4a, 30), F('bronze', 'Bronze getönt', 0x33220f, 30)],
    led: [F('weiss', 'LED weiß', 0xf4f8ff, 25), F('xenon', 'Xenon blau', 0x8fc4ff, 30), F('gelb', 'Rallye gelb', 0xffc531, 30)],
    licht: [F('weiss', 'Weiß', 0xe8f0ff, 35), nimm('licht', 'blau'), nimm('licht', 'rot'), nimm('licht', 'gruen')],
    schild: alt.schild, spass: [T('duese', '🚀', 'Raketen-Düsen', 90), T('ente', '🦆', 'Badeente', 50), T('krone', '👑', 'Krone', 60)],
  };
  const G = { lack: ['🎨', 'Lack'], finish: ['✨', 'Oberfläche'], muster: ['🏁', 'Folierung'], farbe2: ['🖌️', 'Folienfarbe'], rad: ['⭐', 'Felgen'], felge: ['🛞', 'Felgenfarbe'], reifen: ['⚫', 'Breite Reifen'], bremse: ['🔴', 'Bremssättel'], tiefer: ['↕️', 'Fahrwerk'], daempfer: ['🌀', 'Stoßdämpfer'], grill: ['🔲', 'Kühlergrill'], front: ['⬇️', 'Frontspoiler'], seite: ['➖', 'Schweller'], heck: ['🏎️', 'Heckspoiler'], auspuff: ['💨', 'Auspuff & Sound'], dach: ['🔦', 'Dach'], scheiben: ['🕶️', 'Scheiben'], led: ['💡', 'Scheinwerfer'], licht: ['🔆', 'Unterboden'], schild: ['🏷️', 'Schild'], spass: ['😄', 'Spaß'] };
  if (LKW) {
    G.dach[1] = 'Lampen & Hörner'; G.seite[1] = 'Seitenverkleidung'; neu.dach = [T('buegel', '🔦', 'Lampenbügel', 40), T('hoerner', '📯', 'Drucklufthörner', 35), T('leiste', '💡', 'Lichtleiste', 40)]; neu.front = [T('blende', '🕶️', 'Sonnenblende', 25), T('blendeRot', '🟥', 'Sonnenblende rot', 30), T('bullen', '🛡️', 'Rammschutz Chrom', 60)]; G.front = ['🕶️', 'Front'];
    neu.auspuff = [T('chrom', '💨', 'Chromrohre', 40, { klang: { ton: 0.97, laut: 1.12, bass: 4, knall: 0 } }), T('gross', '🎺', 'Große Chromrohre', 70, { klang: { ton: 0.92, laut: 1.25, bass: 7, knall: 0.3 } }), T('schwarz', '⬛', 'Rohre schwarz', 40, { klang: { ton: 0.95, laut: 1.18, bass: 5, knall: 0.2 } })];
    neu.grill = neu.grill.slice(0, 4);
  }
  if (MOTO) {
    G.heck = ['💺', 'Heck']; G.front = ['🪟', 'Windschild']; G.daempfer = ['🌀', 'Gabel & Federbein']; G.dach = null; neu.heck = [T('hoecker', '🏁', 'Renn-Höcker', 35), T('koffer', '🧳', 'Seitenkoffer', 45), T('topcase', '📦', 'Topcase', 35)]; neu.front = [T('klar', '🪟', 'Windschild klar', 25), T('dunkel', '🕶️', 'Windschild getönt', 30), T('hand', '🛡️', 'Handschützer', 25)];
    neu.auspuff = [T('sport', '💨', 'Sportauspuff', 30, { klang: { ton: 0.98, laut: 1.12, bass: 3, knall: 0.4 } }), T('titan', '🟦', 'Titan-Rennanlage', 70, { klang: { ton: 1.04, laut: 1.3, bass: 1, knall: 1.1 } }), T('doppel', '🎺', 'Doppelrohr hoch', 55, { klang: { ton: 0.95, laut: 1.2, bass: 5, knall: 0.7 } })]; neu.spass = [T('krone', '👑', 'Krone', 60), T('ente', '🦆', 'Badeente', 50)];
  }
  const DA = AUTO ? ['lack', 'finish', 'muster', 'farbe2', 'rad', 'felge', 'reifen', 'bremse', 'tiefer', 'daempfer', 'grill', 'front', 'seite', 'heck', 'auspuff', 'dach', 'scheiben', 'led', 'licht', 'schild', 'spass'] : LKW ? ['lack', 'finish', 'muster', 'farbe2', 'felge', 'grill', 'front', 'seite', 'auspuff', 'dach', 'led', 'licht', 'schild', 'spass'] : ['lack', 'finish', 'muster', 'farbe2', 'felge', 'reifen', 'daempfer', 'heck', 'front', 'auspuff', 'licht', 'schild', 'spass'];
  P.GRUPPEN.splice(0, P.GRUPPEN.length, ...DA.map((g) => [g, G[g][0], G[g][1]])); Object.keys(alt).forEach((g) => delete alt[g]); DA.forEach((g) => { alt[g] = neu[g]; });
  const LK = (name, emoji, l) => { const o = {}; Object.keys(l).forEach((g) => { if (alt[g] && alt[g].some((t) => t.id === l[g])) o[g] = l[g]; }); return { name, emoji, l: o }; };
  P.LOOKS.splice(0, P.LOOKS.length, ...(AUTO ? [
    LK('Rennstrecke', '🏁', { lack: 'weiss', finish: 'metallic', muster: 'streifen', farbe2: 'rot', rad: 'viel', felge: 'schwarz', reifen: 'b2', bremse: 'rot', tiefer: 't4', daempfer: 'rot', grill: 'waben', front: 'rot', seite: 'rot', heck: 'fluegel', auspuff: 'titan', led: 'weiss', schild: 'nummer' }),
    LK('Edel schwarz', '🖤', { lack: 'schwarz', finish: 'metallic', rad: 'doppel', felge: 'grau', reifen: 'b1', bremse: 'schwarz', tiefer: 't2', grill: 'waben', front: 'lippe', seite: 'schwarz', heck: 'lippe', auspuff: 'vier', scheiben: 'schwarz', led: 'weiss' }), LK('Klassiker', '🟢', { lack: 'gruen', finish: 'metallic', rad: 'kreuz', felge: 'gold', tiefer: 't2', grill: 'chrom', heck: 'buerzel', auspuff: 'sport' }),
    LK('Tuner', '🔧', { lack: 'blau', finish: 'metallic', rad: 'tief', felge: 'bronze', reifen: 'b3', bremse: 'gelb', tiefer: 't6', daempfer: 'gelb', grill: 'kuehler', front: 'carbon', seite: 'carbon', heck: 'spoiler', auspuff: 'mitte', scheiben: 'leicht', licht: 'blau' }), LK('Nardo', '🩶', { lack: 'grau', rad: 'turbine', felge: 'schwarz', reifen: 'b2', bremse: 'gelb', tiefer: 't4', grill: 'carbon', front: 'carbon', seite: 'carbon', heck: 'buerzel', auspuff: 'vier', scheiben: 'schwarz' }),
    LK('Rallye', '🌲', { lack: 'blau', muster: 'streifen', farbe2: 'gelb', rad: 'fuenf', felge: 'gold', tiefer: 'h5', daempfer: 'gelb', dach: 'leiste', heck: 'spoiler', auspuff: 'sport', led: 'gelb', schild: 'beides' }), LK('Reise', '🧳', { lack: 'silber', finish: 'metallic', rad: 'aero', felge: 'silber', dach: 'box', scheiben: 'leicht' })]
    : LKW ? [LK('Showtruck', '🌟', { lack: 'rot', finish: 'metallic', muster: 'streifen', farbe2: 'weiss', felge: 'chrom', grill: 'chrom', front: 'bullen', auspuff: 'gross', dach: 'buegel', led: 'weiss', licht: 'weiss' }), LK('Nachtschicht', '🌙', { lack: 'schwarz', finish: 'matt', felge: 'schwarz', grill: 'waben', front: 'blende', seite: 'schwarz', auspuff: 'schwarz', dach: 'leiste', led: 'xenon', licht: 'blau' }), LK('Fernfahrer', '🛣️', { lack: 'nacht', finish: 'metallic', felge: 'silber', grill: 'chrom', front: 'blende', auspuff: 'chrom', dach: 'hoerner', schild: 'name' }), LK('Rennlaster', '🏁', { lack: 'weiss', muster: 'karo', farbe2: 'schwarz', felge: 'rot', grill: 'sport', front: 'blendeRot', seite: 'rot', auspuff: 'gross', schild: 'nummer' })]
    : [LK('Werksrenner', '🏁', { lack: 'rot', finish: 'metallic', muster: 'streifen', farbe2: 'weiss', felge: 'gold', reifen: 'b2', daempfer: 'gold', heck: 'hoecker', front: 'dunkel', auspuff: 'titan', schild: 'nummer' }), LK('Schwarze Folie', '🖤', { lack: 'schwarz', finish: 'matt', felge: 'schwarz', daempfer: 'schwarz', front: 'dunkel', auspuff: 'doppel' }), LK('Tourer', '🧳', { lack: 'silber', finish: 'metallic', felge: 'silber', heck: 'koffer', front: 'klar', auspuff: 'sport' }), LK('Klassiker', '🟢', { lack: 'gruen', finish: 'metallic', felge: 'chrom', daempfer: 'schwarz', auspuff: 'doppel' })]));
  P.SCHAU = { rad: 'rad', reifen: 'rad', bremse: 'rad', tiefer: 'seite', daempfer: 'unten', grill: 'front', front: 'front', seite: 'seite', auspuff: 'auspuff', scheiben: 'seite', led: 'front', spass: 'ganz', dach: 'oben', heck: 'hinten' };
  if (LKW) Object.assign(P.SCHAU, { auspuff: 'vorn', dach: 'vorn', seite: 'seite' }); if (MOTO) Object.assign(P.SCHAU, { daempfer: 'seite', front: 'vorn', auspuff: 'rechts', heck: 'hinten' });

  // ---------- Leistung, Klang, Erstattung ----------
  const PS = { 'troc-cabrio': 150, multivan: 204, passat: 190, 'porsche-911': 394, 'bmw-m4': 510, 'amg-gt': 585, 'audi-rs6': 600, 'mini-cooper': 178, formel: 1000, superbike: 210, roller: 15, chopper: 95, quad: 50 };
  P.ps = (auto, stufe) => Math.round((PS[auto.id] || (LKW ? 480 : MOTO ? 54 : 180)) * (1 + 0.06 * (stufe || 0)));
  P.auspuffKlang = (l) => { const t = l && l.auspuff && P.teil('auspuff', l.auspuff); return t ? t.klang : null; };
  P.alteTeileErstatten = function (name) {
    const o = P.laden(), f = o[name]; if (!f || !f.b || !R.Garage) return 0; let n = 0; Object.keys(f.b).forEach((k) => { const [g, id] = k.split(':'); if (!P.teil(g, id)) { n += ALT_PREIS[k] || 0; delete f.b[k]; } });
    if (n) { P._speichern(o); R.Garage.gutschreiben(name, n); } return n;
  };
  if (typeof THREE === 'undefined') return;

  // ---------- Hilfen ----------
  const paar = (fn) => { fn(-1); fn(1); }, CARBON = 0x17191d, SCHWARZ = 0x101215, CHROM = 0xdfe4ea, V3 = (x, y, z) => new THREE.Vector3(x, y, z), _tex = {};
  /** Kleine Muster-Texturen (Grill, Carbon), einmal gezeichnet. */
  function textur(art) {
    if (_tex[art]) return _tex[art]; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#050607'; g.fillRect(0, 0, 256, 256);
    if (art === 'waben') { g.strokeStyle = '#3a3f47'; g.lineWidth = 7; const r = 18.5; for (let y = -1; y < 10; y++) for (let x = -1; x < 9; x++) { const cx = x * 32 + (y & 1) * 16, cy = y * 28.45; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.stroke(); } }
    else if (art === 'chrom') { for (let i = 0; i < 6; i++) { const v = g.createLinearGradient(0, i * 42.7, 0, i * 42.7 + 26); v.addColorStop(0, '#ffffff'); v.addColorStop(0.45, '#aab2bc'); v.addColorStop(0.6, '#5d646e'); v.addColorStop(1, '#e4e8ee'); g.fillStyle = v; g.fillRect(0, i * 42.7, 256, 26); } }
    else if (art === 'carbon') { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const h = (x + y) % 4 < 2; const v = h ? g.createLinearGradient(x * 16, 0, x * 16 + 16, 0) : g.createLinearGradient(0, y * 16, 0, y * 16 + 16); v.addColorStop(0, '#14161a'); v.addColorStop(0.5, h ? '#454b55' : '#30353d'); v.addColorStop(1, '#14161a'); g.fillStyle = v; g.fillRect(x * 16, y * 16, 16, 16); } }
    else { g.fillStyle = '#8d959f'; for (let i = 0; i < 9; i++) { g.fillStyle = '#9aa2ac'; g.fillRect(0, i * 29, 256, 13); g.fillStyle = '#5a616b'; g.fillRect(0, i * 29 + 13, 256, 4); } g.fillStyle = 'rgba(20,22,26,.8)'; for (let i = 0; i < 40; i++) g.fillRect(i * 6.4, 0, 2, 256); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.dispose = function () { /* geteilt */ }; return (_tex[art] = t);
  }
  /** Wendel-Feder (Schraubenlinie) um die Hochachse. */
  class Wendel extends THREE.Curve { constructor(r, h, n) { super(); Object.assign(this, { r, h, n }); } getPoint(t, z) { const a = t * this.n * 6.2832; return (z || new THREE.Vector3()).set(Math.cos(a) * this.r, (t - 0.5) * this.h, Math.sin(a) * this.r); } }
  const netz = (geo, mat, env) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(Object.assign({ envMap: env, envMapIntensity: 0.8, roughness: 0.4 }, mat))); m.name = 'pimpTeil'; m.castShadow = true; return m; };

  // ---------- Anbauen ----------
  const bauen = P.anbauen;
  P.anbauen = function (mesh, auto, look, opt) {
    const l = P.sauber(look), env = P.umgebung(opt && opt.renderer), grund = Object.assign({}, l); delete grund.dach; delete grund.heck; if (AUTO) delete grund.felge;
    const griff = bauen.call(this, mesh, auto, grund, opt), V = griff.V, U = mesh.userData, neuT = [], zurueck = [], s = V.box.getSize(new THREE.Vector3()), B = V.box, kar = mesh.getObjectByName('karosserie'), haupt = LKW && kar ? kar.parent : V.eltern;
    /** Teil (Lage im Fahrzeug-Raum) an eine Gruppe hängen. */
    const an = (n, e) => { e = e || haupt; n.updateMatrix(); const m = new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().copy(e.matrixWorld).invert(), mesh.matrixWorld).multiply(n.matrix); m.decompose(n.position, n.quaternion, n.scale); e.add(n); neuT.push(n); return n; };
    const klotz = (fn, mat, e) => { const k = new P.Klotz(); fn(k); return k.p.length ? an(k.netz({ env, mat }), e) : null; };
    const strahl = (x, y, vorn) => V.strahl([x, y, vorn ? -9 : 9], [0, 0, vorn ? 1 : -1]), carbon = { map: textur('carbon'), roughness: 0.25, metalness: 0.3, envMapIntensity: 0.9 };
    /** Unterkante der Karosserie: erste Höhe, in der ein Strahl (von, Richtung) trifft. */
    const unten = (von, ri) => { for (let y = B.min.y + 0.01; y < 0.62; y += 0.02) { const p = V.strahl([von[0], y, von[2]], ri); if (p) return y; } return B.min.y; };
    const farbeVon = (g, d) => { const t = P.teil(g, l[g]); return t ? t.hex : d; };
    try {
      const raeder = (LKW ? [] : U.raeder || []).filter((r) => r.isObject3D).map((r) => { const b = new THREE.Box3().setFromObject(r).applyMatrix4(V.inv), c = b.getCenter(new THREE.Vector3()); return { r, c, R: (b.max.y - b.min.y) / 2, hw: (b.max.x - b.min.x) / 2, a: Math.sign(c.x) || 1, halter: r.parent }; });
      if (AUTO) autoTeile(raeder); else if (LKW) lkwTeile(); else motoTeile(raeder);
      if (l.spass && P.BAU[l.spass]) { const r = P.BAU[l.spass](new P.Klotz(), env, { name: (opt && opt.fahrer) || 'Jonas' }), wo = l.spass === 'duese' ? V.heck : V.dach; r.netz.position.set(...wo); r.netz.scale.setScalar(V.E); an(r.netz); if (r.puls) { const u = griff.update; griff.update = (t) => { u(t); r.puls.material.emissiveIntensity = 1.5 + Math.sin(t * 17) * 0.5; }; } }
      const li = P.teil('led', l.led);
      if (li) (U.scheinwerfer || []).forEach((q) => { const b = new THREE.Box3().setFromObject(q).applyMatrix4(V.inv), c = b.getCenter(new THREE.Vector3()), w = b.max.x - b.min.x, teile = LKW ? [-1, 1].map((d) => [c.x + d * w * 0.36, w * 0.24]) : [[c.x + Math.sign(c.x) * w * 0.12, w * 0.6]]; teile.forEach(([x, br]) => { const p = strahl(x, b.max.y - 0.015, true) || V3(x, 0, b.min.z), m = new THREE.Mesh(new THREE.BoxGeometry(br, 0.018, 0.02), new THREE.MeshBasicMaterial({ color: li.hex, toneMapped: false })); m.name = 'pimpTeil'; m.position.set(x, b.max.y - 0.012, Math.min(p.z, b.min.z + 0.06) - 0.012); an(m); }); });
    } catch (e) { console.error('Tuning-Teile:', e); }

    // ---- Auto
    function autoTeile(raeder) {
      const formel = auto.karosserie === 'formel', br = P.teil('reifen', l.reifen), felgeT = P.teil('felge', l.felge), rad = l.rad || (l.felge ? 'fuenf' : l.bremse ? 'doppel' : null);
      raeder.forEach((q) => {
        if (br) { const x0 = q.r.scale.x; q.r.scale.x = x0 * br.b; q.r.updateMatrixWorld(true); zurueck.push(() => { q.r.scale.x = x0; }); }
        const hw = q.hw * (br ? br.b : 1);
        if (rad && !formel) { const k = felge(rad, q.R, felgeT, env); k.forEach((n) => { n.position.set(q.c.x + q.a * hw, q.c.y, q.c.z); n.rotation.y = q.a < 0 ? Math.PI : 0; if (br) n.scale.x = 1; n.updateMatrix(); an(n, q.r); }); }
        if (l.bremse && !formel) klotz((k) => { const f = farbeVon('bremse'), a0 = 0.5; for (let i = 0; i < 5; i++) { const a = a0 + i * 0.17; k.box(f, 0.03, q.R * 0.13, q.R * 0.1, q.c.x + q.a * (hw + 0.006), q.c.y + Math.sin(a) * q.R * 0.42, q.c.z + (q.c.z < 0 ? 1 : -1) * Math.cos(a) * q.R * 0.42, (q.c.z < 0 ? 1 : -1) * -a); } }, { roughness: 0.3 }, q.halter);
        if (l.daempfer && !formel) { const f = farbeVon('daempfer'), x = q.c.x - q.a * (q.hw + 0.09), g = new THREE.TubeGeometry(new Wendel(0.062, 0.3, 6), 72, 0.011, 7), m = netz(g, { color: f, roughness: 0.35 }, env); m.position.set(x, q.c.y + 0.2, q.c.z); an(m); klotz((k) => { k.rohr(0xc9ced6, 0.028, 0.028, 0.46, x, q.c.y + 0.12, q.c.z); k.rohr(f, 0.07, 0.07, 0.018, x, q.c.y + 0.045, q.c.z); k.rohr(SCHWARZ, 0.075, 0.075, 0.025, x, q.c.y + 0.355, q.c.z); }, { metalness: 0.5, roughness: 0.3 }); }
      });
      const uv = Math.min(0.42, Math.max(...[0, 0.18, 0.34, 0.42].map((q) => unten([q * s.x, 0, -9], [0, 0, 1])))), uh = unten([0, 0, 9], [0, 0, -1]), us = unten([9, 0, 0], [-1, 0, 0]), sw = U.scheinwerfer && U.scheinwerfer[1] ? new THREE.Box3().setFromObject(U.scheinwerfer[1]).applyMatrix4(V.inv) : null, vr = raeder.filter((q) => q.c.z < 0)[0], hr = raeder.filter((q) => q.c.z > 0)[0];
      if (l.grill && !formel) { const oben = Math.min(sw ? Math.max(sw.min.y + 0.05, sw.max.y - 0.03) : 0.72, 0.78), tief = Math.max(uv + 0.12, oben - 0.34), halb = Math.min(0.62, sw && sw.min.x > 0.2 ? sw.min.x - 0.04 : 0.6); grillHaut(l.grill, halb, tief, oben); }
      if (l.front && !formel) leiste(true, uv, s.x * 0.46, 0.085, 0.022, l.front);
      if (l.seite && vr && hr && !formel) { const z1 = vr.c.z + vr.R + 0.05, z2 = hr.c.z - hr.R - 0.05, y = us + 0.015; paar((q) => { const p = V.strahl([q * 9, y + 0.03, 0], [-q, 0, 0]); const x = p ? Math.abs(p.x) : s.x * 0.45, c = l.seite === 'carbon'; const m = netz(new THREE.BoxGeometry(0.075, 0.045, z2 - z1), c ? Object.assign({}, carbon, { map: gekachelt('carbon', 10, 0.4) }) : { color: SCHWARZ, roughness: 0.35 }, env); m.position.set(q * (x + 0.012), y, (z1 + z2) / 2); an(m); if (l.seite === 'rot') { const r = netz(new THREE.BoxGeometry(0.008, 0.012, z2 - z1), { color: 0xc4121c }, env); r.position.set(q * (x + 0.05), y + 0.012, (z1 + z2) / 2); an(r); } }); }
      if (l.heck && !formel && l.spass !== 'duese') heckTeil(l.heck);
      if (l.auspuff && !formel) auspuffAuto(l.auspuff, uh, vr, hr);
      if (l.dach && !U.dach && !formel) dachTeil(l.dach);
      if (l.scheiben && kar) toenen(kar, farbeVon('scheiben'));
      const t = P.teil('tiefer', l.tiefer);
      if (t) { const d = Math.min(t.d, Math.max(0, B.min.y - 0.07)) || (t.d < 0 ? t.d : 0); if (d) { const halter = new Set(raeder.map((q) => q.halter)); mesh.children.forEach((o) => { if (halter.has(o) || o.name === 'schatten' || (o.userData && o.userData.pimpLicht) || (U.dach && o === U.dach.gruppe)) return; o.position.y -= d; zurueck.push(() => { o.position.y += d; }); }); if (U.dach && U.dach.pivot) { const pv = U.dach.pivot; pv.y -= d; if (U.dach.gruppe) U.dach.gruppe.position.y -= d; zurueck.push(() => { pv.y += d; if (U.dach.gruppe) U.dach.gruppe.position.y += d; }); } } }
    }
    function gekachelt(art, x, y) { const t = textur(art).clone(); t.repeat.set(x, y); t.needsUpdate = true; return t; }
    /** Grill legt sich auf die vorhandene Front (Strahlen von vorn), mit Rahmen. */
    function grillHaut(art, halb, unt, oben, flach) {
      const nx = 14, ny = 4, pk = []; let zm = 9; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / ny, eng = 1 - 0.12 * (1 - v), x = u * halb * eng, y = unt + (oben - unt) * v, p = strahl(x, y, true); pk.push([x, y, p ? p.z : null]); if (p) zm = Math.min(zm, p.z); } if (zm > 8) return;
      pk.forEach((p) => { if (p[2] === null) p[2] = zm; if (flach) p[2] = zm; }); const g = new THREE.BufferGeometry(), pos = [], uv = [], ix = [], b2 = halb * 2, h = oben - unt; pk.forEach(([x, y, z]) => { pos.push(x, y, z - 0.014); uv.push((x + halb) / 0.34, (y - unt) / (art === 'chrom' ? h : 0.34)); });
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; ix.push(a, c, b, b, c, d); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); void b2;
      const m = netz(g, { map: textur(art === 'chrom' ? 'chrom' : art === 'carbon' ? 'carbon' : art === 'kuehler' ? 'kuehler' : 'waben'), side: THREE.DoubleSide, roughness: art === 'chrom' ? 0.12 : 0.5, metalness: art === 'chrom' ? 0.8 : 0.2 }, env); an(m);
      const rand = []; for (let i = 0; i <= nx; i++) rand.push(i); for (let j = 1; j <= ny; j++) rand.push(j * (nx + 1) + nx); for (let i = nx - 1; i >= 0; i--) rand.push(ny * (nx + 1) + i); for (let j = ny - 1; j > 0; j--) rand.push(j * (nx + 1)); const kurve = new THREE.CatmullRomCurve3(rand.map((i) => V3(pk[i][0], pk[i][1], pk[i][2] - 0.016)), true, 'catmullrom', 0.1);
      an(netz(new THREE.TubeGeometry(kurve, 90, flach ? 0.022 : 0.011, 6, true), art === 'sport' ? { color: 0xc4121c } : art === 'chrom' ? { color: CHROM, metalness: 1, roughness: 0.1 } : { color: SCHWARZ, roughness: 0.25 }, env));
    }
    /** Lippe rund um Front (vorn) in Höhe y: folgt der Karosserie. */
    function leiste(vorn, y, halb, tief, dick, art) {
      const n = 18, a = []; for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * halb, p = strahl(x, y + 0.05, vorn); if (p) a.push([x, p.z]); } if (a.length < 4) return; const pos = [], uv = [], ix = [], r = vorn ? -1 : 1;
      a.forEach(([x, z], i) => { const e = Math.min(1, Math.min(i, a.length - 1 - i) / 2.5 + 0.35); [[z - r * 0.12, 0], [z + r * tief * e, 0], [z + r * tief * e, dick], [z - r * 0.12, dick]].forEach(([zz, h], k) => { pos.push(x * (k === 1 || k === 2 ? 1.02 : 1), y + h, zz); uv.push(x * 4, k * 0.4); }); }); for (let i = 0; i < a.length - 1; i++) for (let k = 0; k < 4; k++) { const p = i * 4 + k, q = i * 4 + (k + 1) % 4; ix.push(p, q, p + 4, q, q + 4, p + 4); }
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); an(netz(g, Object.assign({ side: THREE.DoubleSide }, art === 'carbon' ? carbon : { color: SCHWARZ, roughness: 0.3 }), env));
      if (art === 'rot') an(netz(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a.map(([x, z], i) => V3(x * 1.02, y + dick * 0.5, z + r * (tief * Math.min(1, Math.min(i, a.length - 1 - i) / 2.5 + 0.35) + 0.003)))), 50, 0.009, 6), { color: 0xc4121c, roughness: 0.35 }, env));
    }
    function heckTeil(art) {
      // Stufenheck: Teile an die Kante des Kofferraumdeckels; Kombi/Van: an die Dachkante
      const p0 = V.strahl([0, 9, B.max.z - 0.17], [0, -1, 0]), deckel = p0 && V.heck[1] - p0.y < 0.25, y = deckel ? p0.y : V.heck[1], z = deckel ? B.max.z - 0.34 : V.heck[2], w = s.x * 0.78, lack = P.teil('lack', l.lack), basis = lack ? lack.hex : U.lackFarbe !== undefined && U.lackFarbe !== null ? U.lackFarbe : auto.farbe;
      if (art === 'lippe') klotz((k) => k.box(SCHWARZ, w, 0.022, 0.13, 0, y + 0.012, z + 0.2, -0.12), { roughness: 0.25 });
      if (art === 'buerzel') klotz((k) => { k.box(basis, w, 0.028, 0.34, 0, y + 0.04, z + 0.12, -0.24); k.box(basis, w * 0.99, 0.11, 0.035, 0, y + 0.025, z + 0.27, 0.12); paar((q) => k.box(basis, 0.03, 0.07, 0.26, q * w * 0.485, y + 0.01, z + 0.15)); }, { roughness: 0.25, metalness: 0.1 });
      if (art === 'spoiler') klotz((k) => { k.box(basis, w, 0.032, 0.24, 0, y + 0.17, z + 0.14, -0.1); paar((q) => k.box(basis, 0.05, 0.16, 0.12, q * w * 0.36, y + 0.08, z + 0.1)); }, { roughness: 0.25, metalness: 0.1 });
      if (art === 'fluegel') { const f = new THREE.Shape(); f.moveTo(-0.16, 0); f.quadraticCurveTo(-0.06, 0.045, 0.16, 0.012); f.quadraticCurveTo(-0.04, -0.012, -0.16, 0); const g = new THREE.ExtrudeGeometry(f, { depth: w * 1.08, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -w * 0.54); g.rotateY(-Math.PI / 2); const m = netz(g, Object.assign({}, carbon, { map: gekachelt('carbon', 5, 5) }), env); m.position.set(0, y + 0.31, z + 0.16); m.rotation.x = -0.12; an(m); klotz((k) => paar((q) => { k.box(SCHWARZ, 0.018, 0.32, 0.13, q * w * 0.28, y + 0.15, z + 0.12, -0.12); k.box(CARBON, 0.012, 0.16, 0.36, q * w * 0.545, y + 0.3, z + 0.16); })); }
    }
    /** Endrohr nach hinten (oder zur Seite). */
    function rohr(x, y, z, r, len, f, achse) { const ry = achse || 0; klotz((k) => { k.rohr(f, r, r, len, x, y, z, Math.PI / 2, 0, ry); }, { metalness: 1, roughness: 0.14 }); const d = new THREE.Vector3(Math.sin(-ry) * -1, 0, Math.cos(ry)); klotz((k) => { k.ring(f, r, r * 0.13, x + d.x * len / 2, y, z + d.z * len / 2, 0, ry, 0); }, { metalness: 1, roughness: 0.1 }); const m = new THREE.Mesh(new THREE.CircleGeometry(r * 0.93, 20), new THREE.MeshBasicMaterial({ color: 0x050505 })); m.name = 'pimpTeil'; m.position.set(x + d.x * (len / 2 + 0.002), y, z + d.z * (len / 2 + 0.002)); m.rotation.y = ry; an(m); }
    function auspuffAuto(art, y0, vr, hr) {
      const us = (z) => unten([9, 0, z], [-1, 0, 0]);
      const y = y0 + 0.055, hinten = (x) => { const p = strahl(x, y, false); return p ? p.z : B.max.z; }, w = s.x * 0.3, f = art === 'titan' ? 0x7f8fb8 : CHROM, r = 0.046;
      if (art === 'sport') paar((q) => rohr(q * w, y, hinten(q * w) - 0.03, r, 0.18, f)); if (art === 'vier') paar((q) => { rohr(q * w, y, hinten(q * w) - 0.03, r * 0.9, 0.18, f); rohr(q * (w + 0.11), y, hinten(q * (w + 0.11)) - 0.03, r * 0.9, 0.18, f); });
      if (art === 'mitte') paar((q) => rohr(q * 0.062, y, hinten(0) - 0.03, r * 1.08, 0.2, f)); if (art === 'titan') paar((q) => { rohr(q * w, y + 0.01, hinten(q * w) - 0.01, r * 1.25, 0.24, f); });
      if (art === 'seite' && hr) { const z = hr.c.z - hr.R - 0.22; paar((q) => { const p = V.strahl([q * 9, us(z) + 0.04, z], [-q, 0, 0]), x = (p ? Math.abs(p.x) : s.x * 0.44) - 0.02; [0, 0.115].forEach((d) => rohr(q * x, us(z) - 0.015, z - d, 0.04, 0.16, f, q * Math.PI / 2)); }); }
      if (art !== 'seite') { const z = hinten(0); klotz((k) => { for (let i = -2; i <= 2; i++) k.box(SCHWARZ, 0.012, 0.06, 0.2, i * 0.13 + (Math.abs(i) < 1 && art === 'mitte' ? 9 : 0), y0 + 0.005, z - 0.09); }, { roughness: 0.4 }); } void vr;
    }
    function dachTeil(art) {
      const [, y, z] = V.dach, oben = (x, zz) => { const p = V.strahl([x, 9, zz], [0, -1, 0]); return p ? p.y : y; }, w = s.x * 0.3;
      if (art === 'hutze') klotz((k) => { k.kugel(SCHWARZ, 0.2, 0, y - 0.01, z + 0.06, 0, 0, 0, 0.9, 0.5, 1.5); k.box(0x050505, 0.26, 0.07, 0.02, 0, y + 0.045, z - 0.2); k.box(SCHWARZ, 0.3, 0.015, 0.06, 0, y + 0.085, z - 0.19); }, { roughness: 0.3 });
      if (art === 'leiste') { const zz = z - 0.32, yy = oben(0, zz); klotz((k) => { k.box(SCHWARZ, w * 2.5, 0.07, 0.07, 0, yy + 0.07, zz); paar((q) => k.box(SCHWARZ, 0.03, 0.06, 0.05, q * w * 1.1, yy + 0.02, zz)); }); const m = new THREE.Mesh(new THREE.BoxGeometry(w * 2.4, 0.045, 0.01), new THREE.MeshBasicMaterial({ color: 0xfff6dc, toneMapped: false })); m.name = 'pimpTeil'; m.position.set(0, yy + 0.07, zz - 0.038); an(m); }
      if (art === 'traeger' || art === 'box') { const ho = [z - 0.22, z + 0.42]; klotz((k) => ho.forEach((zz) => { const yy = oben(0, zz); k.box(0xc9ced6, w * 2.7, 0.025, 0.055, 0, yy + 0.075, zz); paar((q) => k.box(SCHWARZ, 0.05, 0.075, 0.07, q * w * 1.12, yy + 0.035, zz)); }), { metalness: 0.7, roughness: 0.3 }); if (art === 'box') klotz((k) => { k.box(SCHWARZ, 0.72, 0.2, 1.25, 0, y + 0.2, z + 0.1); k.box(SCHWARZ, 0.66, 0.26, 1.15, 0, y + 0.21, z + 0.1); k.box(SCHWARZ, 0.6, 0.16, 0.34, 0, y + 0.18, z - 0.6, 0.35); k.box(0x4a4f57, 0.725, 0.012, 1.255, 0, y + 0.2, z + 0.1); }, { roughness: 0.25 }); }
    }
    /** Scheiben: Glasfarbe der Karosserie ersetzen (eigene Kopie der Farben). */
    function toenen(o, hex) {
      const g = o.geometry, c = g.attributes.color; if (!c) return; const n = c.count, neuC = new Float32Array(c.array), f = new THREE.Color(hex), q = new THREE.Color(); let da = 0;
      for (let i = 0; i < n; i++) { q.setRGB(c.getX(i), c.getY(i), c.getZ(i)); const h = q.getHex(); if (h === 0x18222c || h === 0x2c3c4c || h === 0x3b4d62) { neuC[i * 3] = f.r; neuC[i * 3 + 1] = f.g; neuC[i * 3 + 2] = f.b; da++; } } if (!da) return;
      const g2 = new THREE.BufferGeometry(); Object.keys(g.attributes).forEach((k) => g2.setAttribute(k, g.attributes[k])); g2.setAttribute('color', new THREE.BufferAttribute(neuC, 3)); if (g.index) g2.setIndex(g.index); g2.boundingSphere = g.boundingSphere; g2.boundingBox = g.boundingBox; o.geometry = g2; zurueck.push(() => { o.geometry = g; });
    }
    // ---- LKW
    function lkwTeile() {
      const kb = new THREE.Box3().setFromObject(kar).applyMatrix4(V.inv), kw = kb.max.x - kb.min.x, oben = kb.max.y, vorn = (x, y) => { const p = strahl(x, y, true); return p ? p.z : kb.min.z; };
      if (l.grill) { let z = 9; [1.2, 1.5, 1.8, 2].forEach((y) => [-0.6, 0, 0.6].forEach((x) => { z = Math.min(z, vorn(x, y)); })); grillHaut(l.grill, kw * 0.33, 1.12, 1.98, true); }
      if (l.front === 'blende' || l.front === 'blendeRot') { const y = oben - 0.42; klotz((k) => k.box(l.front === 'blendeRot' ? 0xc4121c : SCHWARZ, kw * 0.96, 0.035, 0.34, 0, y, vorn(0, y - 0.1) - 0.13, 0.38), { roughness: 0.22, metalness: 0.2 }); }
      if (l.front === 'bullen') klotz((k) => { const z = Math.min(vorn(0, 0.8), vorn(0, 1.4)) - 0.16; [0.72, 1.0, 1.28].forEach((y, i) => k.rohr(CHROM, 0.045, 0.045, kw * (0.92 - i * 0.12), 0, y, z, 0, 0, Math.PI / 2)); paar((q) => { k.rohr(CHROM, 0.045, 0.045, 0.78, q * kw * 0.3, 0.98, z); k.rohr(CHROM, 0.035, 0.035, 0.24, q * kw * 0.3, 0.8, z + 0.12, Math.PI / 2); }); }, { metalness: 1, roughness: 0.12 });
      if (l.seite) { const c = l.seite === 'carbon'; paar((q) => { const z1 = -2.2, z2 = 1.05, m = netz(new THREE.BoxGeometry(0.05, 0.52, z2 - z1), c ? Object.assign({}, carbon, { map: gekachelt('carbon', 9, 1.6) }) : { color: SCHWARZ, roughness: 0.35 }, env); m.position.set(q * 1.2, 0.72, (z1 + z2) / 2); an(m); if (l.seite === 'rot') { const r = netz(new THREE.BoxGeometry(0.012, 0.05, z2 - z1), { color: 0xc4121c }, env); r.position.set(q * 1.228, 0.94, (z1 + z2) / 2); an(r); } }); }
      if (l.auspuff) { const gr = l.auspuff === 'gross', f = l.auspuff === 'schwarz' ? SCHWARZ : CHROM; (U.auspuff || []).forEach(([x, y, z]) => { const r = gr ? 0.13 : 0.1, h = gr ? 2.5 : 2.1; klotz((k) => { k.rohr(f, r, r, h, x, y - h / 2 + 0.12, z); k.rohr(f, r * 0.92, r, 0.34, x, y + (gr ? 0.28 : 0.2), z + 0.05, 0.35); for (let i = 0; i < 3; i++) k.ring(f === CHROM ? 0xaab1ba : 0x30343a, r, 0.015, x, y - 0.5 - i * 0.55, z, Math.PI / 2); }, { metalness: 1, roughness: f === CHROM ? 0.1 : 0.4 }); }); }
      const zd = -2.5, yd = 3.72;
      if (l.dach === 'buegel') { klotz((k) => { k.rohr(CHROM, 0.035, 0.035, kw * 0.9, 0, yd + 0.24, zd - 0.5, 0, 0, Math.PI / 2); paar((q) => k.rohr(CHROM, 0.03, 0.03, 0.3, q * kw * 0.4, yd + 0.1, zd - 0.5)); [-0.33, -0.12, 0.12, 0.33].forEach((x) => { k.rohr(SCHWARZ, 0.13, 0.11, 0.12, x * kw, yd + 0.38, zd - 0.52, Math.PI / 2); k.ring(CHROM, 0.13, 0.014, x * kw, yd + 0.38, zd - 0.585); }); }, { metalness: 0.9, roughness: 0.15 }); [-0.33, -0.12, 0.12, 0.33].forEach((x) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.115, 20), new THREE.MeshBasicMaterial({ color: 0xfff6dc, toneMapped: false })); m.name = 'pimpTeil'; m.rotation.y = Math.PI; m.position.set(x * kw, yd + 0.38, zd - 0.587); an(m); }); }
      if (l.dach === 'leiste') { klotz((k) => k.box(SCHWARZ, kw * 0.86, 0.11, 0.1, 0, yd + 0.1, zd - 0.5)); const m = new THREE.Mesh(new THREE.BoxGeometry(kw * 0.84, 0.07, 0.01), new THREE.MeshBasicMaterial({ color: 0xfff6dc, toneMapped: false })); m.name = 'pimpTeil'; m.position.set(0, yd + 0.1, zd - 0.556); an(m); }
      if (l.dach === 'hoerner') klotz((k) => paar((q) => { k.rohr(CHROM, 0.035, 0.05, 0.6, q * 0.3, yd + 0.12, zd + 0.1, Math.PI / 2); k.rohr(CHROM, 0.13, 0.04, 0.26, q * 0.3, yd + 0.12, zd - 0.32, -Math.PI / 2); k.box(SCHWARZ, 0.08, 0.1, 0.1, q * 0.3, yd + 0.04, zd + 0.1); }), { metalness: 1, roughness: 0.1 });
    }
    // ---- Motorrad
    function motoTeile(raeder) {
      const h = raeder.reduce((a, q) => (!a || q.c.z > a.c.z ? q : a), null), v = raeder.reduce((a, q) => (!a || q.c.z < a.c.z ? q : a), null), br = P.teil('reifen', l.reifen), quad = raeder.length > 2;
      if (br) raeder.forEach((q) => { const n = [q.r].concat(q.r.isMesh ? [] : []); n.forEach((o) => { const x0 = o.scale.x, f = q === v && !quad ? 1 + (br.b - 1) * 0.5 : br.b; o.scale.x = x0 * f; zurueck.push(() => { o.scale.x = x0; }); }); });
      if (l.daempfer) { const f = farbeVon('daempfer'); if (v && !quad) klotz((k) => paar((q) => { k.rohr(f, 0.031, 0.031, 0.34, q * 0.092, v.c.y + 0.21, v.c.z + 0.085, -0.4); k.rohr(0xd8dde4, 0.022, 0.022, 0.3, q * 0.092, v.c.y + 0.46, v.c.z + 0.19, -0.4); }), { metalness: 0.7, roughness: 0.25 }, v.halter); if (h) { const m = netz(new THREE.TubeGeometry(new Wendel(0.045, 0.24, 6), 60, 0.009, 6), { color: f, roughness: 0.35 }, env); m.position.set(quad ? 0 : 0.12, h.c.y + 0.26, h.c.z - 0.3); m.rotation.x = -0.35; an(m); klotz((k) => k.rohr(0xc9ced6, 0.018, 0.018, 0.34, quad ? 0 : 0.12, h.c.y + 0.26, h.c.z - 0.3, -0.35), { metalness: 0.8, roughness: 0.2 }); } }
      const zh = V.heck[2], sitz = (z) => { const p = V.strahl([0, 9, z], [0, -1, 0]); return p && p.y > (h ? h.c.y + h.R * 0.6 : 0.4) ? p.y : null; }, yh = sitz(zh - 0.02) || sitz(zh - 0.12) || V.heck[1];
      if (l.auspuff && h) { const f = l.auspuff === 'titan' ? 0x7f8fb8 : CHROM, topf = (x, y, z, r, len, rx) => { klotz((k) => { k.rohr(l.auspuff === 'sport' ? SCHWARZ : f, r, r, len, x, y, z, Math.PI / 2 + rx); k.rohr(f, r * 1.05, r * 1.05, 0.04, x, y - Math.sin(rx) * -len * 0.48, z + Math.cos(rx) * len * 0.48, Math.PI / 2 + rx); k.rohr(0x050505, r * 0.6, r * 0.6, 0.042, x, y + Math.sin(rx) * len * 0.485, z + Math.cos(rx) * len * 0.485, Math.PI / 2 + rx); k.rohr(f, 0.022, 0.022, 0.42, x * 0.8, y - 0.1, z - len * 0.5 - 0.16, Math.PI / 2 + rx * 1.6); }, { metalness: 0.9, roughness: 0.16 }); }; const x = quad ? 0.3 : 0.17; if (l.auspuff === 'doppel') paar((q) => topf(q * x, h.c.y + 0.3, h.c.z - 0.02, 0.05, 0.42, -0.3)); else topf(x, h.c.y + 0.14, h.c.z + 0.02, l.auspuff === 'titan' ? 0.062 : 0.055, 0.46, -0.2); }
      if (l.heck === 'hoecker') klotz((k) => { const lack = P.teil('lack', l.lack), f = lack ? lack.hex : auto.farbe; k.kugel(f, 0.15, 0, yh - 0.02, zh - 0.06, -0.12, 0, 0, 0.85, 0.62, 1.5); k.box(SCHWARZ, 0.16, 0.09, 0.05, 0, yh + 0.05, zh - 0.25, 0.25); }, { roughness: 0.25 });
      if (l.heck === 'koffer') klotz((k) => paar((q) => { const y = h.c.y + h.R * 1.0, x = Math.max(h.hw + 0.13, 0.24); k.box(0x2a2e36, 0.16, 0.3, 0.4, q * x, y, h.c.z + 0.02); k.box(0xc9ced6, 0.165, 0.025, 0.41, q * x, y + 0.09, h.c.z + 0.02); k.box(SCHWARZ, x, 0.03, 0.03, q * x * 0.5, y + 0.1, h.c.z - 0.08); }), { roughness: 0.3 });
      if (l.heck === 'topcase') klotz((k) => { k.box(0x2a2e36, 0.38, 0.24, 0.3, 0, yh + 0.15, zh + 0.02); k.box(0xc4121c, 0.28, 0.035, 0.01, 0, yh + 0.12, zh + 0.172); k.box(0x15171b, 0.22, 0.08, 0.3, 0, yh + 0.01, zh); }, { roughness: 0.3 });
      const lk = U.lenkGruppe || (v && v.halter), zv = v ? v.c.z : B.min.z, lt = mesh.getObjectByName('lenkTeile'), lb = lt ? new THREE.Box3().setFromObject(lt).applyMatrix4(V.inv) : B;
      if (l.front === 'klar' || l.front === 'dunkel') { const g = new THREE.CylinderGeometry(0.2, 0.24, 0.36, 18, 1, true, Math.PI * 0.68, Math.PI * 0.64), m = netz(g, { color: l.front === 'klar' ? 0xcfe6f5 : 0x0c1016, transparent: true, opacity: l.front === 'klar' ? 0.34 : 0.72, side: THREE.DoubleSide, roughness: 0.06, metalness: 0.1, depthWrite: false }, env); const sb = U.scheinwerfer && U.scheinwerfer[0] ? new THREE.Box3().setFromObject(U.scheinwerfer[0]).applyMatrix4(V.inv) : lb; m.position.set(0, sb.max.y + 0.15, sb.min.z + 0.32); m.rotation.x = 0.42; an(m, lk); }
      if (l.front === 'hand') klotz((k) => paar((q) => k.box(P.teil('lack', l.lack) ? P.teil('lack', l.lack).hex : auto.farbe, 0.2, 0.12, 0.03, q * (lb.max.x - 0.12), lb.max.y - 0.07, lb.max.z - 0.17, 0.2, q * -0.35)), { roughness: 0.35 }, lk);
    }
    griff.auspuffKlang = P.auspuffKlang(l);
    const wegAlt = griff.weg; griff.weg = () => { zurueck.reverse().forEach((f) => f()); neuT.forEach((n) => { if (n.parent) n.parent.remove(n); n.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); }); wegAlt(); };
    return griff;
  };
  /** Felge (Achse = x, außen = +x, x = 0 ist die Reifenflanke): Rückwand, Bremsscheibe, Speichen, Rand. */
  function felge(art, Ra, t, env) {
    const hex = t ? t.hex : 0xb9c0c9, r = Ra * 0.68, k = new P.Klotz(), h = new P.Klotz(), D = Math.PI / 2, tief = art === 'tief', f = hex;
    h.rohr(0x0b0c0e, r, r, 0.01, -0.012, 0, 0, 0, 0, D); h.rohr(0x8f969f, r * 0.72, r * 0.72, 0.012, -0.003, 0, 0, 0, 0, D); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; h.rohr(0x3a3f45, 0.006, 0.006, 0.014, -0.002, Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.55, 0, 0, D); }
    k.ring(f, r * 0.97, tief ? 0.018 : 0.013, 0.012, 0, 0, 0, D); if (tief) { k.ring(f, r * 0.9, 0.016, 0.004, 0, 0, 0, D); k.ring(f, r * 0.82, 0.014, -0.001, 0, 0, 0, D); }
    const sp = (a, r0, r1, b, d, x, dreh) => { const m = (r0 + r1) / 2; k.box(f, d, r1 - r0, b, x, Math.cos(a) * m, Math.sin(a) * m, a + (dreh || 0)); }, R1 = tief ? r * 0.8 : r * 0.96;
    if (art === 'fuenf' || tief) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; sp(a, 0.02, R1, r * 0.2, 0.02, 0.014); sp(a, R1 * 0.72, R1, r * 0.3, 0.014, 0.012); }
    if (art === 'doppel') for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; [-1, 1].forEach((q) => sp(a + q * 0.17, 0.03, R1, r * 0.085, 0.02, 0.014)); }
    if (art === 'viel') for (let i = 0; i < 20; i++) sp(i / 20 * 6.283, 0.03, R1, r * 0.045, 0.018, 0.014);
    if (art === 'kreuz') for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; [-1, 1].forEach((q) => { const p0 = [Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3], p1 = [Math.cos(a + q * 0.52) * R1, Math.sin(a + q * 0.52) * R1], dy = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dy, dz); k.box(f, 0.014, L, r * 0.045, 0.012 + q * 0.002, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, Math.atan2(dz, dy)); }); }
    if (art === 'turbine') for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, p0 = [Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2], p1 = [Math.cos(a + 0.42) * R1, Math.sin(a + 0.42) * R1], dy = p1[0] - p0[0], dz = p1[1] - p0[1]; k.box(f, 0.018, Math.hypot(dy, dz), r * 0.13, 0.013, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, Math.atan2(dz, dy)); }
    if (art === 'aero') { k.rohr(f, r * 0.8, r * 0.9, 0.02, 0.012, 0, 0, 0, 0, -D); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; k.box(0x0b0c0e, 0.004, r * 0.26, r * 0.07, 0.0235, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, a); } }
    k.rohr(f, r * 0.2, r * 0.24, 0.026, 0.016, 0, 0, 0, 0, -D); k.rohr(0x15171b, r * 0.1, r * 0.1, 0.006, 0.031, 0, 0, 0, 0, D); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.6; k.rohr(0x3a3f45, 0.008, 0.008, 0.006, 0.03, Math.cos(a) * r * 0.155, Math.sin(a) * r * 0.155, 0, 0, D); }
    return [h.netz({ env, mat: { metalness: 0.6, roughness: 0.4 } }), k.netz({ env, mat: { metalness: t ? t.met : 0.85, roughness: t ? t.rauh : 0.3, envMapIntensity: 1 } })];
  }
})();
