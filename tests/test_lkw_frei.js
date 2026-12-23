// Nichts Festes steht auf einer LKW-Strecke (23.12.2026): Ladehof, Zapfsäule, Schilder dürfen kein anderes Straßenstück versperren (Alpen = Acht). node tests/test_lkw_frei.js
const { Simulation } = require('../server/simulation'); let schlecht = 0;
for (const id of ['wiese', 'wald', 'wueste', 'alpen', 'dino']) { let n = 0, zwei = 0, treffer = []; for (let q = 1; q <= 60; q++) { const s = new Simulation({ lkw: true, seed: q, einstellungen: { streckeId: id, gegner: 1 }, spieler: [{ fahrer: 'Jonas', auto: 'lkw-koffer', hilfe: 'aus' }] }), st = s.sim.strecke, W = s.lkw.welt; n++; if (W.hoefe.length === 2) zwei++;
  const pk = []; for (let a = 0; a < st.spline.laenge; a += 1.5) { const p = st.spline.punktBei(a); pk.push([p.x, p.z, st.breiteBei(a) / 2, a]); }
  (st.saeulen || []).filter((k) => ['ladehof', 'zapfsaeule', 'stapler', 'schildmast', 'schranke'].includes(k.art)).forEach((k) => { const h = pk.find((p) => Math.hypot(p[0] - k.x, p[1] - k.z) < p[2] + k.r - 0.05); if (h) treffer.push(k.art + '@' + Math.round(h[3])); }); }
  const ok = !treffer.length && zwei >= n * 0.95; if (!ok) schlecht++; console.log(ok ? 'OK  ' : 'FEHL', id, n + ' Aufbauten, zwei Ladehöfe:', zwei, treffer.slice(0, 6).join(' ')); }
console.log(schlecht ? 'FEHLER ' + schlecht : 'ALLES GUT'); process.exit(schlecht ? 1 : 0);
