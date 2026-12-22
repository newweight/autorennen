// 22.12.2026: Raketenstart vor Schanze/Looping. Ein Mensch, der an der Anlauf-Linie steht und Gas hält, kommt über JEDE Stelle; ohne Gas bleibt er stehen;
// ein Computerfahrer (mensch = false) verhält sich wie vorher. Aufruf: node tests/test_raketenstart.js [--motorrad]
const { Simulation } = require('../server/simulation');
let ok = 0, fehl = 0; const pruefe = (b, t) => { if (b) ok++; else { fehl++; console.log('FEHL', t); } };
const moto = process.argv.includes('--motorrad'); let n = 0;
for (const streckeId of ['wiese', 'wald', 'wueste', 'fantasie', 'dino', 'alpen', 'formel1', 'mega']) for (const tempoKlasse of ['normal', 'schnell']) {
  const s = new Simulation({ einstellungen: { ...(moto ? { moto: true } : {}), streckeId, welt: 'stunt', runden: 9, gegner: 0, schaden: false, tempoKlasse, spass: false, zufall: false }, spieler: [{ fahrer: 'Jonas', auto: moto ? 'crossmaschine' : 'multivan' }], seed: 5, moto });
  const sim = s.sim, R = s.R, f = sim.fahrzeuge.find(x => x.istSpieler), i = sim.fahrzeuge.indexOf(f), v = f.vehicle, st = sim.strecke;
  let gas = 0; sim.input.steuerung = () => ({ gas, bremse: 0, lenkung: 0 });
  for (let k = 0; k < 420; k++) sim.physikSchritt(1 / 60);
  for (const x of R.Anlauf.stellen(st)) for (const modus of ['gas', 'ohne', 'ki']) {
    const p = st.spline.punktBei(x.s - 25);
    v.setzen(p.x, p.z, R.headingAus(p.tx, p.tz)); f.index = st.spline.indexBei(st.spline.wrapS(x.s - 25)); f.nah = null; v.y = st.hoeheAn(v.x, v.z, f.index);
    f.anlauf = R.Anlauf.zustand(); if (f.flug) R.Schanzen.abbrechen(f.flug, v); if (f.looping) { f.looping.aktiv = f.looping.fallen = false; v.imLooping = false; }
    gas = 1; const orig = R.Anlauf.nachSchritt;
    if (modus === 'ki') R.Anlauf.nachSchritt = function (az) { az.mensch = false; return orig.apply(this, arguments); };
    let durch = false, k = 0;
    for (; k < 600 && !durch; k++) {
      if (modus === 'ohne' && f.anlauf.bremst) gas = 0;
      sim.physikSchritt(1 / 60); durch = !!f.nah && st.spline.differenzS(f.nah.s, x.s) > 15 && st.spline.differenzS(f.nah.s, x.s) < 200;
    }
    R.Anlauf.nachSchritt = orig; n++;
    const wo = `${streckeId}/${tempoKlasse} ${x.art} s=${Math.round(x.s)} vMin=${x.vMin.toFixed(0)} vMax=${v.daten.vMax.toFixed(0)}`;
    const schub = x.art === 'looping' && v.daten.vMax < x.vMin * 1.05;     // alter Looping-Schub (langsame Fahrzeuge): kommt immer durch
    if (modus === 'gas') pruefe(durch, `Mensch mit Gas kommt nicht drüber: ${wo}`);
    else if (!schub) pruefe(!durch, `${modus}: sollte wie bisher gehalten werden: ${wo}`);
  }
}
pruefe(n > 0, 'keine Stellen geprüft'); console.log(`${moto ? 'Motorrad' : 'Auto'}: ${n} Fahrten, OK ${ok}, FEHL ${fehl}`); process.exit(fehl ? 1 : 0);
