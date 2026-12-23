#!/usr/bin/env python3
"""Klang & Film (23.12.2026) in allen vier Spielen: Knopf, Fenster, Regler wirken, Musik im Menü / still im Rennen / Siegerstück danach, Wiederholung startet von selbst, Grafik-Automatik schaltet herunter und merkt es sich."""
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); B = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kf'; os.makedirs(B, exist_ok=True); fehl = 0
def pr(n, ok, d=''):
    global fehl; fehl += not ok; print('OK  ' if ok else 'FEHL', n, d)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for s in ('Autorennen', 'Motorrad', 'LKW', 'Monster'):
        q = b.new_page(viewport={'width': 1000, 'height': 640}); q.set_default_timeout(280000); F = []; q.on('pageerror', lambda e: F.append(str(e)[:300])); q.goto('file://' + os.path.abspath(os.path.join(W, s + '.html'))); q.wait_for_timeout(3000)
        q.evaluate("()=>{const S=Rennspiel.spiel;S.laeuft=false;Rennspiel.Audio.start();window.bild=(n)=>{for(let i=0;i<n;i++){S._frameRumpf(performance.now())}}}"); L = lambda: q.evaluate("()=>{const l=Rennspiel.Klang.loops.musik;return l&&l.l>0?l.n:null}")
        def warte(t, n=1):
            for _ in range(int(t / 300)): q.evaluate("(n)=>bild(n)", n); q.wait_for_timeout(300)
        q.wait_for_timeout(5000); warte(3000); pr(s + ': Musik im Menü', (L() or '').startswith('musik_') and L() != 'musik_sieg', L())
        k = q.locator('[data-klang]:visible').first; pr(s + ': Knopf im Menü', k.count() == 1); q.screenshot(path=f'{B}/{s}_menue.png'); k.click(); q.wait_for_timeout(300); r = q.evaluate("()=>{const e=document.querySelector('#kl-fenster input[data-r=motor]');e.value=20;e.dispatchEvent(new Event('input',{bubbles:true}));return Rennspiel.Klang.regler.motor}"); q.wait_for_timeout(500); w = q.evaluate("()=>[Rennspiel.Klang.weg.motor.gain.value,Rennspiel.Klang.weg.effekte.gain.value,JSON.parse(localStorage['spiel.klang.v1']).motor]"); pr(s + ': Regler wirkt und wird gemerkt', r == 0.2 and w[0] < 0.2 and w[1] > 0.95 and w[2] == 0.2, w); q.screenshot(path=f'{B}/{s}_fenster.png'); q.keyboard.press('Escape'); pr(s + ': Fenster zu mit Esc', q.locator('#kl-fenster').count() == 0)
        q.evaluate("()=>{const S=Rennspiel.spiel,R=Rennspiel;R.Klang.reglerSetzen('motor',.8);const e=Object.assign({},S.einstellungen,{gegner:2,modus:'solo',spielart:'rennen'});S.rennenStarten(e);if(S.autopilot)S.autopilot(0,true);let t=performance.now();for(let i=0;i<60*14;i++){S.physikSchritt(1/60);S.uhr.rest=0;if(i%2===0){S.fahrzeuge.forEach(f=>{f.mesh.position.set(f.vehicle.x,f.vehicle.y,f.vehicle.z)});}}}"); warte(2500, 2); pr(s + ': Musik im Rennen still', L() is None, L())
        # Automatik: künstlich langsame Bilder
        g = q.evaluate("()=>{const S=Rennspiel.spiel,G=Rennspiel.Grafik,A=G.auto;G.waehlen('auto');const alt=performance.now;let u=alt.call(performance);performance.now=()=>u;Rennspiel.Grafik.setzen('schoen');const war=G.stufe;for(let i=0;i<420;i++){u+=45+(i%7)*3;S._qualitaetAnpassen(0.05)}performance.now=alt;const D=JSON.parse(localStorage['spiel.grafikauto.v1']);return [war,G.stufe,JSON.stringify(D.l)]}"); pr(s + ': Automatik schaltet herunter und merkt es sich', g[0] == 'schoen' and g[1] == 'normal' and '"schoen":' in g[2], g)
        q.evaluate("()=>{const S=Rennspiel.spiel,alt=performance.now.bind(performance);let off=0;performance.now=()=>alt()+off;const o=S.renderer.render;S.renderer.render=()=>{};const f=(n)=>{for(let i=0;i<n;i++){off+=16.7;S._frameRumpf(performance.now())}};f(480);Rennspiel.Zeitlupe.moment(0,99,'✈️ Super Sprung!','sprung');f(150);S.renderer.render=o}")
        if s in ('Autorennen', 'Motorrad'):
            q.evaluate("()=>{const S=Rennspiel.spiel;S.rennenFertig(true)}"); warte(2400, 1); m = L(); warte(1500, 1); a = q.evaluate("()=>[!!Rennspiel.Zeitlupe.stand().V,!!document.querySelector('[data-zl]'),Rennspiel.spiel.zustand,Rennspiel.Zeitlupe.moeglich()]"); pr(s + ': Film startet von selbst', a[0], a)
        else: pr(s + ': Film startet (Knopfweg)', q.evaluate("()=>Rennspiel.Zeitlupe.starten(Rennspiel.spiel)"))
        q.evaluate("()=>{const V=Rennspiel.Zeitlupe.stand().V;if(V){V.t=V.l[V.i].t-0.2;V.uhr=performance.now()}bild(3)}"); q.screenshot(path=f'{B}/{s}_film.png'); warte(1200, 1); pr(s + ': Musik still im Film', L() is None, L()); q.keyboard.press('Space'); pr(s + ': Taste beendet den Film', not q.evaluate("()=>!!Rennspiel.Zeitlupe.stand().V")); warte(4500, 1)
        if s in ('Autorennen', 'Motorrad'): pr(s + ': Siegerstück danach', L() == 'musik_sieg', L())
        pr(s + ': keine Fehler', not F and not q.evaluate("()=>Rennspiel.Klang.fehler||null"), F); q.close()
    b.close()
print('alle OK' if not fehl else f'{fehl} FEHL'); sys.exit(1 if fehl else 0)
