# Lenkgefühl Motorrad (24.12.2026): Tipp = kleiner Versatz, danach parallel zur Straße; langes Halten dreht um; Neigen (analog) unverändert; Autorennen lädt das Modul nicht.
# Aufruf: python3 tests/lenkgefuehl_test.py
import os
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0
def ok(b, t, i=''):
    global schlecht
    if not b: schlecht += 1
    print(('ok   ' if b else 'FEHL ') + t, i, flush=True)
src = open(W + '/tests/stunttasten_test.py').read(); HILFE = src.split('HILFE = """')[1].split('"""')[0]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    q = b.new_page(); q.set_default_timeout(240000); F = []; q.on('pageerror', lambda e: F.append(str(e)[:200]))
    q.goto('file://' + W + '/Motorrad.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(1500); q.evaluate("()=>Rennspiel.Grafik.waehlen('normal')"); q.evaluate(HILFE)
    q.evaluate("""()=>{const R=Rennspiel,S=R.spiel;T.start('solo','wald',0);S.autopilot(0,false);window.r={gas:.3,bremse:0,lenkung:0};S.input.steuerung=()=>Object.assign({},r);
      window.fahr=(v0,tipp,l)=>{const f=S.fahrzeuge[0],v=f.vehicle,st=S.strecke,a=st.spline.punktBei(0);v.setzen(a.x,a.z,R.headingAus(a.tx,a.tz));v.vLaengs=v0;f._lenk=null;f.index=undefined;const h=v.heading;r.lenkung=l;let d=0;for(let i=0;i<tipp;i++){const x=v.heading;T.bild(1);d+=R.Vehicle.winkelDiff(v.heading,x)}r.lenkung=0;T.bild(60);return [st.abfrage(v.x,v.z).seitenabstand,R.Vehicle.winkelDiff(v.heading,h)*57.3,d*57.3]}}""")
    for v in (12, 25, 38):
        for l in (1, -1):
            s, w, _ = q.evaluate("a=>fahr(...a)", [v, 12, l]); ok(0.3 < s * l < 2 and abs(w) < 3, f'{v} m/s, Tipp 0,2 s {"rechts" if l > 0 else "links"}: rückt zur Seite und fährt gerade weiter', [round(s, 2), round(w, 1)])
    s = q.evaluate("a=>fahr(...a)", [12, 60, 1]); ok(s[0] > 4, 'eine Sekunde halten: deutlich zur Seite', round(s[0], 1))
    n = q.evaluate("a=>fahr(...a)", [9, 330, 1])[2]; a = q.evaluate("a=>{const R=Rennspiel,L=R.LenkGefuehl;R.LenkGefuehl=null;try{return fahr(...a)}finally{R.LenkGefuehl=L}}", [9, 330, 1])[2]; ok(abs(n) > 0.75 * abs(a) and abs(n) > 120, 'lange halten: umdrehen geht fast so schnell wie mit dem alten Lenken', [round(n), round(a)])
    w = q.evaluate("""()=>{const R=Rennspiel,S=R.spiel,f=S.fahrzeuge[0],v=f.vehicle,st=S.strecke,l=[];r.lenkung=0;r.gas=1;for(const h of ['aus','wenig'])for(const s0 of [.1,.3,.5,.7]){const a=st.spline.punktBei(st.laenge*s0);v.setzen(a.x,a.z,R.headingAus(a.tx,a.tz));v.vLaengs=18;f._lenk=null;f.fahrhilfe=h;f.index=undefined;let w=0;for(let i=0;i<1200;i++){T.bild(1);w+=v.vLaengs/60;if(Math.abs(st.abfrage(v.x,v.z).seitenabstand)>st.breite/2)break}l.push(Math.round(w))}r.gas=.3;return l}"""); ok(max(w) < 200, 'fährt Kurven nicht von selbst: ohne Lenken von der Straße nach … m', w)
    ok(q.evaluate("()=>{const L=Rennspiel.LenkGefuehl,S=Rennspiel.spiel,s={gas:1,bremse:0,lenkung:.4};return L.schritt(S,S.fahrzeuge[0],s,1/60)===s"+"}"), 'Neigen (analog) bleibt unverändert')
    ok(not F, 'keine Fehler', F[:2]); q.goto('file://' + W + '/Autorennen.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); ok(q.evaluate("()=>!Rennspiel.LenkGefuehl"), 'Autorennen: Modul nicht geladen'); b.close()
print('ALLES GUT' if not schlecht else f'{schlecht} FEHLER'); raise SystemExit(1 if schlecht else 0)
