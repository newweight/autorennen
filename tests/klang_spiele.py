#!/usr/bin/env python3
"""Klangwelt in allen vier Spielen (23.12.2026): Rennen starten, einige Sekunden fahren, prüfen: keine Fehler, Motoren aus Aufnahmen, Umgebung/Reifen laufen, Pause = still, Knoten laufen nicht weg."""
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); fehl = 0
def pr(n, ok, d=''):
    global fehl; fehl += not ok; print('OK  ' if ok else 'FEHL', n, d)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for s, t in (('Autorennen', 'wald'), ('Motorrad', 'wiese'), ('LKW', 'alpen'), ('Monster', None)):
        q = b.new_page(viewport={'width': 480, 'height': 300}); q.set_default_timeout(280000); F = []; q.on('pageerror', lambda e: F.append(str(e)[:300])); q.goto('file://' + os.path.abspath(os.path.join(W, s + '.html'))); q.wait_for_timeout(2500)
        q.evaluate("()=>{Rennspiel.Audio.start()}"); q.wait_for_timeout(6000)
        n = q.evaluate("()=>[Object.keys(Rennspiel.Klang.puffer).length,Rennspiel.Audio.statistik().zustand]"); pr(s + ': Klänge gerechnet', n[0] > 40, n)
        q.evaluate("(t)=>{const S=Rennspiel.spiel,e=Object.assign({},S.einstellungen,{gegner:3,modus:'solo',spielart:'rennen'});if(t)e.streckeId=t;try{Rennspiel.Grafik.stufe='normal'}catch(x){}S.rennenStarten(e)}", t); q.wait_for_timeout(9000)
        i = q.evaluate("""()=>{const S=Rennspiel.spiel,A=Rennspiel.Audio,K=Rennspiel.Klang,z=S.fahrzeuge.findIndex(f=>f.istSpieler),v=S.fahrzeuge[z].vehicle;for(let i=0;i<60;i++){v.vLaengs=28;v.vQuer=i>30?6:0;S.tonAktualisieren(1/60)}const st=A._stimmen.get(z);const l={};Object.keys(K.loops).forEach(k=>l[k]=+K.loops[k].l.toFixed(2));const r={fehler:K.fehler||null,probe:!!(st&&st.slot&&st.slot.k.probe),mot:Object.keys(K.motoren).length,l,akt:A._aktiv,zust:S.zustand,welt:K.welt,raum:K.raum};A.kollision(9);A.kollision(3,'baum');A.muenze&&A.muenze();S.hupen&&S.hupen(0);A.ziel(1);A.wetter('regen',true,1);S.tonAktualisieren(1/60);r.regen=K.loops.wetter_regen?K.loops.wetter_regen.l:0;A.wetterAlleAus();return r}""")
        pr(s + ': kein Fehler', not i['fehler'] and not F, (i['fehler'] or '') + ' '.join(F)); pr(s + ': Motor aus Aufnahmen', i['probe'], f"{i['mot']} Motoren, {i['akt']} Knoten, {i['zust']}"); pr(s + ': Reifen, Wind, Quietschen', i['l'].get('r0', 0) + i['l'].get('k0', 0) > 0.03, i['l']); pr(s + ': Umgebung/Stadion', 'welt' in i['l'] or 'arena' in i['l'], (i['welt'], i['raum'])); pr(s + ': Regen', i['regen'] > 0.2)
        a = q.evaluate("()=>Rennspiel.Audio._aktiv"); q.wait_for_timeout(9000); c = q.evaluate("()=>{const S=Rennspiel.spiel,K=Rennspiel.Klang;S.pausiert=true;S.tonAktualisieren(1/60);return [Rennspiel.Audio._aktiv,K.zahl,Object.values(K.loops).every(s=>s.l===0)]}"); pr(s + ': Pause still, Knoten laufen nicht weg', c[2] and c[0] < a + 60, (a, c)); q.close()
    b.close()
print('alle OK' if not fehl else f'{fehl} FEHL'); sys.exit(1 if fehl else 0)
