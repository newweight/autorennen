// Jonas LKW-Rennen (L1): Rechenkern (Node, ohne Browser). Aufruf: node tests/test_lkw.js
const { ladeModule } = require('./lade');
const R = ladeModule(['src/config.js', 'src/physics/vehicle.js', 'src/truck/lkwKern.js']), K = R.LKW.Kern, DT = 1 / 60; let ok = 0, fehl = 0;
const pruefe = (b, t, i) => { if (b) { ok++; console.log('OK  ', t, i === undefined ? '' : JSON.stringify(i)); } else { fehl++; console.log('FEHL', t, i === undefined ? '' : JSON.stringify(i)); } };
const auto = () => { const v = new R.Vehicle({}, { tempoKlasse: null }); v.setzen(0, 0, 0); return v; }, ein = { gas: 1, bremse: 0, lenkung: 0.3 };
const a = auto(); for (let i = 0; i < 300; i++) a.schritt(DT, ein);
R.LKW.einhaengen(); R.LKW.einhaengen();
const b = auto(); for (let i = 0; i < 300; i++) b.schritt(DT, ein); pruefe(a.x === b.x && a.z === b.z && a.vLaengs === b.vLaengs, 'Autos ohne LKW-Zustand fahren bitgleich');
const lkw = (t) => { const v = new R.Vehicle(Object.assign({}, R.LKW.FAHRWERTE, t ? R.LKW.WAGEN.find((w) => w.id === t).f : {}), { tempoKlasse: null }); v.setzen(0, 0, 0); v.untergrund = 'strasse'; v.lkw = K.neu(); return v; };
const fahr = (v, sek, e, st) => { for (let i = 0; i < sek * 60; i++) { v.lkw.steigung = st || 0; v.schritt(DT, Object.assign({ gas: 0, bremse: 0, lenkung: 0 }, e)); } return v; };
const weg = (v) => { const z = v.z; let n = 0; while (v.vLaengs > 8 && n++ < 3000) v.schritt(DT, { gas: 0, bremse: 1, lenkung: 0 }); return Math.abs(v.z - z); };
{ const v = lkw(); v.vLaengs = 40; const kalt = weg(v), h = v.lkw.hitze, w = lkw(); w.vLaengs = 40; w.lkw.hitze = 1; const heiss = weg(w); pruefe(h > 0.4 && h < 0.85, 'eine Vollbremsung macht die Bremse warm', +h.toFixed(2)); pruefe(heiss > kalt * 1.35, 'heiße Bremse: Bremsweg deutlich länger', [Math.round(kalt), Math.round(heiss)]); }
{ const v = lkw(); v.lkw.hitze = 0.9; v.lkw.taste = true; fahr(v, 1.5, {}); pruefe(v.lkw.hitze < 0.35 && v.lkw.wasser < 0.85, 'Wasser kühlt und wird weniger', [v.lkw.hitze, v.lkw.wasser]); v.lkw.wasser = 0; v.lkw.hitze = 0.9; fahr(v, 1, {}); pruefe(v.lkw.hitze > 0.85, 'leerer Tank kühlt nicht'); K.runde(v.lkw); pruefe(v.lkw.wasser === K.W.wasserRunde, 'neue Runde füllt Wasser auf'); }
{ const e = fahr(lkw(), 30, { gas: 1 }).vLaengs, h = fahr(lkw(), 30, { gas: 1 }, 0.1).vLaengs, r = fahr(lkw(), 30, { gas: 1 }, -0.1).vLaengs, s = fahr(lkw(), 6, { gas: 1 }, 0.2).vLaengs; pruefe(h < e && e < r, 'bergauf langsamer, bergab schneller', [h, e, r].map((x) => Math.round(x * 3.6))); pruefe(s > 4, 'steilster Berg: kommt immer hoch', +s.toFixed(1)); }
{ const v = lkw(); v.vLaengs = 38; let mk = 0, ev = null; for (let i = 0; i < 120; i++) { v.schritt(DT, { gas: 1, bremse: 0, lenkung: 1 }); mk = Math.max(mk, Math.abs(v.lkw.kipp)); ev = ev || v.lkw.ereignis; } pruefe(mk > 1 && mk <= 1.6 && ev === 'kippt', 'zu schnell in die Kurve: Räder heben ab', +mk.toFixed(2)); fahr(v, 3, { gas: 0.3 }); pruefe(Math.abs(v.lkw.kipp) < 0.1, 'fällt wieder auf die Räder'); }
{ const v = lkw(), w = lkw(); v.vLaengs = w.vLaengs = 30; w.z = -14; pruefe(K.sog(v, [v, w]) > 0.9 && K.sog(w, [v, w]) === 0, 'Windschatten nur für den Hinteren'); w.x = 6; pruefe(K.sog(v, [v, w]) === 0, 'daneben kein Windschatten'); }
{ const f = R.LKW.WAGEN.map((t) => fahr(lkw(t.id), 40, { gas: 1 }).vLaengs * 3.6); pruefe(f.every((x) => x > 145 && x < 175), 'alle vier LKW kommen auf Tempo', f.map(Math.round)); const v = lkw(), d = v.daten.vMax; fahr(v, 5, { gas: 1 }, -0.1); pruefe(v.daten.vMax === d, 'Fahrwerte bleiben unverändert'); }
console.log(`\n${ok} OK, ${fehl} FEHL`); process.exit(fehl ? 1 : 0);
