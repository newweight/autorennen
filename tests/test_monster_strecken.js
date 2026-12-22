// Monster-Rennen auf den Strecken: Rechenkern (Node). Aufruf: node tests/test_monster_strecken.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['src/config.js', 'src/physics/vehicle.js', 'src/monster/arena.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx, { filename: f });
const R = ctx.Rennspiel, M = R.Monster, DT = 1 / 60; let ok = 0, fehl = 0;
const pruefe = (b, t, i) => { if (b) { ok++; console.log('OK  ', t, i || ''); } else { fehl++; console.log('FEHL', t, i || ''); } };
const ding = (o) => Object.assign({ nr: 0, x: 0, z: -20, kopf: 0, L: 1.5, B: 3.4, H: 2.4, punkte: 80, p: 0, platt: false, zeit: 0, fall: 0 }, o);
function fahrt(autos, huegel, v0, sek) {
  const w = { autos, huegel, zeit: 0, rest: 1, vorbei: false, ereignisse: [], frei: 55, rad: { x: 1.02, z: 1.22 } }, k = M.neuerTruck(0), v = new R.Vehicle({ vMax: 30, beschleunigung: 11, bremsen: 24, rueckwaertsMax: 10, wendigkeit: 2.1, grip: 0.85, masse: 5000, laenge: 4.8, breite: 2.6 }, { tempoKlasse: null });
  v.setzen(0, 0, 0); v.vLaengs = v0; v.untergrund = 'strasse'; let luft = 0, y = 0; const ev = [];
  for (let i = 0; i < sek * 60; i++) { M.weltSchritt(w, [v], false, DT); v.schritt(DT, { gas: 1, bremse: 0, lenkung: 0 }); M.schritt(w, k, v, null, DT); luft = Math.max(luft, k.luftT); y = Math.max(y, k.y); ev.push(...w.ereignisse); w.ereignisse = []; }
  return { v, k, luft, y, ev, weit: -v.z };
}
for (const v0 of [0, 8, 26]) {
  let r = fahrt([ding({ bricht: true })], [], v0, 4); pruefe(r.k.platt === 1 && r.weit > 40, `Kiste zerspringt, hält nicht auf (${v0} m/s)`, r.weit.toFixed(0) + ' m');
  r = fahrt([ding({ L: 1.1, B: 12, H: 0.95, hart: true, hopp: 6.2, punkte: 0 })], [], v0, 4); pruefe(r.weit > 40 && r.ev.some((e) => e.art === 'stamm') && r.k.platt === 0, `Baumstamm: drüber (${v0} m/s)`, `Luft ${r.luft.toFixed(2)} s, Höhe ${r.y.toFixed(1)} m`);
  r = fahrt([ding({ L: 8.4, B: 2, H: 1.9, kopf: Math.PI / 2 })], [], v0, 5); pruefe(r.k.platt === 1 && r.weit > 40, `Bus quer: platt (${v0} m/s)`, r.weit.toFixed(0) + ' m');
}
const r = fahrt([], [{ typ: 'rampe', x: 0, z: -20, kopf: 0, laenge: 11, hinten: 2.5, breite: 7, h: 2.5, weit: 16 }], 24, 4); pruefe(r.luft > 0.8 && r.luft < 1.6, 'Rampe: lang genug für einen Trick', `Luft ${r.luft.toFixed(2)} s`);
console.log(`\n${ok} OK, ${fehl} FEHL`); process.exit(fehl ? 1 : 0);
