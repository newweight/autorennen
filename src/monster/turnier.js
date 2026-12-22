// ============================================================
// Monster Show: Spielarten im Jonas Stadion – Show (wie bisher) · Turnier (3 Runden, Finale gegen den Riesen-Robo-Dino) · Duell (zu zweit, ohne Computer, wer zuletzt noch Leben hat).
//   Läuft nach monsterStart.js; alles Umhüllungen. Menü: Zeile „Spielart“, Taste B.
// ============================================================
(function () {
  const R = window.Rennspiel; if (window.MONSTER !== true || !R || !R.Monster || !R.Monster.ui) return;
  const M = R.Monster, P = R.Spiel.prototype, MP = R.Menue.prototype, ARENA = M.arena.id, NAME = { show: '🎪 Show', turnier: '🏆 Turnier', duell: '🥊 Duell' };
  M.art = 'show'; try { const w = localStorage.getItem('monster.art'); if (NAME[w]) M.art = w; } catch (e) { /* egal */ }
  const T = (M.turnier = { stufe: 0 }), STUFEN = [{ name: 'Runde 1', text: 'Werde Erster oder Zweiter!' }, { name: 'Runde 2', text: 'Die Gegner sind jetzt stärker. Werde Erster oder Zweiter!' }, { name: 'FINALE', text: 'Besiege den Riesen-Robo-Dino! Ramm ihn 10-mal!' }];
  T.STUFEN = STUFEN; const aktiv = () => M.wahl === ARENA && M.art !== 'show';
  M.gegner = (modus) => (M.wahl !== ARENA || M.art === 'show' ? (modus === 'zwei' ? 2 : 3) : M.art === 'duell' ? 0 : T.stufe === 2 ? 1 : modus === 'zwei' ? 2 : 3);
  const start = P.rennenStarten;
  P.rennenStarten = function (einst, opt) {
    if (M.wahl === ARENA && M.art === 'duell') einst = Object.assign({}, einst || {}, { modus: 'zwei' });
    const r = start.call(this, einst, opt), w = M.show; T.karte = false; if (!w || !aktiv()) return r;
    if (M.art === 'turnier') { const s = STUFEN[T.stufe]; if (T.stufe === 1) w.trucks.slice(w.menschen).forEach((k) => { k.leben = 3; k.kraft = 100; }); if (T.stufe === 2) { w.gef.dino.leben = 10; w.boss = true; } this.kameras.forEach((_, i) => M.ui.blase(i, '🏆 ' + s.name + ': ' + s.text, 1)); }
    else this.kameras.forEach((_, i) => M.ui.blase(i, '🥊 Duell! Schubs ' + this.einstellungen.fahrer[1 - i] + ' in die Lava!', 1));
    return r;
  };
  const schritt = P.physikSchritt;
  P.physikSchritt = function (dt) { const r = schritt.call(this, dt), w = M.show; if (w && w.boss && !w.vorbei && w.gef.dino.tot > 0) { w.vorbei = true; w.grund = 'boss'; w.ereignisse.push({ art: 'ende' }); } return r; };

  // ---------- Ergebniskarte erweitern ----------
  const zeichnen = P.zeichnen;
  P.zeichnen = function () {
    const r = zeichnen.apply(this, arguments), k = !T.karte && aktiv() && document.getElementById('mo-karte'), w = M.show; if (!k || !w) return r; T.karte = true;
    const h = k.querySelector('h1'), b = k.querySelector('[data-m="nochmal"]'), p = document.createElement('p'), liste = w.trucks.map((q, i) => ({ q, i })).sort((x, y) => (x.q.raus - y.q.raus) || y.q.punkte - x.q.punkte), n = this.einstellungen.fahrer;
    if (M.art === 'duell') { const g = liste[0].i; h.textContent = '🥊 ' + n[g] + ' gewinnt das Duell!'; T.duelle = T.duelle || {}; T.duelle[n[g]] = (T.duelle[n[g]] || 0) + 1; p.textContent = 'Stand heute: ' + n[0] + ' ' + (T.duelle[n[0]] || 0) + ' : ' + (T.duelle[n[1]] || 0) + ' ' + n[1]; b.textContent = 'Revanche! (Enter)'; }
    else {
      const gut = T.stufe === 2 ? w.grund === 'boss' : liste.slice(0, 2).some((x) => x.i < w.menschen && !x.q.raus);
      if (gut && T.stufe === 2) { h.textContent = '🏆 TURNIERSIEG! Der Riesen-Dino ist besiegt!'; p.textContent = 'Turnierpokal +60 🪙'; if (R.Garage) for (let i = 0; i < w.menschen; i++) try { R.Garage.gutschreiben(n[i], 60); } catch (e) { /* egal */ } T.stufe = 0; b.textContent = 'Neues Turnier (Enter)'; }
      else if (gut) { T.stufe++; h.textContent = '✅ Weiter im Turnier!'; p.textContent = 'Als Nächstes: ' + STUFEN[T.stufe].name + ' – ' + STUFEN[T.stufe].text; b.textContent = (T.stufe === 2 ? 'Ins Finale!' : 'Zur nächsten Runde') + ' (Enter)'; }
      else { h.textContent = T.stufe === 2 ? '🦖 Der Riesen-Dino war stärker!' : '😵 Ausgeschieden in ' + STUFEN[T.stufe].name; p.textContent = T.stufe === 2 ? 'Du darfst das Finale gleich noch einmal versuchen.' : 'Du brauchst Platz 1 oder 2. Gleich noch einmal!'; b.textContent = 'Nochmal versuchen (Enter)'; }
    }
    h.after(p); return r;
  };
  const menue = P.zumMenue; P.zumMenue = function () { T.stufe = 0; return menue.apply(this, arguments); };

  // ---------- Menü ----------
  const mz = MP.zeichnen, mt = MP.taste, setzen = (m, a) => { M.art = a; T.stufe = 0; try { localStorage.setItem('monster.art', a); } catch (e) { /* egal */ } if (a === 'duell') m.e.modus = 'zwei'; m.zeichnen(); };
  MP.zeichnen = function () {
    const r = mz.apply(this, arguments); if (M.wahl !== ARENA) return r; if (M.art === 'duell' && this.e.modus !== 'zwei') M.art = 'show';
    const z = this.wurzel.querySelector('.mm-zahl'); if (!z) return r; const d = document.createElement('div'); d.className = 'mm-grafik'; d.innerHTML = '<span>Spielart <kbd>B</kbd></span>' + Object.keys(NAME).map((a) => `<button data-art="${a}" class="${M.art === a ? 'an' : ''}">${NAME[a]}</button>`).join(''); d.addEventListener('click', (e) => { const q = e.target.closest('[data-art]'); if (q) { e.stopPropagation(); setzen(this, q.dataset.art); } }); z.appendChild(d);
    const h = this.wurzel.querySelector('.mm-hilfe'); if (h && M.art !== 'show') h.textContent = M.art === 'duell' ? 'Duell zu zweit ohne Computer: Jeder hat drei Leben. Ramm den anderen und schubs ihn in Lava, Wasser oder Stacheln! Wer zuletzt übrig bleibt, gewinnt.' : 'Turnier: zwei Runden, in denen du Erster oder Zweiter werden musst. Dann kommt das Finale gegen den Riesen-Robo-Dino.'; return r;
  };
  MP.taste = function (c) { if (c === 'KeyB' && M.wahl === ARENA && !(R.Pimp && R.Pimp.offen && R.Pimp.offen.sichtbar)) { const l = Object.keys(NAME); setzen(this, l[(l.indexOf(M.art) + 1) % l.length]); return true; } return mt.apply(this, arguments); };
})();
