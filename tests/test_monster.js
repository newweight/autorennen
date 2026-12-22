// Monster Show MT1: Arena-Physik (Node, ohne Browser). Aufruf: node tests/test_monster.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['src/config.js', 'src/physics/vehicle.js', 'src/monster/arena.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx, { filename: f });
const R = ctx.Rennspiel, M = R.Monster, A = M.arena, DT = 1 / 60; let ok = 0, fehl = 0;
const pruefe = (b, t, i) => { if (b) { ok++; console.log('OK  ', t, i || ''); } else { fehl++; console.log('FEHL', t, i || ''); } };
const FW = { vMax: 30, beschleunigung: 11, bremsen: 24, rueckwaertsMax: 10, wendigkeit: 2.1, grip: 0.85, masse: 5000, laenge: 5.2, breite: 3.6 };
function fahrt(X, Z, kopf, v0, sek, ein = {}, w = M.neueWelt(1)) {
  const v = new R.Vehicle(FW, { tempoKlasse: null }); v.setzen(A.mx + X, A.mz + Z, kopf); v.vLaengs = v0; v.untergrund = 'strasse';
  const k = w.trucks[0], ev = []; k.gH = k.y = M.hoeheHuegel(v.x, v.z); let yMax = 0, luft = 0, nan = false;
  for (let i = 0; i < sek * 60; i++) {
    M.weltSchritt(w, [v], true, DT);
    v.schritt(DT, k.luft ? { gas: 0, bremse: 0, lenkung: 0 } : { gas: ein.gas === undefined ? 1 : ein.gas, bremse: 0, lenkung: ein.lenkung || 0 });
    M.schritt(w, k, v, ein.trick && k.luft && k.luftT > 0.1 && k.luftT < 0.13 ? { trick: true } : null, DT);
    ev.push(...w.ereignisse); w.ereignisse = []; yMax = Math.max(yMax, k.y); luft = Math.max(luft, k.luftT); if (![v.x, v.z, k.y, k.vy, k.nick, k.feder].every(isFinite)) nan = true;
  }
  return { v, k, w, ev, yMax, luft, nan };
}
const B = Math.PI / 2;
let r = fahrt(-40, -34, 0, 22, 4);
pruefe(r.luft > 0.7 && r.luft < 2.5, 'Rampe links: echter Sprung', `Luft ${r.luft.toFixed(2)} s, Höhe ${r.yMax.toFixed(1)} m`);
r = fahrt(40, 114, 0, 24, 4); pruefe(r.luft > 0.8 && r.luft < 2.8, 'Rampe rechts (Busse): echter Sprung', `Luft ${r.luft.toFixed(2)} s, Höhe ${r.yMax.toFixed(1)} m`);
r = fahrt(-40, -34, 0, 22, 5, { trick: true }); pruefe(r.ev.some((e) => e.art === 'trick'), 'Backflip über die Autos wird gewertet', JSON.stringify(r.ev.find((e) => e.art === 'trick' || e.art === 'verpatzt')));
r = fahrt(-16, 56, 0, 6, 3.5, { gas: 0.3 }); pruefe(r.k.platt >= 1 && r.yMax < 3, 'langsam über ein Auto: platt, kein Riesensprung', `platt ${r.k.platt}, Höhe ${r.yMax.toFixed(2)}, Punkte ${r.k.punkte}`);
r = fahrt(-54, -62.5, -B, 0, 5); pruefe(r.k.platt >= 1, 'aus dem Stand auf ein Auto: man kommt drüber', `platt ${r.k.platt}, x ${(r.v.x - A.mx).toFixed(0)}`);
for (const X of [-0.9, 0, 0.9, 2]) { r = fahrt(-16 + X, 52, 0, 12, 2.5); pruefe(r.k.platt >= 1, `Auto auch bei Versatz ${X} m platt`); }
// Nirgends hängen bleiben: aus dem Stand, alle 8 m, 8 Richtungen, nur Gas → nach 4 s muss der Truck sich bewegt haben (oder an der Wand stehen)
let fest = 0, n = 0, hoch = 0, nan = 0, raus = 0;
for (let X = -100; X <= 100; X += 10) for (let Z = -160; Z <= 160; Z += 10) { if (Math.hypot(X, Math.max(0, Math.abs(Z) - A.halb)) > 100) continue;
  for (let h = 0; h < 8; h++) { n++; r = fahrt(X, Z, h * Math.PI / 4, 0, 4); const s = Math.hypot(r.v.x - A.mx - X, r.v.z - A.mz - Z), d = Math.hypot(r.v.x - A.mx, Math.max(0, Math.abs(r.v.z - A.mz) - A.halb));
    if (s < 6 && d < A.wand - 4) fest++; if (r.yMax > 14) hoch++; if (r.nan) nan++; if (d > A.wand) raus++; } }
pruefe(fest === 0, 'nirgends hängen (Stand, nur Gas)', `${fest}/${n}`); pruefe(hoch === 0, 'kein Flug über 14 m', hoch); pruefe(nan === 0 && raus === 0, 'keine NaN, niemand verlässt die Arena', `${nan}/${raus}`);
{ const w = M.neueWelt(1); w.autos[8].platt = true; w.autos[8].p = 1; for (let i = 0; i < 60 * 14; i++) M.weltSchritt(w, [{ x: A.mx, z: A.mz - 60 }], true, DT); pruefe(!w.autos[8].platt && w.autos[8].fall === 0, 'plattes Auto wird ersetzt');
  for (let i = 0; i < 60 * 170; i++) M.weltSchritt(w, [], true, DT); pruefe(w.vorbei && w.rest === 0, 'Show endet nach 3 Minuten'); }
{ const a = fahrt(-40, -34, 0.02, 20, 8, { lenkung: 0.2 }), b = fahrt(-40, -34, 0.02, 20, 8, { lenkung: 0.2 }); pruefe(a.v.x === b.v.x && a.k.punkte === b.k.punkte, 'deterministisch'); }
console.log(`\n${ok} OK, ${fehl} FEHL`); process.exit(fehl ? 1 : 0);
