#!/usr/bin/env python3
"""Hörprobe und Prüfung der Klangwelt (23.12.2026): rendert Fahrten und Einzelklänge ohne Lautsprecher (OfflineAudioContext) in WAV-Dateien.
   python3 tests/klang_probe.py [ausgabeordner]   -> *.wav + Zahlen (Pegel, Spitzen, Übersteuerung, Bänder)"""
import base64, os, sys, wave
import numpy as np
from playwright.sync_api import sync_playwright
hier = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(hier, 'ergebnisse', 'klang'); os.makedirs(out, exist_ok=True)
SR = 44100; html = os.path.join(out, 'probe.html'); src = os.path.relpath(os.path.join(hier, '..', 'src'), out)
def seite(vor=''): open(html, 'w').write('<!doctype html><meta charset="utf-8"><script>' + vor + ';window.Rennspiel={config:{sound:{klang:"neu",motor:{lautstaerke:1,maxKi:2,hoerweite:60,knallen:true,turbo:true}}}}</script>' + ''.join(f'<script src="{src}/{m}"></script>' for m in ('audio/motorProfile.js', 'moto/motoKlang.js', 'audio/engine.js', 'audio/klangDsp.js', 'audio/klang.js')))
RENDER = '''async (a)=>{const R=Rennspiel,SR=%d;R.config.sound.klang=a.klang||'neu';const ctx=new OfflineAudioContext(2,Math.ceil(SR*a.sek),SR),A=R.Audio;Object.assign(A,{_stimmen:new Map(),_slots:[],_kiAktiv:0,_wellen:null,_wetterTon:{},_letzteKollision:-9,_letzteBande:-9});R.Klang.puffer={};R.Klang.loops={};R.Klang.zahl=0;R.Klang.fz=null;R.Klang.wet={};R.Klang.raum=a.raum||'frei';A.offlineStarten(ctx);A._master.gain.cancelScheduledValues(0);A._master.gain.value=A.lautstaerke;
 if(R.Klang.fertig&&a.klang!=='alt')R.Klang.fertig({klaenge:a.klaenge||[]});if(a.raum)R.Klang.hole('hallStadion');const v={tempo:0,vLaengs:0,vQuer:0,untergrund:'strasse',heading:0,x:0,z:0},F=new Function('t','A','K','v','d','ein','z','return ('+a.szene+')');const z={},d={tempo:0,vMax:(a.vMax||250)/3.6,gas:0,dt:1/60,untergrund:'strasse'},ein=(n,t0,t,f)=>{if(t>=t0&&!z['_'+n]){z['_'+n]=1;f()}};if(a.auto)A.motorAnlegen(0,{spieler:true,auto:a.auto});if(a.ki)A.motorAnlegen(1,{spieler:false,auto:a.ki});const dk={tempo:0,vMax:d.vMax,gas:1,dt:1/60,untergrund:'strasse',abstand:99,pan:0,doppler:1};z.ki=dk;let ms=0;
 for(let i=0;i<a.sek*60;i++){const t=i/60;A._zeitTest=t;F(t,A,R.Klang,v,d,ein,z);const q=performance.now();if(a.auto){A.motorUpdate(0,d);v.tempo=v.vLaengs=d.tempo;v.untergrund=d.untergrund;if(a.klang!=='alt')R.Klang.fahrt(0,v,!!d.br,1/60,false);else A.bremsen(!!d.br)}if(a.ki)A.motorUpdate(1,dk);ms+=performance.now()-q}
 const w=performance.now(),b=await ctx.startRendering(),L=b.getChannelData(0),Q=b.getChannelData(1),o=new Float32Array(L.length*2);for(let i=0;i<L.length;i++){o[2*i]=L[i];o[2*i+1]=Q[i]}const u=new Uint8Array(o.buffer);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return{b:btoa(s),ren:performance.now()-w,js:ms/(a.sek*60),fehler:R.Klang.fehler||null}}''' % SR
FAHRT = "(()=>{const B=4.6;if(t<1.2){d.tempo=0;d.gas=0}else if(t<1.2+B*2){const u=(t-1.2)/(B*2);d.tempo=d.vMax*0.86*Math.pow(u,0.72);d.gas=1}else if(t<12.2){d.gas=0;d.tempo=Math.max(8,d.tempo-0.11)}else if(t<14){d.br=1;d.tempo=Math.max(6,d.tempo-0.3)}else if(t<16){d.br=0;d.gas=0.8;d.tempo+=0.1;v.vQuer=t<15.4?6:0}else{d.gas=0.5;v.vQuer=0}})()"
AUTOS = [('passat', 220), ('multivan', 190), ('porsche-911', 290), ('amg-gt', 300), ('mini-cooper', 210), ('bmw-m4', 280), ('audi-rs6', 290), ('formel', 340)]
SZENEN = [('unfaelle', dict(sek=11, szene="ein('a',0.3,t,()=>A.kollision(2)),ein('b',1.3,t,()=>A.kollision(5)),ein('c',2.8,t,()=>A.kollision(11)),ein('d',5.6,t,()=>A.kollision(7,'baum')),ein('e',7,t,()=>A.kollision(5,'weich')),(t>8.2&&t<9.6?A.bande(0.8):0)")),
 ('hupen', dict(sek=10, szene="ein('a',0.3,t,()=>{K.hupe('auto');K.hupe('auto',{ab:.52})}),ein('b',2,t,()=>K.hupe('moto')),ein('c',3,t,()=>K.hupe('lkw')),ein('d',4.8,t,()=>K.hupe('monster')),(t>6.4?A.sirene(t<9.2,0.8):0)")),
 ('tiere', dict(sek=16, klaenge=['dino', 'schaf', 'hund', 'katze'], szene="ein('a',0.3,t,()=>K.tier('kuh')),ein('b',2.6,t,()=>K.tier('schaf')),ein('c',4,t,()=>K.tier('reh')),ein('d',5.2,t,()=>K.tier('baer')),ein('e',7.4,t,()=>A.dinoBruellen(1)),ein('f',10.6,t,()=>K.spiel('hund',{laut:.4})),ein('g',12,t,()=>K.spiel('katze',{laut:.4})),ein('h',13.4,t,()=>A.flugsaurierSchrei(1))")),
 ('stadion', dict(sek=14, raum='stadion', szene="K.schleife('menge','x',{laut:0.42}),K.schleife('jubel','y',{laut:t>3&&t<7?0.5:0,weich:0.2}),ein('a',3,t,()=>K.spiel('jubelstoss',{laut:.6,hall:.35})),ein('b',4,t,()=>K.spiel('troete',{laut:.2,hall:.5,pan:.4})),ein('c',8,t,()=>{A.kollision(12);K.spiel('explosion0',{laut:.7,hall:.35})}),ein('d',8.3,t,()=>K.spiel('ohh',{laut:.5,hall:.3})),ein('e',10.5,t,()=>A.ziel(1))")),
 ('wald', dict(sek=9, klaenge=['welt_wald'], szene="K.schleife('welt_wald','w',{laut:.42})")), ('unterwasser', dict(sek=9, klaenge=['welt_ozean'], szene="K.schleife('welt_ozean','w',{laut:.6})")),
 ('vorbeifahrt', dict(sek=5, ki='porsche-911', auto='passat', szene="(()=>{const x=(t-2.5)*32;z.ki.abstand=Math.hypot(x,4);z.ki.pan=Math.max(-.85,Math.min(.85,x/z.ki.abstand*.85));z.ki.doppler=340/(340+32*x/z.ki.abstand);z.ki.tempo=60})()"))]
def zahlen(x):
    m = x.mean(1); o = np.abs(np.fft.rfft(m)) ** 2; F = np.fft.rfftfreq(len(m), 1 / SR); g = o.sum() + 1e-20
    return 'RMS %5.1f dB  Spitze %.2f  Bänder %s' % (20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9), np.abs(x).max(), ' '.join('%2d%%' % (100 * o[(F >= a) & (F < b)].sum() / g) for a, b in ((20, 120), (120, 400), (400, 1200), (1200, 4000), (4000, 16000))))
if __name__ == '__main__':
    fehl = 0
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox']); q = b.new_page(); q.on('pageerror', lambda e: print('SEITENFEHLER', e))
        def nimm(name, **a):
            global fehl
            r = q.evaluate(RENDER, a); x = np.frombuffer(base64.b64decode(r['b']), '<f4').reshape(-1, 2); w = wave.open(os.path.join(out, name + '.wav'), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
            ok = np.isfinite(x).all() and np.abs(x).max() < 1.02 and np.sqrt((x ** 2).mean()) > 0.004 and not r['fehler']; fehl += not ok; print('OK  ' if ok else 'FEHL', name.ljust(18), zahlen(x), ' Rechnen %.0f %% Echtzeit, Skript %.2f ms/Bild' % (r['ren'] / a['sek'] / 10, r['js']), r['fehler'] or '')
        seite('window.MOTORRAD=true'); q.goto('file://' + html); nimm('crossmaschine', auto='crossmaschine', vMax=150, sek=18, szene=FAHRT)
        seite(); q.goto('file://' + html)
        for i, vm in AUTOS: nimm(i, auto=i, vMax=vm, sek=18, szene=FAHRT)
        nimm('alt_porsche-911', klang='alt', auto='porsche-911', vMax=290, sek=18, szene=FAHRT); nimm('alt_passat', klang='alt', auto='passat', vMax=220, sek=18, szene=FAHRT)
        for n, a in SZENEN: nimm(n, **a)
        b.close()
    print('alle OK' if not fehl else f'{fehl} FEHL'); sys.exit(1 if fehl else 0)
