// ============================================================
// Lenken mit dem Finger (Handy/Tablet, 22.12.) – Add-on hinter src/ui/touch.js, für alle Spiele, offline und online.
//   Links irgendwo unten den Daumen auflegen: dort erscheint ein Lenkrad. Nach links/rechts schieben = stufenlos lenken, loslassen = geradeaus.
//   Rechts wie bisher Gas und Bremse mit der anderen Hand (gleichzeitig möglich; der Finger darf von Gas auf Bremse rutschen).
//   Umschalten auf die Pfeil-Knöpfe: kleiner Knopf 🎯/◀▶ im Rennen oben links (gemerkt in localStorage 'spiel.touchlenken').
//   Kern L.wert ist ohne Browser testbar. Am Mac mit Tastatur passiert nichts.
// ============================================================
(function () {
  const R = window.Rennspiel; if (!R) return; const L = (R.TouchLenken = { an: true, lenkung: 0 });
  L.TOT = 0.06; L.KURVE = 1.35;
  /** Weg des Fingers (px) → Lenkwert −1..1: kleine Totzone, in der Mitte feinfühlig, am Rand voller Einschlag. */
  L.wert = (dx, weg) => { const x = Math.max(-1, Math.min(1, dx / weg)), b = Math.abs(x); return b <= L.TOT ? 0 : Math.sign(x) * Math.pow((b - L.TOT) / (1 - L.TOT), L.KURVE); };
  const T = R.Touch; if (!T || !T.aktiv || typeof document === 'undefined') return;
  const KEY = 'spiel.touchlenken'; try { L.an = localStorage.getItem(KEY) !== 'knoepfe'; } catch (e) { /* egal */ }
  const s = document.createElement('style');
  s.textContent = '#touch .tl-feld{display:none;position:absolute;left:0;bottom:0;width:44%;height:60%;pointer-events:auto;touch-action:none;z-index:0}#touch .t-knopf{z-index:1}html.tl-an.t-rennen #touch .tl-feld{display:block}html.tl-an #touch .t-links,html.tl-an #touch .t-rechts{display:none}' +
    '#touch .tl-rad{position:absolute;width:var(--tlw);height:var(--tlw);margin:calc(var(--tlw)/-2) 0 0 calc(var(--tlw)/-2);border-radius:50%;pointer-events:none;border:calc(var(--tlw)*.1) solid rgba(255,255,255,.8);background:radial-gradient(circle,rgba(14,24,58,.75) 0 22%,rgba(14,24,58,.18) 23%);box-shadow:0 2px 10px rgba(0,0,0,.4),inset 0 0 0 2px rgba(14,24,58,.5);opacity:.5;transition:opacity .15s}#touch .tl-rad.an{opacity:.95}#touch .tl-rad:before,#touch .tl-rad:after{content:"";position:absolute;background:rgba(255,255,255,.8);border-radius:4px}#touch .tl-rad:before{left:0;right:0;top:46%;height:9%}#touch .tl-rad:after{left:45.5%;width:9%;top:50%;bottom:0}#touch .tl-punkt{position:absolute;left:50%;top:calc(var(--tlw)*-.085);width:calc(var(--tlw)*.16);height:calc(var(--tlw)*.07);margin-left:calc(var(--tlw)*-.08);background:#ff3b30;border-radius:3px;z-index:1}' +
    'html.tl-an.t-rennen .hud .hud-tacho{left:50%!important;right:auto!important;transform:translateX(-50%);bottom:calc(var(--rand) + 2px)!important}#touch .tl-schiene{position:absolute;height:6px;margin-top:-3px;border-radius:3px;background:rgba(255,255,255,.28);pointer-events:none;opacity:0;transition:opacity .15s}#touch .tl-rad.an+.tl-schiene{opacity:1}#touch{--tlw:calc(var(--tb)*1.35)}html.t-rennen #touch .tl-wahl{left:calc(var(--rand) + 144px);top:max(126px,var(--hu,0px));width:64px;height:64px;font-size:22px;flex-direction:column}#touch .tl-wahl small{font:900 11px/1.1 Arial,sans-serif}@media (orientation:portrait){html.t-rennen #touch .tl-wahl{left:var(--rand);top:max(264px,calc(var(--hu,0px) + 144px))}}';
  const zeigen = () => document.documentElement.classList.toggle('tl-an', L.an);
  let feld, rad, schiene, knopf, finger = null, x0 = 0, weg = 90;
  const ort = (x, y) => { rad.style.left = x + 'px'; rad.style.top = y + 'px'; schiene.style.left = x - weg + 'px'; schiene.style.width = 2 * weg + 'px'; schiene.style.top = y + 'px'; };
  const drehen = () => { rad.style.transform = 'rotate(' + (L.lenkung * 95).toFixed(1) + 'deg)'; };
  const ruhe = () => { const b = feld.getBoundingClientRect(), r = (rad.offsetWidth || 150) / 2; ort(r + 26, b.height - r - 22); };
  const los = () => { finger = null; L.lenkung = 0; if (!rad) return; rad.classList.remove('an'); drehen(); ruhe(); };
  L.los = los;
  function bauen() {
    const t = document.getElementById('touch'); if (!t) return false; document.head.appendChild(s);
    feld = document.createElement('div'); feld.className = 'tl-feld'; feld.innerHTML = '<div class="tl-rad"><div class="tl-punkt"></div></div><div class="tl-schiene"></div>'; rad = feld.firstChild; schiene = feld.lastChild; t.prepend(feld);
    knopf = document.createElement('div'); knopf.className = 't-knopf klein tl-wahl'; t.appendChild(knopf); const text = () => { knopf.innerHTML = L.an ? '◀▶<small>Knöpfe</small>' : '🎯<small>Finger</small>'; knopf.title = L.an ? 'Mit Knöpfen lenken' : 'Mit dem Finger lenken'; }; text();
    knopf.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); los(); L.an = !L.an; try { localStorage.setItem(KEY, L.an ? 'finger' : 'knoepfe'); } catch (x) { /* egal */ } zeigen(); text(); ruhe(); });
    feld.addEventListener('pointerdown', (e) => { if (finger !== null) return; e.preventDefault(); const b = feld.getBoundingClientRect(); finger = e.pointerId; x0 = e.clientX; weg = Math.max(55, Math.min(120, innerWidth * 0.1)); try { feld.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } ort(e.clientX - b.left, e.clientY - b.top); rad.classList.add('an'); L.lenkung = 0; drehen(); });
    // Schiebt der Finger über den Rand hinaus, wandert die Mitte mit: Gegenlenken wirkt sofort
    window.addEventListener('pointermove', (e) => { if (e.pointerId !== finger) return; const d = e.clientX - x0; if (Math.abs(d) > weg) x0 = e.clientX - Math.sign(d) * weg; L.lenkung = L.wert(e.clientX - x0, weg); drehen(); });
    const ende = (e) => { if (e.pointerId === finger) los(); }; window.addEventListener('pointerup', ende); window.addEventListener('pointercancel', ende); window.addEventListener('blur', los); document.addEventListener('visibilitychange', () => { if (document.hidden) los(); }); window.addEventListener('resize', () => { if (finger === null) ruhe(); });
    zeigen(); let war = false; setInterval(() => { if (T.zeigt && !war) ruhe(); if (!T.zeigt && war) los(); war = T.zeigt; }, 200); return true;
  }
  const werte = T.werte; T.werte = function () { const w = werte.apply(this, arguments); if (L.an && Math.abs(L.lenkung) > Math.abs(w.lenkung)) w.lenkung = L.lenkung; return w; };
  if (!bauen()) { const i = setInterval(() => { if (bauen()) clearInterval(i); }, 300); }
})();
