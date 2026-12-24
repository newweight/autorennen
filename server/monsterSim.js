// ============================================================
// Monster Show online (22.12.): Jonas Stadion für bis zu 6 Trucks. Zusatz der Server-Simulation nur für Monster-Räume (opt.monster).
// Der Server rechnet dieselben Module wie Monster.html (arena.js, gefahr.js). Nachrichtenfelder:
//   zustand.mw = { z Zeit, r Rest, v vorbei, t: [je Truck], a "0100…" platte Autos, ap [[nr, p, fall]], d [leben, kopf, t, tot, feuer, warn, zuck], b [[x, z, t, nr]], k "11110" Kisten da, lf [[Transporter zone, ph, t, n, wartet]], [[Hubschrauber nr, t, Winkel]]], au [Aufgabe, Rest, Stand, fertig], ln [[nr, x, z, kopf, heli, her x, her z]] gelieferte Autos }
//     Truck: [nick, wank, Trick (0 keiner, 1 back, 2 vor, 3 rolleL, 4 rolleR), Trick-Zeit, Punkte, platt, Combo, Combo-Rest, Kraft, Leben, Bits (1 Luft, 2 raus, 4 K. o., 8 in der Grube, 16 K. o. in der Grube, 32 Feuer, 64 im Netz, 128 rutscht), kippe, schild, schutz, brennt, kam, siege]
//   ich.mk = [y, vy, gH, gA, luft, luftT, nick, wank, Trick, Trick-Zeit, tricks, feder, federV, Trick-Wunsch offen] ungerundet · ich.so = 1, solange der Truck nicht fahren kann
//   Ereignis { art: 'mon', l: [Ereignisse der Show] } · Eingabe k = Trick getippt · Ergebnis zeilen[].mon = [Punkte, platt, K. o. verteilt, Leben, raus]
// ============================================================
'use strict';
const TRICK = ['', 'back', 'vor', 'rolleL', 'rolleR'];
function einbauen(simulation, R, seed) {
  const sim = simulation.sim, M = R.Monster, A = M.arena, GS = M.gefahrSchritt, st = sim.strecke, nT = simulation.nT, P = simulation.eingaben.length, rd = (x, n) => R.Netz.rund(x, n);
  st.saeulen = []; st.pflanzenKollider = []; st.abseitsGewicht = undefined; const abfrage = st.abfrage.bind(st); st.abfrage = (x, z) => { const n = abfrage(x, z, -1); n.untergrund = 'strasse'; return n; }; st.hoeheAn = () => 0; st.bodenHoehe = undefined;
  const w = (sim.monsterShow = GS.vorbereiten(M.neueWelt(nT), P, 1 + (seed % 1000000))); sim.monsterTrick = []; sim.monsterRoh = (nr) => simulation.eingaben[nr] || { gas: 0, lenkung: 0 };
  sim.fahrzeuge.forEach((f, i) => { const s = A.start[i] || [i * 9 - 9, 56, 0]; f.vehicle.setzen(A.mx + s[0], A.mz + s[1], s[2]); f.vehicle.y = 0; f.index = -1; f.nah = null; ki(i); });
  function ki(i) { const f = sim.fahrzeuge[i], k = w.trucks[i]; if (k && k.ki && f.driver) f.driver.steuerung = (dt) => GS.kiSteuern(w, k, f.vehicle, dt || 1 / 60); }
  sim.input = { steuerung: (nr) => { const i = sim.fahrzeuge.findIndex((f) => f.istSpieler && f.spielerNr === nr), k = w.trucks[i], s = simulation.eingaben[nr]; return k && s ? GS.steuer(w, k, s) : { gas: 0, bremse: 0, lenkung: 0 }; } };
  // 24.12.: Waffen – jeder Spieler darf jede Waffe alle WPAUSE Sekunden benutzen (online gibt es keinen Kraft-Balken)
  const WA = M.waffen, WPAUSE = 7, WNAME = ['', 'feuer', 'netz', 'oel']; sim._waff = WA.start(sim); let oelAlt = '';
  sim.rennen.runden = 999; let schluss = 0, lv = -1; const alt = {}, neu = {};
  return {
    waffe(nr, n) { const k = w.trucks[nr]; if (!k || k.ki || k.ko || k.raus || k.sturz || w.vorbei || !(sim.rennen && sim.rennen.gasErlaubt) || (k.sperreW[n] || 0) > w.zeit) return; if (WA.tun[WNAME[n]](sim, nr)) k.sperreW[n] = w.zeit + WPAUSE; },
    trick(nr, an) { if (an) sim.monsterTrick[nr] = true; },
    nach(dt) {
      simulation.ereignisse = simulation.ereignisse.filter((e) => e.art !== 'runde' && !(e.art === 'meldung' && /Startboost|Runde/.test(e.text || '')));
      if (w.ereignisse.length) { simulation.ereignisse.push({ an: null, art: 'mon', l: w.ereignisse.map((e) => { const q = {}; Object.keys(e).forEach((n) => { q[n] = typeof e[n] === 'number' ? rd(e[n], 2) : e[n]; }); return q; }) }); w.ereignisse = []; }
      if (w.vorbei) { schluss += dt; if (schluss > 4.6) simulation.fertig = true; }
    },
    zuKI(i) { const k = w.trucks[i]; if (!k) return; k.ki = { plan: null, t: 0, steh: 0, rueck: 0 }; w.weg = (w.weg || 0) + 1; ki(i); const da = w.trucks.filter((q, j) => j < P && !q.ki && !q.raus); if (P > 1 && da.length <= 1 && P - w.weg <= 1 && nT <= P) w.rest = Math.min(w.rest, 5); },
    zustand(z) {
      w.trucks.forEach((k, i) => { if (k.luft && k.y > 2.4) z.a[i][6] |= 32; }); const d = w.gef.dino;
      z.mw = { z: rd(w.zeit, 2), r: rd(w.rest, 2), v: w.vorbei ? 1 : 0, a: w.autos.map((a) => (a.weg ? 2 : a.platt ? 1 : 0)).join(''), ap: w.autos.filter((a) => (a.p > 0 && !a.platt) || (a.fall > 0 && !a.weg)).map((a) => [a.nr, rd(a.p, 2), rd(a.fall, 2)]), d: [d.leben, rd(d.kopf, 3), rd(d.t, 2), rd(d.tot, 1), d.feuer ? 1 : 0, d.warn ? 1 : 0, rd(d.zuck, 2)], b: w.gef.bomben.map((b) => [rd(b.x, 1), rd(b.z, 1), rd(b.t, 2), b.nr]), k: w.gef.kisten.map((q) => (q <= 0 ? 1 : 0)).join(''),
        lf: [w.lief.lkw.map((q) => [q.zone, q.ph, rd(q.t, 2), q.n, q.warte > 0 ? 1 : 0]), w.lief.heli.map((q) => [q.nr, rd(q.t, 2), rd(q.w, 2)])], au: [w.auf.i, rd(w.auf.rest, 1), w.auf.stand.slice(), w.auf.fertig.map((x) => (x ? 1 : 0))],
        t: w.trucks.map((k) => [rd(k.nick, 3), rd(k.wank, 3), k.trick ? TRICK.indexOf(k.trick.art) : 0, k.trick ? rd(k.trick.t, 2) : 0, k.punkte, k.platt, k.combo, rd(k.comboT, 1), Math.round(k.kraft), k.leben, (k.luft ? 1 : 0) | (k.raus ? 2 : 0) | (k.ko ? 4 : 0) | (k.sturz ? 8 : 0) | (k.ko && k.ko.grube ? 16 : 0) | (k.feuerT > 0 ? 32 : 0) | (k.netz > 0 ? 64 : 0) | (k.rutsch ? 128 : 0), rd(k.kippe, 2), rd(k.schild || 0, 1), rd(k.schutz, 1), rd(k.brennt, 1), rd(k.kam || 0, 2), k.siege]) };
      const S = sim._waff; if (S.netze.length) z.mw.wn = S.netze.map((n) => [rd(n.x, 1), rd(n.z, 1), rd(n.h, 2), rd(n.t, 2)]); const os = S.oel.map((o) => Math.round(o.x * 10) + ',' + Math.round(o.z * 10)).join(';'); if (os !== oelAlt || simulation.tick % 120 < 4) { oelAlt = os; z.mw.ol = S.oel.map((o) => [rd(o.x, 1), rd(o.z, 1), rd(o.t, 1), rd(o.d, 1)]); }      // fliegende Netze; Öl nur bei Änderung und alle 2 s
      // Lage gelieferter Autos: kurz nach jeder Lieferung und alle 5 s
      if (lv !== w.lv) { lv = w.lv; w.autos.forEach((a) => { if (!a.lager || a.weg || a.typ === 'transport') return; const s = a.x + '/' + a.z; if (alt[a.nr] !== s) { alt[a.nr] = s; neu[a.nr] = simulation.tick + 45; } }); } const alle = simulation.tick % 300 < 4;
      const ln = w.autos.filter((a) => a.lager && !a.weg && a.typ !== 'transport' && (alle || neu[a.nr] >= simulation.tick)); if (ln.length) z.mw.ln = ln.map((a) => [a.nr, rd(a.x, 1), rd(a.z, 1), rd(a.kopf, 2), a.art === 'heli' ? 1 : 0].concat(a.her && a.fall > 0 ? [rd(a.her[0], 1), rd(a.her[1], 1)] : []));
    },
    ich(i, erg) { const k = w.trucks[i]; if (k.sturz || k.ko || k.raus || k.rutsch || k.netz > 0) erg.so = 1; erg.mk = [k.y, k.vy, k.gH, k.gA, k.luft ? 1 : 0, k.luftT, k.nick, k.wank, k.trick ? TRICK.indexOf(k.trick.art) : 0, k.trick ? k.trick.t : 0, k.tricks, k.feder, k.federV, sim.monsterTrick[sim.fahrzeuge[i].spielerNr] ? 1 : 0]; },
    ergebnis(erg) { erg.zeilen.forEach((q) => { const k = w.trucks[q.nr]; q.mon = [k.punkte, k.platt, k.siege, k.leben, k.raus ? 1 : 0, k.aufgaben || 0]; }); erg.zeilen.sort((a, b) => a.mon[4] - b.mon[4] || b.mon[0] - a.mon[0]); erg.zeilen.forEach((q, i) => { q.platz = i + 1; }); return erg; },
    welt: w,
  };
}
module.exports = { einbauen, TRICK };
