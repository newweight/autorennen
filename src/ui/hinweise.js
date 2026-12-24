// ============================================================
// Erklärungen zu den Anzeigen (24.12.2026), alle vier Spiele: Maus auf eine Anzeige halten oder mit dem Finger antippen → kurze Erklärung daneben.
// Reine Anzeige: Die HUD-Teile bleiben „durchsichtig“ für Klicks; hier wird nur nachgesehen, welche Anzeige unter dem Zeiger liegt.
// Neue Anzeige erklären: eine Zeile in LISTE [Auswahl, Titel, Erklärung]. Die erste passende Zeile gilt, also Kleines vor Großem.
// ============================================================
(function () {
  if (typeof document === 'undefined') return; const R = window.Rennspiel; if (!R) return;
  const zeile = (sel) => (e) => e.querySelector(sel);      // LKW-Zeilen haben keine eigene Klasse: an ihrem Balken erkannt
  const LADUNG = { '🪨': 'Kies', '🥛': 'Milch', '🪵': 'Stämme', '📦': 'Pakete' };
  const LISTE = [
    // LKW
    ['.lk-z', '❤️ Zustand', 'So heil ist dein LKW. Grün ist gut. Ist er kaputt, hol dir Hilfe vom Reparatur-Team.', zeile('.lw-h')],
    ['.lw-pct', 'Zustand und Ladung', '❤️ = so heil ist der LKW. 📦 = so viel Ladung ist noch drauf. Beides zählt am Ende.'],
    ['.lk-z', '🛑 Hitze der Bremsen', 'Je voller der Balken, desto heißer sind die Bremsen. Heiße Bremsen bremsen schlecht. Wasser kühlt sie.', zeile('.lk-h')],
    ['.lk-z', '💧 Wasser', 'Damit kühlst du die Bremsen. Nach jeder Runde kommt Wasser dazu.', zeile('.lk-w')],
    ['.lf-z', '⛽ Diesel', 'Dein Tank. Ist er fast leer, fahr zum Ladehof und tanke.', zeile('.lf-d')],
    ['.lf-z', (e) => { const t = e.textContent.trim(), k = Object.keys(LADUNG).find((x) => t.startsWith(x)); return (k || '📦') + ' Ladung' + (k ? ': ' + LADUNG[k] : ''); }, 'Jedes Kästchen ist ein Teil deiner Ladung. Orange ist noch da, dunkel ist verloren. Am Ladehof lädst du nach.'],
    ['.lk-t', 'Tasten', 'Diese Tasten kannst du beim Fahren drücken.'],
    ['.lf-auf', 'Auftrag', 'Schaffst du das, bekommst du Extrapunkte.'],
    // Monster
    ['.mo-kraft', 'Zustand', 'So heil ist dein Truck. Grün ist gut. Ist die Leiste leer, verlierst du ein Herz.'],
    ['.mo-herz', '❤️ Herzen', 'So viele Leben hat dein Truck noch. Ein schwarzes Herz ist verloren.'],
    ['.mo-punkte', 'Name und Punkte', 'Deine Punkte in dieser Show.'], ['#mo-uhr', 'Zeit', 'So lange geht die Show noch.'], ['.mo-auf', 'Aufgabe', 'Schaffst du sie, gibt es Extrapunkte.'], ['#mo-karte2', 'Karte', 'Die Arena von oben. Die Punkte sind die Trucks.'],
    ['.kr-kraft', 'Kraft', 'Ist sie voll genug, gehen die krassen Tasten. Sie lädt sich von allein wieder auf.'],
    // Motorrad
    ['.mz-m', '🏍️ Motorrad', 'So heil ist dein Motorrad.'], ['.mz-f', '😀 Fahrer', 'So gut geht es dem Fahrer nach Stürzen.'], ['.moto-stunt', '⭐ Stuntpunkte', 'Punkte für Tricks. Verschiedene Tricks hintereinander zählen mehr.'],
    // Tasten-Leiste (krasse Tasten, Stunt-Tasten): Name und Beschreibung aus der Anleitung
    ['.kr-leiste button', (e) => { const a = R.Krass && R.Krass.art(e.dataset.id), t = e.querySelector('b'); return (a ? a.em + ' ' + a.name : 'Taste') + (t && t.textContent ? ' – Taste ' + t.textContent : ''); }, (e) => { const q = R.Anleitung && R.Anleitung.T, l = q && q.krass && q.krass.liste.find((x) => x[0] === e.dataset.id); return l ? l[1] : 'Drück die Taste oder tippe drauf.'; }],
    // alle
    ['.hud-defekte span', (e) => { const d = R.Defekte && R.Defekte.ARTEN[e.dataset.defekt]; return d ? d[0] + ' ' + d[1] : 'Defekt'; }, (e) => { const d = R.Defekte && R.Defekte.ARTEN[e.dataset.defekt]; return (d ? d[2] + ' ' : '') + 'In der Werkstatt 🔧 wird es repariert.'; }],
    ['.hud-gesundheit', '❤️ Zustand', 'So heil ist dein Auto. Ist es kaputt, fahr in die Werkstatt.'], ['.w-wind', '💨 Wind', 'Der Pfeil zeigt, wohin der Wind weht. Die Zahl sagt, wie stark: 5 ist Sturm.'], ['.hud-wetter', 'Wetter', 'So ist gerade das Wetter. Bei Regen, Schnee und Hagel rutschst du leichter.'], ['.hud-polizei', '🚨 Polizei', 'Die Polizei ist hinter dir her. Anhalten kostet Zeit.'], ['.hud-item', 'Extra', 'Dein eingesammeltes Extra. Mit der angezeigten Taste benutzt du es.'],
    ['.hud-muenzen', '🪙 Goldstücke', 'Die hast du in diesem Rennen gesammelt. Damit kaufst du Teile in der Werkstatt.'], ['.hud-runde', 'Runde', 'In dieser Runde bist du gerade, dahinter steht, wie viele es sind.'], ['.hud-name', 'Fahrer', 'Wer hier fährt.'],
    ['.hud-platz', 'Platz', 'Auf diesem Platz fährst du gerade.'], ['.z-aktuell', '⏱ Rundenzeit', 'So lange fährst du schon in dieser Runde.'], ['.z-letzte', 'Letzte Runde', 'So schnell war deine letzte Runde.'], ['.z-beste', 'Beste Runde', 'Deine schnellste Runde in diesem Rennen.'],
    ['.hud-minimap', 'Karte', 'Die Strecke von oben. Die Punkte sind die Fahrer.'], ['.hud-spiegel', 'Rückspiegel', 'Hier siehst du, wer hinter dir fährt.'],
    ['.cp-drehzahl', 'Drehzahl und Gang', 'In der Mitte steht der Gang. D heißt: Er schaltet von allein. Im roten Bereich dreht der Motor zu hoch.'], ['.cp-tacho', 'Tacho', 'So schnell fährst du, in km/h.'], ['.cp-mitte', 'Platz und Runde', 'Dein Platz und die Runde, in der du bist.'], ['.hud-tacho', 'Tacho', 'So schnell fährst du, in km/h.'],
    ['#s4-foto-knopf', '📸 Foto', 'Macht ein Bild vom Spiel und speichert es.'],
  ];
  let el = null, gezeigt = null, seit = 0, aus = 0; const hw = R.Hinweise = { LISTE, zeig, weg };
  function bauen() {
    const s = document.createElement('style'); s.textContent = '#hinweis{position:fixed;z-index:380;pointer-events:none;max-width:min(17em,60vw);background:rgba(14,18,38,.95);color:#fff;border:2px solid #ffd23a;border-radius:.7em;padding:.5em .75em;font:600 clamp(13px,1.9vh,18px)/1.3 Arial,sans-serif;opacity:0;transition:opacity .12s}#hinweis.an{opacity:1}#hinweis b{display:block;color:#ffd23a;margin-bottom:.1em}'; document.head.appendChild(s);
    el = document.createElement('div'); el.id = 'hinweis'; document.body.appendChild(el);
  }
  const sichtbar = (e) => { const c = getComputedStyle(e); return c.visibility !== 'hidden' && +c.opacity > 0.1; };
  function finden(x, y, r) {
    for (const t of r ? [0, r] : [0]) for (const z of LISTE) for (const e of document.querySelectorAll(z[0])) { const b = e.getBoundingClientRect(); if (b.width > 1 && x >= b.left - t && x <= b.right + t && y >= b.top - t && y <= b.bottom + t && (!z[3] || z[3](e)) && sichtbar(e)) return { e, b, z }; }
    return null;
  }
  function weg() { gezeigt = null; if (el) el.classList.remove('an'); }
  function zeig(t) {
    if (!el) bauen(); if (gezeigt !== t.e) { gezeigt = t.e; el.innerHTML = ''; const b = document.createElement('b'); b.textContent = typeof t.z[1] === 'function' ? t.z[1](t.e) : t.z[1]; el.append(b, typeof t.z[2] === 'function' ? t.z[2](t.e) : t.z[2]); }
    const w = el.offsetWidth, h = el.offsetHeight, b = t.b, links = b.left > innerWidth / 2; let x = links ? b.left - w - 10 : b.right + 10, y = b.top + b.height / 2 - h / 2;
    if (x < 6 || x + w > innerWidth - 6) { x = b.left + b.width / 2 - w / 2; y = b.top > innerHeight / 2 ? b.top - h - 10 : b.bottom + 10; }
    el.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + 'px'; el.style.top = Math.max(6, Math.min(innerHeight - h - 6, y)) + 'px'; el.classList.add('an');
  }
  const imSpiel = () => { const s = R.spiel; return s && (s.zustand === 'rennen' || s.zustand === 'online' || s.zustand === 'ziel') && !(R.Pimp && R.Pimp.offen); };
  window.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'touch') return; const j = performance.now(); if (j - seit < 60) return; seit = j; if (!imSpiel() || ev.buttons) return weg(); const t = finden(ev.clientX, ev.clientY, 0); if (t) zeig(t); else weg(); }, { passive: true });
  window.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType !== 'touch' || !imSpiel()) return; if (ev.target && ev.target.closest && ev.target.closest('button,#touch .t-knopf,#s4-foto-knopf')) return;
    const t = finden(ev.clientX, ev.clientY, 6); clearTimeout(aus); if (!t || gezeigt === t.e) return weg(); zeig(t); aus = setTimeout(weg, 4500);
  }, { passive: true });
  window.addEventListener('keydown', weg, { passive: true }); document.addEventListener('mouseleave', weg);
})();
