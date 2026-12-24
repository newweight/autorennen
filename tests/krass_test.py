# Krasse Tasten (23.12.2026) der Monster Show (Stadion und Strecke); Motorrad: stunttasten_test.py. Echte Tastendrücke, jede Funktion mit messbarer Wirkung, Kraft und Sperre, zu zweit, Aus = kein Eingriff, Schutzregeln, Anzeige.
# Aufruf: python3 tests/krass_test.py
import os
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0
def ok(b, t, i=''):
    global schlecht
    if not b: schlecht += 1
    print(('ok   ' if b else 'FEHL ') + t, i, flush=True)
HILFE = """()=>{let saat=7;Math.random=()=>{saat=(saat*16807)%2147483647;return saat/2147483647};const R=Rennspiel,S=R.spiel;S.laeuft=false;let n=performance.now();performance.now=()=>n;
window.T={bild(k,zeig){const echt=S.renderer.render;for(let i=0;i<k;i++){S.renderer.render=zeig&&i===k-1?echt:()=>{};S.uhr.letzte=n;n+=1000/60;S._frameRumpf(n)}S.renderer.render=echt},
 start(modus,strecke,gegner,wahl,mehr){if(window.MONSTER)R.Monster.wahl=strecke;R.Krass.wahl=wahl||'an';S.rennenStarten(Object.assign({},S.einstellungen,{modus,gegner:gegner===undefined?3:gegner,streckeId:strecke,wetter:'klar',tageszeit:'tag',jahreszeit:'sommer',runden:3,spass:false,zauber:false},mehr||{}));S.kameras.forEach((k,i)=>{S.autopilot(i,true);k._gemerkt=true;k._motoStart=true;k.modusIndex=0});T.bild(330)},
 k:(i)=>S._krass.fz[i||0],w:()=>R.Monster.show||R.Monster.bahn,t:(i)=>T.w().trucks[i||0],v:(i)=>S.fahrzeuge[i||0].vehicle,voll(i){const k=T.k(i);k.kraft=100;k.sperre=0;k.vormerk=null},
 luft:(i)=>window.MONSTER?T.t(i).luft:S.fahrzeuge[i||0].flug.aktiv,landen(i){for(let j=0;j<600&&T.luft(i);j++)T.bild(1);T.bild(5)},
 frei(i){for(let j=0;j<900;j++){const f=S.fahrzeuge[i||0];if(!T.luft(i)&&!T.v(i)._kRiese&&T.v(i).vLaengs>8&&(S.strecke.id==='monsterarena'||(f.nah&&R.Krass.raum(S.strecke,f.nah.s,110,2))))return true;T.bild(1)}return false}}}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    def seite(n, w=1280, h=720, **k):
        q = b.new_context(viewport={'width': w, 'height': h}, **k).new_page(); q.set_default_timeout(240000); q.F = []
        q.on('pageerror', lambda e: q.F.append(str(e)[:200])); q.on('console', lambda m: q.F.append(m.text[:200]) if m.type == 'error' else 0)
        q.goto('file://' + W + '/' + n + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(1500); q.evaluate("()=>Rennspiel.Grafik.waehlen('normal')"); q.evaluate(HILFE); return q
    def druck(q, code): q.evaluate("c=>{const e=(t)=>window.dispatchEvent(new KeyboardEvent(t,{code:c,key:c.slice(-1),bubbles:true,cancelable:true}));e('keydown');window._auf=()=>e('keyup')}", code)
    def auf(q): q.evaluate("()=>window._auf()")

    for name, orte in (('Monster', ('monsterarena', 'formel1')),):
        for ort in orte:
            q = seite(name); E = q.evaluate; mo = name == 'Monster'; N = name + '/' + ort; stadion = ort == 'monsterarena'
            E("o=>T.start('solo',o)", ort); ok(E("()=>Rennspiel.Krass.aktiv(Rennspiel.spiel)&&document.querySelectorAll('.kr-leiste button').length===8"), N + ': aktiv, acht Knöpfe')
            # 1 Hüpfer
            E("()=>{T.frei();T.voll()}"); druck(q, 'Digit1'); auf(q); ok(E("()=>T.luft()"), N + ' 1: Taste hebt ab'); ok(E("()=>T.k().kraft") == 85, N + ' 1: kostet 15'); h = E("()=>{let h=0,y0=T.v().y;for(let i=0;i<150&&T.luft();i++){T.bild(1);h=Math.max(h,T.v().y-y0)}return h}"); ok(2.5 < h < 9, N + ' 1: Höhe sinnvoll', round(h, 1))
            druck(q, 'Digit1'); auf(q); E("()=>T.bild(2)"); E("()=>{T.landen();T.k().kraft=5;T.k().sperre=0}"); druck(q, 'Digit1'); auf(q); ok(not E("()=>T.luft()") and E("()=>document.querySelector('.kr-leiste').classList.contains('leer')"), N + ' 1: ohne Kraft kein Sprung, Balken wackelt')
            # 2 Trick: am Boden Sprung + Trick, gehalten mehrere, landet sauber
            E("()=>{T.frei();T.voll()}"); tr = "()=>window.MONSTER?(T.t().trick||{}).art||'':((Rennspiel.spiel._t3.fz[0]||{}).trick||{}).art||''"; druck(q, 'Digit2'); r = E("()=>{const f=" + tr + ",l=new Set();for(let i=0;i<100;i++){T.bild(1);const a=f();if(a)l.add(a)}return [...l]}"); auf(q); ok(len(r) >= 1, N + ' 2: Trick', r); ok(E("()=>{T.landen();return window.MONSTER?!(T.t().wackel>0.5):!(Rennspiel.spiel.fahrzeuge[0].motoZ.purzel||{}).aktiv}"), N + ' 2: sauber gelandet')
            # 3 Rakete
            r = E("()=>{T.frei();T.bild(60);T.frei();T.voll();const v=T.v(),d=v.daten,a=[d.vMax,d.beschleunigung];Rennspiel.Krass.tu(Rennspiel.spiel,0,'rakete');let m=0;for(let i=0;i<130;i++){T.bild(1);m=Math.max(m,v.vLaengs)}const gleich=d.vMax===a[0]&&d.beschleunigung===a[1];T.bild(60);return [m,a[0],gleich,v._kRakete]}"); ok(r[2] and r[3] == 0, N + ' 3: Fahrwerte danach unverändert, Rakete aus', r)
            r2 = E("()=>{const S=Rennspiel.spiel,v=T.v(),mess=(an)=>{T.frei();S.autopilot(0,false);const e=S.input,g=e.istGedrueckt,st=e.steuerung;e.steuerung=()=>({gas:1,bremse:0,lenkung:0});v.vLaengs=12;v._kRakete=an?2.5:0;v._kSchub=1;let m=0;for(let i=0;i<55;i++){T.bild(1);m=Math.max(m,v.vLaengs)}v._kRakete=0;e.steuerung=st;delete e.steuerung;S.autopilot(0,true);T.bild(60);return m};return [mess(false),mess(true)]}"); ok(r2[1] > r2[0] + 3, N + ' 3: mit Vollgas deutlich schneller als ohne', [round(x, 1) for x in r2])
            r = E("()=>{const v=T.v(),d=v.daten.vMax;T.frei();S_=Rennspiel.spiel;S_.autopilot(0,false);const e=S_.input;e.steuerung=()=>({gas:1,bremse:0,lenkung:0});v.vLaengs=d;Rennspiel.Krass.rakete(v,1.6);let m=0,alt=v.vLaengs;for(let i=0;i<130;i++){T.bild(1);if(!T.luft())m=Math.max(m,alt-v.vLaengs);alt=v.vLaengs;if(Math.abs(v.vLaengs)<5)break}delete e.steuerung;S_.autopilot(0,true);T.bild(90);return m}"); ok(r < 2.5, N + ' 3: kein Ruck am Ende (größter Tempoverlust je Bild, m/s)', round(r, 2))
            # 4 Riese
            r = E("()=>{T.frei();T.voll();const S=Rennspiel.spiel,m=S.fahrzeuge[0].mesh,g=m.scale.x;Rennspiel.Krass.tu(S,0,'riese');T.bild(50);const x=m.scale.x/g,doppelt=(T.voll(),Rennspiel.Krass.tu(S,0,'riese'));T.bild(560);return [x,m.scale.x/g,doppelt,T.v()._kRiese]}"); ok(r[0] > 1.5 and abs(r[1] - 1) < 0.02 and not r[2] and not r[3], N + ' 4: groß, danach wieder normal, nicht doppelt', r)
            # Lufttrick gehalten kostet Kraft und hört ohne Kraft auf
            r = E("()=>{T.landen();T.frei();T.voll();const X=Rennspiel.Krass,S=Rennspiel.spiel;X.tu(S,0,'fluegel');T.bild(8);const k=T.k();k.kraft=9;k.halten=true;const l=X.W.laden,u=X.W.luft;X.W.laden=X.W.luft=0;let n=0,a=null;const art=()=>window.MONSTER?T.t().trick:(S._t3.fz[0]||{}).trick;for(let i=0;i<150&&T.luft();i++){T.bild(1);const b=art();if(b&&b!==a)n++;a=b;if(window.MONSTER)k.kraft=Math.min(k.kraft,1+(n?0:8))}k.halten=false;X.W.laden=l;X.W.luft=u;const r=[n,+k.kraft.toFixed(1)];T.landen();return r}"); ok(r[0] <= (1 if mo else 2), N + ' 2: gehalten nur, solange die Kraft reicht', r)
            # 5 Flügel: länger in der Luft als der Hüpfer
            r = E("()=>{const X=Rennspiel.Krass,S=Rennspiel.spiel,m=(a)=>{T.frei();T.voll();if(!X.tu(S,0,a))return -1;let n=0;while(T.luft()&&n<600){T.bild(1);n++}return n/60};return [m('hupf'),m('fluegel')]}"); ok(r[1] > r[0] * 1.35 and r[1] < 6, N + ' 5: segelt länger', [round(x, 2) for x in r]); ok(E("()=>(T.bild(3),T.v()._kFluegel===0)&&(T.bild(40),!Rennspiel.spiel.fahrzeuge[0].mesh.userData.krFluegel.visible)"), N + ' 5: Flügel nach der Landung weg')
            # 6 Magnet
            if mo: r = E("()=>{T.frei();const w=T.w(),v=T.v(),a=w.autos.find(q=>q.typ==='auto'&&!q.weg&&!(q.fall>0)),tr=w.autos.find(q=>q.typ==='transport');Object.assign(a,{x:v.x-Math.sin(v.heading)*26+6,z:v.z-Math.cos(v.heading)*26,p:0,platt:false});const d0=Math.hypot(a.x-v.x,a.z-v.z),t0=tr&&[tr.x,tr.z,tr.weg];T.voll();Rennspiel.Krass.tu(Rennspiel.spiel,0,'magnet');let d=99;for(let i=0;i<70&&!a.platt;i++){T.bild(1);d=Math.min(d,Math.hypot(a.x-v.x,a.z-v.z))}return [d0,d,a.platt]}"); ok(r[1] < 5, N + ' 6: Auto kommt heran', r)
            # 7 Erdbeben
            r = E("()=>{const S=Rennspiel.spiel,v=T.v(),o=S.fahrzeuge[1].vehicle,f=S.fahrzeuge[1];for(let i=0;i<200;i++){T.frei();if(!T.luft(1))break;T.bild(5)}o.x=v.x+5;o.z=v.z+3;o.heading=v.heading;o.vLaengs=15;f.index=S.fahrzeuge[0].index;T.bild(2);const w=window.MONSTER&&T.w(),pl=w&&T.t().platt,tr=w&&w.autos.filter(a=>a.typ==='transport').map(a=>a.platt);T.voll();Rennspiel.Krass.tu(S,0,'beben');const l=T.luft(1),t=o.vLaengs;return [l,+t.toFixed(1),w?T.t().platt-pl:0,JSON.stringify(tr)===JSON.stringify(w&&w.autos.filter(a=>a.typ==='transport').map(a=>a.platt))]}"); ok(r[0] and r[1] < 12 and r[2] <= 6 and r[3], N + ' 7: Nachbar hüpft und wird langsamer, höchstens 6 Autos, kein Transporter', r)
            # 8 Überraschungen: jede einzeln
            for u in E("()=>Object.keys(Rennspiel.Krass.spiel.UEBER)"):
                E("u=>{T.landen();T.frei();T.voll();const S=Rennspiel.spiel;Rennspiel.Krass.spiel.UEBER[u](S,0,T.k());T.bild(200)}", u); ok(not q.F, N + ' 8: ' + u, q.F[:2]); E("()=>{Rennspiel.spiel._krass.mond=0;T.k().kaenguru=0;T.k().party=0}")
            r = E("()=>{const S=Rennspiel.spiel,l=[];T.frei();for(let i=0;i<12;i++){T.voll();Rennspiel.Krass.tu(S,0,'zufall');l.push(T.k().letzte)}return l.some((x,i)=>i&&x===l[i-1])}"); ok(not r, N + ' 8: nie zweimal dasselbe hintereinander'); E("()=>T.bild(400)")
            # Vormerken, Pause, Aus
            r = E("()=>{const S=Rennspiel.spiel,X=Rennspiel.Krass,raum=X.raum;if(S.strecke.id==='monsterarena')return true;T.frei();T.voll();X.raum=()=>false;const a=X.tu(S,0,'hupf'),k=T.k().kraft;T.bild(20);const b=T.luft();X.raum=()=>true;T.bild(3);const c=T.luft();X.raum=raum;T.landen();return !a&&k===100&&!b&&c}"); ok(r, N + ': kein Platz → kostet nichts, springt von selbst, sobald es geht')
            E("()=>{T.voll();Rennspiel.spiel.pauseSetzen(true);T.bild(2)}"); druck(q, 'Digit3'); auf(q); ok(E("()=>T.k().kraft===100&&!(T.v()._kRakete>0)&&getComputedStyle(document.querySelector('.kr-leiste')).display==='none'"), N + ': in der Pause wirkt keine Taste, Leiste weg'); E("()=>{Rennspiel.spiel.pauseSetzen(false);T.bild(2)}")
            r = E("()=>{const S=Rennspiel.spiel;T.frei();T.k().kraft=20;T.bild(120);return T.k().kraft}"); ok(r > 26, N + ': lädt von selbst nach', round(r))
            E("o=>T.start('solo',o,3,'aus')", ort); druck(q, 'Digit1'); auf(q); ok(E("()=>!Rennspiel.spiel._krass&&!document.querySelector('.kr-leiste')&&!T.luft()"), N + ': Aus = keine Leiste, keine Wirkung')
            E("o=>T.start('solo',o,3,'unendlich')", ort); E("()=>{T.k().kraft=0}"); druck(q, 'Digit3'); auf(q); ok(E("()=>T.v()._kRakete>0"), N + ': Unendlich braucht keine Kraft')
            # zu zweit
            E("o=>T.start('zwei',o,1)", ort); ok(E("()=>[...document.querySelectorAll('.kr-leiste')].map(l=>[...l.querySelectorAll('b')].map(b=>b.textContent).join('')).sort().join()") == '12345,67890', N + ' zu zweit: links 1–5, rechts 6–0')
            links = E("()=>Rennspiel.spiel.fahrzeuge.findIndex(f=>f.istSpieler&&Rennspiel.spiel.halbe(f.spielerNr)===0)"); E("()=>{T.voll(0);T.voll(1)}"); druck(q, 'Digit3'); auf(q); r = E("()=>[0,1].map(i=>T.v(i)._kRakete>0)"); ok(r == [links == 0, links == 1], N + ' zu zweit: 3 zündet nur links', r)
            E("()=>{T.v(0)._kRakete=T.v(1)._kRakete=0}"); druck(q, 'Digit8'); auf(q); r = E("()=>[0,1].map(i=>T.v(i)._kRakete>0)"); ok(r == [links == 1, links == 0], N + ' zu zweit: 8 zündet nur rechts', r)
            ok(E("()=>[...document.querySelectorAll('.kr-leiste')].every(l=>{const r=l.getBoundingClientRect(),m=innerWidth/2;return r.left>=0&&r.right<=innerWidth&&(r.right<=m||r.left>=m)})"), N + ' zu zweit: jede Leiste in ihrer Bildhälfte')
            r = E("()=>{const S=Rennspiel.spiel,k=S.kameras[0].kamera,o=S.kameras[1].kamera,a=S.kameras[0].ziel,f=S.fahrzeuge.find(q=>q.vehicle===S.kameras[1].ziel);S.kameras.forEach(q=>{q.modusIndex=0});f.vehicle._kRiese=true;const alt=f.mesh.position.clone();f.mesh.position.set((k.position.x+a.x)/2,a.y,(k.position.z+a.z)/2);const l=[];const m=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial());m.frustumCulled=false;m.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));m.onBeforeRender=()=>l.push(f.mesh.visible);S.szene.add(m);m.updateMatrixWorld();[k,o].forEach(c=>S.renderer.render(S.szene,c));S.szene.remove(m);l.push(f.mesh.visible);f.mesh.position.copy(alt);f.vehicle._kRiese=false;return l}"); ok(r == [False, True, True], N + ' zu zweit: fremder Riese vor der Kamera nur dort ausgeblendet', r)
            if mo:
                if stadion:
                    ok(E("()=>{Rennspiel.Krass.wahl='an';const a=Rennspiel.Monster.rekordArt(Rennspiel.spiel);Rennspiel.Krass.wahl='unendlich';const b=Rennspiel.Monster.rekordArt(Rennspiel.spiel);return a+b+Rennspiel.Monster.rekordArt({_krass:null})}") == '.krass.unendlich', N + ': eigene Rekorde')
                    r = E("()=>{T.start('solo','monsterarena');const S=Rennspiel.spiel,w=T.w(),v=T.v(),A=Rennspiel.Monster.arena,tr=w.autos.find(a=>a.typ==='transport');T.frei();Object.assign(tr,{x:v.x+4.8,z:v.z,weg:false,platt:false,p:0,fall:0});const p=T.t().punkte;T.voll();Rennspiel.Krass.tu(S,0,'riese');Rennspiel.Krass.spiel.nach(S,S._krass,1/60);return !tr.platt}"); ok(r, N + ': Riese macht den Transporter nicht von selbst platt')
                    r = E("()=>{T.start('solo','monsterarena');T.voll();const k=T.t();k.sturz={t:0,g:Rennspiel.Monster.gefahr.gruben[0],y0:0,seite:1};const a=Rennspiel.Krass.tu(Rennspiel.spiel,0,'hupf');k.sturz=null;return a}"); ok(not r, N + ': im Graben gehen keine Tasten')
            ok(not q.F, N + ': keine Fehler', q.F[:3]); q.close()
    # Einstellung im Menü
    q = seite('Monster'); q.evaluate("()=>{Rennspiel.spiel.menue.taste('KeyJ')}"); ok(q.evaluate("()=>Rennspiel.Krass.wahl") == 'unendlich' and q.inner_text('.mm-krass .an') == '♾️ Unendlich', 'Monster-Menü: Taste J schaltet weiter'); q.evaluate("()=>document.querySelector('[data-krass=\"an\"]').click()"); ok(q.evaluate("()=>Rennspiel.Krass.wahl") == 'an', 'Monster-Menü: Klick'); ok(q.evaluate("()=>{Rennspiel.spiel.menue.taste('KeyK');return Rennspiel.Krass.wahl}") == 'an', 'Monster-Menü: K gehört weiter der Schaltung'); q.close()
    # Touch: Leiste waagrecht, überdeckt keine Knöpfe; Antippen wirkt
    for n, ort in (('Monster', 'monsterarena'),):
        for w, h in ((844, 390), (1024, 768)):
            q = seite(n, w, h, has_touch=True, is_mobile=True); q.evaluate("o=>{T.start('solo',o);T.voll();T.bild(2)}", ort)
            z = q.evaluate("()=>{const l=document.querySelector('.kr-leiste').getBoundingClientRect(),s=[...document.querySelectorAll('#touch .t-knopf,.mo-auf')].filter(e=>getComputedStyle(e).display!=='none'&&e.getClientRects().length).filter(e=>{const r=e.getBoundingClientRect();return r.left<l.right-1&&r.right>l.left+1&&r.top<l.bottom-1&&r.bottom>l.top+1});return [document.querySelector('.kr-leiste').classList.contains('quer'),l.left>=0&&l.right<=innerWidth,s.map(e=>e.className+' '+e.textContent.slice(0,20))]}"); ok(z[0] and z[1] and not z[2], f'{n} Touch {w}×{h}: Leiste frei', z)
            q.tap('.kr-leiste [data-id="rakete"]'); ok(q.evaluate("()=>T.v()._kRakete>0"), f'{n} Touch {w}×{h}: Antippen zündet'); ok(not q.F, f'{n} Touch: keine Fehler', q.F[:2]); q.close()
    # zwei Spieler auf einem Touch-Gerät: Leisten überdecken keine Bedienknöpfe
    for n, ort in (('Monster', 'monsterarena'), ('Monster', 'wiese')):
        for w, h in ((844, 390), (1024, 768)):
            q = seite(n, w, h, has_touch=True, is_mobile=True); q.evaluate("o=>{T.start('zwei',o,1);T.voll();T.bild(2)}", ort)
            z = q.evaluate("()=>[...document.querySelectorAll('.kr-leiste')].map(L=>{const l=L.getBoundingClientRect(),m=innerWidth/2;return [l.left>=0&&l.right<=innerWidth&&(l.right<=m||l.left>=m),[...document.querySelectorAll('#touch .t-knopf')].filter(e=>getComputedStyle(e).display!=='none'&&e.getClientRects().length).filter(e=>{const r=e.getBoundingClientRect();return r.left<l.right-1&&r.right>l.left+1&&r.top<l.bottom-1&&r.bottom>l.top+1}).map(e=>e.className)]})"); ok(len(z) == 2 and all(x[0] and not x[1] for x in z), f'{n}/{ort} Touch zu zweit {w}×{h}: Leisten frei', z); q.screenshot(path=f'/tmp/kr2t_{n}_{ort}_{w}.png'); q.close()
    b.close()
print('ALLES GUT' if not schlecht else f'{schlecht} FEHLER'); raise SystemExit(1 if schlecht else 0)
