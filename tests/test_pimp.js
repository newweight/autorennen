// Jonas Werkstatt: Katalog, Speicher, Kaufen, zwei Welten (Node, ohne Browser). Aufruf: node tests/test_pimp.js
const { ladeModule } = require('./lade');
const R = ladeModule(['src/config.js', 'src/ui/garage.js', 'src/pimp/teile.js']), P = R.Pimp; let ok = 0, fehl = 0;
const pruefe = (b, t, i) => { if (b) { ok++; console.log('OK  ', t); } else { fehl++; console.log('FEHL', t, i === undefined ? '' : JSON.stringify(i)); } };
{ const f = []; P.GRUPPEN.forEach(([g]) => { const ids = P.TEILE[g].map((t) => t.id); if (new Set(ids).size !== ids.length) f.push(g); P.TEILE[g].forEach((t) => { if (!t.name || !(t.preis >= 0)) f.push(g + ':' + t.id); }); }); P.LOOKS.forEach((l) => Object.keys(l.l).forEach((g) => { if (l.l[g] && !P.teil(g, l.l[g])) f.push(l.name + ' ' + g); })); pruefe(!f.length, 'Katalog: eindeutig, Preise da, alle Looks gültig', f); }
pruefe(!Object.keys(P.look('Jonas', 'passat', 'frei')).length, 'ohne Speicher: kein Look');
P.setzen('Jonas', 'passat', 'frei', { lack: 'rot', dach: 'krone', quatsch: 1, muster: 'gibtsnicht', nr: 500, t: { motor: 9 } });
{ const l = P.look('Jonas', 'passat', 'frei'); pruefe(l.lack === 'rot' && l.dach === 'krone' && !l.muster && !('quatsch' in l) && !l.nr && l.t.motor === 5, 'Speichern räumt Ungültiges weg', l); }
pruefe(!P.look('Jonas', 'passat', 'verdient').lack && !P.look('Emmy', 'passat', 'frei').lack && !P.look('Jonas', 'multivan', 'frei').lack, 'getrennt nach Welt, Fahrer, Fahrzeug');
P.setzen('Jonas', 'passat', 'verdient', { dach: 'krone' }); pruefe(!P.look('Jonas', 'passat', 'verdient').dach, 'Verdienen: nicht Gekauftes zählt nicht');
{ const a = P.kaufen('Jonas', 'dach', 'krone'); pruefe(!a.ok && a.fehlt === 60, 'ohne Gold kein Kauf', a); const g = P.startgeld('Jonas'); pruefe(g === 60 && P.startgeld('Jonas') === 0 && R.Garage.konto('Jonas') === 60, 'Startgeld genau einmal'); const b = P.kaufen('Jonas', 'dach', 'krone'); pruefe(b.ok && R.Garage.konto('Jonas') === 0 && P.look('Jonas', 'passat', 'verdient').dach === 'krone', 'gekauft, Gold weg, Teil dran'); const c = P.kaufen('Jonas', 'dach', 'krone'); pruefe(c.ok && c.kosten === 0, 'zweimal kaufen kostet nichts'); pruefe(!P.besitzt('Emmy', 'dach', 'krone'), 'gehört nur dem Käufer'); }
{ let s = 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, z = P.zufall(r, (g, id) => P.besitzt('Jonas', g, id)); pruefe(Object.keys(z).every((g) => P.besitzt('Jonas', g, z[g])), 'Zufall nimmt beim Verdienen nur eigene Teile', z); }
console.log(`\n${ok} OK, ${fehl} FEHL`); process.exit(fehl ? 1 : 0);
