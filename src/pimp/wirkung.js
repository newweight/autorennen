// ============================================================
// Tuning mit Wirkung (24.12.2026) für Autos, Rennwagen und Motorräder: Jedes Anbauteil ändert das Fahren – mit Vorteil und meist einem kleinen Nachteil. Farbe, Folie, Licht und Schilder bleiben reine Optik.
//   Werte in Prozent: t Höchsttempo · z Anzug (Beschleunigung) · h Halt in Kurven (grip) · b Bremsen · k Einlenken (wendigkeit)
//   P.W.teil(gruppe, id)   { t, z, … } eines Teils         P.W.summe(look)   alles zusammen, je Wert begrenzt (GRENZE)
//   P.W.anwenden(vehicle, look, anteil)   in die Fahrwerte rechnen (einmal, vor der Schaden-Kopie) – Aufruf in pimp/ui.js beim Aufstellen; Computer-Gegner bekommen einen Anteil, damit es spannend bleibt
//   P.W.zeile(w)           kurze Anzeige für die Kachel    P.W.warum(gruppe, id)   ein Satz, warum das so ist
// Online gelten weiter nur die drei Regler Motor/Reifen/Bremsen (der Server kennt die Teile nicht) – dort sind die Anbauteile Optik.
// ============================================================
(function () {
  const R = window.Rennspiel, P = R && R.Pimp; if (!P || !P.SERIOES || window.LKW === true || window.MONSTER === true) return;
  const MOTO = window.MOTORRAD === true, W = (P.W = {});
  W.NAMEN = [['t', '🏁', 'Tempo'], ['z', '🚀', 'Anzug'], ['h', '🧲', 'Halt'], ['b', '🛑', 'Bremsen'], ['k', '↪️', 'Einlenken']];
  W.GRENZE = { t: [-12, 14], z: [-10, 30], h: [-8, 30], b: [-5, 30], k: [-10, 20] };
  // Neue, wirklich große Teile (Bau: serioes.js)
  const T = (id, emo, name, preis, z) => Object.assign({ id, nr: 0, name, preis, emo }, z);
  if (MOTO) { P.TEILE.reifen.push(T('b4', '🛞', 'Renn-Slicks', 90, { b: 1.6 })); P.TEILE.front.push(T('winglets', '🪽', 'Renn-Winglets', 70)); }
  else { P.TEILE.reifen.push(T('b4', '🛞', 'Renn-Slicks', 90, { b: 1.62 })); P.TEILE.front.push(T('gross', '🦈', 'Riesen-Splitter', 80)); P.TEILE.seite.push(T('breit', '🧱', 'Breitbau', 90)); P.TEILE.heck.push(T('riese', '🛫', 'Riesen-Rennflügel', 110)); }
  const gleich = (ids, w, s) => { const o = {}; ids.forEach((id) => { o[id] = [w, s]; }); return o; }, FAR = ['rot', 'gelb', 'blau', 'gruen', 'schwarz', 'gold'];
  const TAB = MOTO ? {
    reifen: { b1: [{ h: 3 }, 'Etwas mehr Gummi auf der Straße.'], b2: [{ h: 6, t: -1 }, 'Mehr Gummi hält besser, rollt aber schwerer.'], b3: [{ h: 9, t: -2, k: -1 }, 'Viel Halt in Schräglage. Dafür etwas träger.'], b4: [{ h: 14, b: 5, t: -3 }, 'Klebt wie Kaugummi! Dafür etwas weniger Tempo.'] },
    daempfer: gleich(FAR, { h: 3, k: 5, b: 3 }, 'Das Rad bleibt am Boden: Das Motorrad lenkt genauer ein.'),
    heck: { hoecker: [{ t: 3 }, 'Schlank im Wind.'], koffer: [{ t: -3, z: -3 }, 'Platz für Brote, aber schwer und breit im Wind.'], topcase: [{ t: -2, z: -1 }, 'Da passt der Helm rein. Bremst ein wenig im Wind.'] },
    front: { klar: [{ t: 3 }, 'Der Wind geht über den Kopf. Schneller auf der Geraden.'], dunkel: [{ t: 3 }, 'Der Wind geht über den Kopf. Schneller auf der Geraden.'], hand: [{ k: 2 }, 'Warme Finger lenken besser.'], winglets: [{ h: 6, z: 5, t: -2 }, 'Kleine Flügel drücken das Vorderrad auf die Straße.'] },
    auspuff: { sport: [{ z: 3 }, 'Der Motor atmet freier.'], titan: [{ z: 7, t: 2 }, 'Leicht und laut: volle Rennleistung.'], doppel: [{ z: 5 }, 'Zwei Rohre, mehr Dampf.'] },
    spass: { krone: [{}, 'Macht nicht schneller, aber königlich.'], ente: [{}, 'Quietscht vor Freude. Sonst nichts.'] },
  } : {
    rad: { fuenf: [{ z: 1 }, 'Leichter als die Serienfelge.'], doppel: [{ z: 1 }, 'Leichter als die Serienfelge.'], viel: [{ z: 2 }, 'Viele dünne Speichen: schön leicht.'], kreuz: [{ z: 2 }, 'Leicht wie im Rennsport früher.'], turbine: [{ b: 4 }, 'Schaufelt Luft auf die Bremse.'], tief: [{ h: 2, z: -1 }, 'Breiter Stand, etwas schwerer.'], aero: [{ t: 2 }, 'Glatte Scheibe: weniger Wirbel.'] },
    reifen: { b1: [{ h: 3 }, 'Etwas mehr Gummi auf der Straße.'], b2: [{ h: 6, t: -1 }, 'Mehr Gummi hält besser, rollt aber schwerer.'], b3: [{ h: 9, b: 2, t: -2 }, 'Viel Halt, etwas weniger Tempo.'], b4: [{ h: 14, b: 6, t: -3 }, 'Kleben wie Kaugummi! Dafür etwas weniger Tempo.'] },
    bremse: gleich(FAR, { b: 8 }, 'Große Sättel beißen kräftiger zu. Du kannst später bremsen.'),
    tiefer: { t2: [{ h: 2, k: 1 }, 'Der Schwerpunkt sinkt: weniger Wanken.'], t4: [{ h: 4, k: 2 }, 'Liegt flach wie ein Brett.'], t6: [{ h: 6, k: 3, z: -1 }, 'Ganz tief: klebt in der Kurve.'], h5: [{ h: -2, z: 3 }, 'Hoch wie ein Rallye-Auto: gut beim Losfahren, wankt mehr.'] },
    daempfer: gleich(FAR, { h: 3, k: 4 }, 'Der Reifen bleibt am Boden: Das Auto lenkt genauer ein.'),
    grill: { waben: [{ z: 1 }, 'Mehr Luft für den Motor.'], sport: [{ z: 1 }, 'Mehr Luft für den Motor.'], chrom: [{}, 'Glänzt nur. Aber wie!'], carbon: [{ z: 2 }, 'Leicht und luftig.'], kuehler: [{ z: 5, t: -1 }, 'Kalte Luft macht den Motor stark. Bremst etwas im Wind.'] },
    front: { lippe: [{ h: 2 }, 'Drückt die Vorderräder leicht an.'], carbon: [{ h: 4, k: 2, t: -1 }, 'Drückt vorne an: lenkt besser ein.'], rot: [{ h: 4, k: 2, t: -1 }, 'Drückt vorne an: lenkt besser ein.'], gross: [{ h: 7, k: 4, t: -2 }, 'Wie ein Schneeschieber für Luft: ganz viel Druck vorne.'] },
    seite: { schwarz: [{ t: 1 }, 'Leitet die Luft am Auto vorbei.'], carbon: [{ t: 2 }, 'Leitet die Luft am Auto vorbei und ist leicht.'], rot: [{ t: 1 }, 'Leitet die Luft am Auto vorbei.'], breit: [{ h: 6, k: 2, t: -2 }, 'Breite Kotflügel, breiter Stand: kippt nicht, klebt.'] },
    heck: { lippe: [{ t: 1, h: 1 }, 'Kleine Kante, weniger Wirbel.'], buerzel: [{ h: 3 }, 'Drückt das Heck sanft an.'], spoiler: [{ h: 6, t: -1 }, 'Der Wind drückt das Heck auf die Straße.'], fluegel: [{ h: 10, b: 3, t: -3 }, 'Viel Druck von oben: schnelle Kurven! Bremst etwas auf der Geraden.'], riese: [{ h: 15, b: 6, t: -5 }, 'So groß wie ein Bügelbrett! Kurven wie auf Schienen, dafür weniger Tempo.'] },
    auspuff: { sport: [{ z: 3 }, 'Der Motor atmet freier.'], vier: [{ z: 4 }, 'Vier Rohre, mehr Dampf.'], mitte: [{ z: 4 }, 'Kurzer Weg, mehr Dampf.'], titan: [{ z: 7, t: 2 }, 'Leicht und laut: volle Rennleistung.'], seite: [{ z: 6 }, 'Ganz kurzer Weg: schiebt sofort.'] },
    dach: { hutze: [{ z: 4, t: -1 }, 'Schaufelt kalte Luft in den Motor.'], leiste: [{}, 'Macht hell, nicht schnell.'], traeger: [{ t: -1 }, 'Pfeift im Wind.'], box: [{ t: -3, z: -2 }, 'Voll mit Koffern: schwer und dick im Wind.'] },
    spass: { duese: [{ z: 10, t: 4, h: -5 }, 'WUUUSCH! Schiebt gewaltig, aber das Heck wird rutschig.'], krone: [{}, 'Macht nicht schneller, aber königlich.'], ente: [{}, 'Quietscht vor Freude. Sonst nichts.'] },
  };
  const OPTIK = 'Nur fürs Auge.'; W.TAB = TAB;
  W.teil = (g, id) => (TAB[g] && TAB[g][id] ? TAB[g][id][0] : null);
  W.warum = (g, id) => (TAB[g] && TAB[g][id] ? TAB[g][id][1] : OPTIK);
  /** Beim Formel-Renner gibt es nur, was man an ihm auch sieht. */
  W.FORMEL_AUS = ['rad', 'felge', 'bremse', 'daempfer', 'grill', 'seite', 'dach', 'scheiben'];
  W.summe = function (l, auto) {
    const s = { t: 0, z: 0, h: 0, b: 0, k: 0 }, formel = auto && auto.karosserie === 'formel', offen = auto && auto.karosserie === 'cabrio'; if (!l) return s;
    Object.keys(TAB).forEach((g) => { if (formel && W.FORMEL_AUS.includes(g) || offen && g === 'dach') return; const w = W.teil(g, l[g]); if (w) Object.keys(w).forEach((k) => { s[k] += w[k]; }); });
    Object.keys(s).forEach((k) => { s[k] = Math.max(W.GRENZE[k][0], Math.min(W.GRENZE[k][1], s[k])); }); return s;
  };
  W.leer = (s) => !s || !Object.keys(s).some((k) => s[k]);
  W.anwenden = function (v, s, anteil) {
    if (W.leer(s) || !v || !v.daten || v._teile) return false; const d = v.daten, a = anteil === undefined ? 1 : anteil, f = (k) => 1 + s[k] * a / 100;
    d.vMax *= f('t'); d.beschleunigung *= f('z'); d.grip *= 1 + s.h * a * 0.004; d.halt = f('h'); d.bremsen *= f('b'); d.wendigkeit *= f('k'); v._teile = s; return true;
  };
  const zahl = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
  W.zeile = (w) => (!w ? '' : W.leer(w) ? '<small class="wk-w">nur Optik</small>' : '<small class="wk-w">' + W.NAMEN.filter(([k]) => w[k]).map(([k, e, n]) => `<em class="${w[k] > 0 ? 'gut' : 'schlecht'}">${n === 'Einlenken' ? 'Lenken' : n} ${zahl(w[k])}</em>`).join('') + '</small>');
  W.satz = (g, id) => { const w = W.teil(g, id), t = W.warum(g, id); return `<b>${t}</b> ` + (W.leer(w) ? '' : W.NAMEN.filter(([k]) => w[k]).map(([k, e, n]) => `<em class="${w[k] > 0 ? 'gut' : 'schlecht'}">${e} ${n} ${zahl(w[k])} %</em>`).join(' ')); };
  /** Fahrwerte-Tafel: Serie (grau) gegen jetzt; f = Faktoren der drei Regler (Motor, Reifen, Bremsen). */
  W.tafel = function (auto, look, stufen) {
    const s = W.summe(look, auto), S = R.SpassTuning, f = (S && S.faktoren && S.faktoren(stufen)) || {}, F = { t: f.vMax || 1, z: f.beschleunigung || 1, h: f.grip || 1, b: f.bremsen || 1, k: 1 };
    return '<div class="wk-tafel">' + W.NAMEN.map(([k, e, n]) => { const p = Math.round((F[k] * (1 + s[k] / 100) - 1) * 100), b = Math.max(4, Math.min(100, 50 + p)); return `<div title="${n}: im Vergleich zum Auto ab Werk"><span>${e} ${n}</span><i><u style="width:${b}%" class="${p < 0 ? 'schlecht' : 'gut'}"></u><s></s></i><b class="${p > 0 ? 'gut' : p < 0 ? 'schlecht' : ''}">${p ? zahl(p) + ' %' : 'Serie'}</b></div>`; }).join('') + '</div>';
  };
  W.CSS = '#werk .wk-raster:has(.wk-w) .wk-t{min-height:7em}.wk-raster:has(.wk-w){grid-template-columns:repeat(auto-fill,minmax(7em,1fr))}.wk-w{display:flex;flex-wrap:wrap;justify-content:center;gap:.05em .5em;font-size:1em;line-height:1.2;color:#c4cbe6}.wk-w em{font-style:normal;white-space:nowrap}#werk .gut{color:#7dff9a}#werk .schlecht{color:#ffab91}#werk button.an .gut{color:#d9ffe2}#werk button.an .schlecht{color:#ffe0d6}.wk-satz{font-size:.86em;line-height:1.3;background:#1f2646;border-radius:.7em;padding:.45em .65em;font-weight:700}.wk-satz em{font-style:normal;white-space:nowrap}' +
    '.wk-tafel{background:#1f2646;border-radius:.7em;padding:.4em .65em;font-size:.84em;display:grid;gap:.16em}.wk-tafel>div{display:grid;grid-template-columns:7em 1fr 3.9em;align-items:center;gap:.5em}.wk-tafel span{white-space:nowrap}.wk-tafel i{position:relative;height:.62em;border-radius:.31em;background:#39415f;overflow:hidden}.wk-tafel u{position:absolute;left:0;top:0;bottom:0;border-radius:.31em;background:#3ddc6a;transition:width .25s}.wk-tafel u.schlecht{background:#ff8a5c}.wk-tafel s{position:absolute;left:50%;top:0;bottom:0;width:.14em;background:#fff}.wk-tafel b{text-align:right;white-space:nowrap}';
})();
