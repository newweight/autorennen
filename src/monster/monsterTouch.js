// ============================================================
// Monster Show auf iPad/Handy: Trick-Knopf (antippen in der Luft = Backflip, mit Lenken = Fassrolle), Extras-Knopf weg, Pause/Neigen unter die Punktetafel. Nur bei Touch-Bedienung; am Mac unverändert.
// ============================================================
(function () {
  const R = window.Rennspiel; if (window.MONSTER !== true || !R || !R.Touch || !R.Touch.aktiv || !R.Monster) return;
  const M = R.Monster, s = document.createElement('style');
  s.textContent = '#touch .t-item{display:none!important}html.t-rennen #touch .t-pause,html.t-rennen #touch .t-neigen,html.t-rennen #touch .tl-wahl{top:calc(1.4vh + clamp(13px,2.5vh,26px)*6.6)!important}#touch .mo-trick{display:none;right:var(--rand);bottom:calc(var(--rand)*2 + var(--tb)*1.15);width:calc(var(--tb)*1.05);height:calc(var(--tb)*1.05);font-size:calc(var(--tb)*.42);background:rgba(255,160,30,.5);border-color:#ffe6b0;flex-direction:column}html.t-rennen #touch .mo-trick{display:flex}#touch .mo-trick small{font:900 calc(var(--tb)*.17)/1 Arial,sans-serif}#touch .mo-trick.an{background:rgba(255,160,30,.9)}#touch .t-reset,#touch .t-kamera{bottom:calc(var(--rand)*2 + var(--tb)*1.15)!important;left:auto!important;margin:0!important}#touch .t-reset{right:calc(var(--rand)*2 + var(--tb)*1.05 + 72px)!important}#touch .t-kamera{right:calc(var(--rand)*2 + var(--tb)*1.05)!important}';
  document.head.appendChild(s);
  const bauen = () => { const t = document.getElementById('touch'); if (!t) return false; if (t.querySelector('.mo-trick')) return true; const b = document.createElement('div'); b.className = 't-knopf mo-trick'; b.innerHTML = '🤸<small>Trick</small>'; const an = (e) => { e.preventDefault(); e.stopPropagation(); if (M.tasten) M.tasten[0] = true; b.classList.add('an'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } }, aus = () => { b.classList.remove('an'); }; b.addEventListener('pointerdown', an); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => b.addEventListener(n, aus)); t.appendChild(b); return true; };
  if (!bauen()) { const i = setInterval(() => { if (bauen()) clearInterval(i); }, 500); }
})();
