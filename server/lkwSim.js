// ============================================================
// LKW online (22.12.): LKW-Zusatz der Server-Simulation. Nur für LKW-Räume (server/simulation.js: opt.lkw). Der Server rechnet dieselben Module wie LKW.html
// (lkwKern, sattel, ladung) in einem eigenen Kontext; hier hängen nur Zustand je Raum, Nachrichtenfelder und Ergebnis.
//   start.lkw = { bau, auftrag }           Zufallswahl beim Aufbau (Ladehof, Löcher, Schlamm …) – die Browser bauen damit exakt dasselbe
//   zustand.lw[i] = [Hitze %, Kippen ×100, Teile, Knick ×1000, Bits (1 spritzt, 2 am Ladehof, 4 Team arbeitet), Zustand %, Sekunden seit Werkstatt-Ruf (−1 = keine)]  ·  lb = [Bahn-Zeit, Schranke kaputt]  ·  ls = [Zeit je Steinschlag]
//   zustand.lv/lg                          Version und (kurz nach jeder Änderung) Liste der Ladung auf der Straße
//   ich.lk = [hitze, wasser, kipp, kippV, gas, sog, diesel] ungerundet für die Vorhersage
//   Eingabe: k = Wasser gehalten, d = Hupe, f = Werkstatt
// ============================================================
'use strict';
const ART = ['paket', 'stamm', 'milch', 'kies'];
function einbauen(simulation, R, e) {
  const sim = simulation.sim, L = R.LKW, F = L.Fracht, N = L.fracht.netz, rd = R.Netz.rund, nT = simulation.nT; void e;
  sim.netzLkw = true; sim.netzWasser = []; sim.szene = { add() {}, remove() {} };
  sim.fahrzeuge.forEach((f) => { if (f.auto.sonderbau === 'lkw') f.vehicle.lkw = L.Kern.neu(); });
  const W = N.bauen(sim, null, null); N.setzen(null);
  let lv = -1, bis = 0; const hupe = [];
  return {
    vor() { N.setzen(W); }, nach() { N.setzen(null); },
    wasser(nr, an) { sim.netzWasser[nr] = !!an; },
    hupen(nr) { const i = sim.fahrzeuge.findIndex((f) => f.istSpieler && f.spielerNr === nr); if (i < 0 || simulation.tick - (hupe[i] === undefined ? -99 : hupe[i]) < 40) return; hupe[i] = simulation.tick; simulation.ereignisse.push({ an: null, art: 'hupe', nr: i });
      const v = sim.fahrzeuge[i].vehicle, sx = -Math.sin(v.heading), sz = -Math.cos(v.heading); if (sim.tiere && sim.tiere._erschrecken) (sim.tiere.tiere || []).forEach((q) => { try { const s = sim.tiere.slots[q.slot], dx = s.x - v.x, dz = s.z - v.z; if (q.zustand !== 'flieht' && Math.hypot(dx, dz) < 70 && dx * sx + dz * sz > -4) sim.tiere._erschrecken(q, v); } catch (x) { /* egal */ } }); },
    werkstatt(nr) { const i = sim.fahrzeuge.findIndex((f) => f.istSpieler && f.spielerNr === nr); if (i >= 0) L.Werkstatt.ruf(sim, i); },
    zuKI(f) { N.setzen(W); if (f.driver) N.kiBahn(sim, f); N.setzen(null); },
    startInfo: () => ({ bau: W.bau, auftrag: W.auftrag.id }),
    zustand(z) {
      z.lw = sim.fahrzeuge.slice(0, nT).map((f) => { const k = f.vehicle.lkw, r = k && k.fr; return k ? [Math.round(k.hitze * 100), Math.round(k.kipp * 100), r.n, k.anh ? Math.round(k.anh.phi * 1000) : 0, (k.spritzt ? 1 : 0) | (r.imHof ? 2 : 0) | (k.arbeit ? 4 : 0), Math.round(k.heil * 100), Math.round(k.rep * 10) / 10] : 0; });
      if (W.bahn) z.lb = [rd(W.bahn.zeit, 2), W.bahn.kaputt ? 1 : 0, W.bahn.dir]; if (W.steine.length) z.ls = W.steine.map((s) => rd(s.t, 2));
      if (lv !== W.lv) { lv = W.lv; bis = simulation.tick + 60; } z.lv = lv; if (simulation.tick <= bis) z.lg = W.liegt.map((o) => [o.id, ART.indexOf(o.art), rd(o.x, 2), rd(o.z, 2), rd(o.dreh, 2)]);
    },
    ich(i) { const k = sim.fahrzeuge[i].vehicle.lkw; return k ? [k.hitze, k.wasser, k.kipp, k.kippV, k.gas, k.sog, k.fr.diesel, k.heil, k.rep] : null; },
    werten() { return L.Werkstatt.werten(sim); },
    ergebnis(nr, platz) { const f = sim.fahrzeuge[nr], r = f.vehicle.lkw && f.vehicle.lkw.fr, q = L.Werkstatt.werten(sim).find((x) => x.nr === nr); if (!r || !q) return null; const s = Object.assign({ n: r.n, platz, gesammelt: r.gesammelt }, W.stand[nr]); return { n: r.n, p: q.ges, w: [q.pz, q.ph, q.pl], ok: W.auftrag.ok(s) ? 1 : 0, st: W.auftrag.stand ? W.auftrag.stand(s) : '' }; },
    welt: W,
  };
}
module.exports = { einbauen, ART };
