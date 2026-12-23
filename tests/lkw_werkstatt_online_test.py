# LKW online im echten Browser (23.12.2026): zwei Seiten, echter Server. Unfall → Zustand sinkt bei beiden, Werkstatt rufen, Reparatur, Weiterfahren, Ergebnis mit Gesamtindex.
import os, sys, socket, subprocess, time
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0
def ok(b, t):
    global schlecht
    print(('ok   ' if b else 'FEHL ') + t, flush=True); schlecht += 0 if b else 1
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen(['node', W + '/server/server.js', '--port', str(port), '--host', '127.0.0.1', '--motorrad'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(2.5); U = 'http://127.0.0.1:%d/LKW.html' % port
Z = "()=>{const S=Rennspiel.spiel,o=S.online;return S.rennen&&{du:o.du,z:S.rennen.zustand,l:S.fahrzeuge.map(f=>{const k=f.vehicle.lkw;return k&&[Math.round(k.heil*100),k.rep,!!k.arbeit,Math.round(f.vehicle.vLaengs*10)/10,!!(f._werk&&f._werk.alle.visible)]})}}"
STEUER = "c=>{const s=Rennspiel.spiel;s.input.steuerung=n=>n===0?c:{gas:0,bremse:0,lenkung:0}}"
LOBBY = "()=>{const u=Rennspiel.spiel.menue.onlineUi;return u&&u.lobby&&u.ansicht==='lobby'}"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); F = []
        def seite(u):
            q = b.new_context(viewport={'width': 480, 'height': 270}).new_page(); q.on('pageerror', lambda e: F.append(str(e)[:200])); q.on('console', lambda m: F.append(m.text[:200]) if m.type == 'error' and 'favicon' not in m.text and '404' not in m.text else 0); q.add_init_script("try{localStorage.setItem('rennspiel.grafik','normal')}catch(e){}"); q.goto(u); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel", timeout=60000); q.wait_for_timeout(700); q.evaluate("()=>Rennspiel.Grafik.auto&&Rennspiel.Grafik.waehlen('normal')"); return q
        h = seite(U); h.keyboard.press('KeyO'); h.wait_for_timeout(500); h.click('[data-a="erstellen"]'); h.wait_for_function(LOBBY, timeout=15000); code = h.evaluate("()=>Rennspiel.spiel.menue.onlineUi.lobby.code")
        g = seite(U + '?raum=' + code); g.wait_for_timeout(800)
        if not g.evaluate(LOBBY): g.keyboard.press('Enter')
        g.wait_for_function(LOBBY, timeout=20000); g.click('[data-a="bereit"]'); h.wait_for_timeout(600); h.click('[data-a="start"]')
        for q in (h, g): q.wait_for_function("()=>Rennspiel.spiel.zustand==='online'&&Rennspiel.spiel.rennen&&Rennspiel.spiel.rennen.gasErlaubt", timeout=90000)
        du = h.evaluate("()=>Rennspiel.spiel.online.du"); h.evaluate(STEUER, {'gas': 1, 'bremse': 0, 'lenkung': 0}); g.evaluate(STEUER, {'gas': .4, 'bremse': 0, 'lenkung': 0}); h.wait_for_timeout(4500); h.evaluate(STEUER, {'gas': 1, 'bremse': 0, 'lenkung': .45})
        t0 = time.time()
        while time.time() - t0 < 25 and h.evaluate(Z)['l'][du][0] > 95: h.wait_for_timeout(200)
        h.evaluate(STEUER, {'gas': 0, 'bremse': 0, 'lenkung': 0}); h.wait_for_timeout(700); a, c = h.evaluate(Z), g.evaluate(Z); ok(a['l'][du][0] <= 95 and abs(a['l'][du][0] - c['l'][du][0]) <= 2, f"Unfall in die Bande: Zustand {a['l'][du][0]} % beim Host, {c['l'][du][0]} % beim Gast")
        h.keyboard.press('Enter'); h.wait_for_timeout(1500); a, c = h.evaluate(Z), g.evaluate(Z); ok(a['l'][du][1] >= 0 and c['l'][du][1] >= 0 and a['l'][du][4] and c['l'][du][4], f"Werkstatt-LKW fährt bei beiden an {a['l'][du]} {c['l'][du]}")
        arb = False; t0 = time.time()
        while time.time() - t0 < 25:
            a, c = h.evaluate(Z), g.evaluate(Z); arb = arb or (a['l'][du][2] and c['l'][du][2])
            if a['l'][du][0] >= 100 and a['l'][du][1] < 0: break
            h.wait_for_timeout(150)
        h.wait_for_timeout(500); c = g.evaluate(Z); ok(a['l'][du][0] >= 100 and c['l'][du][0] >= 99, f"repariert: Host {a['l'][du][0]} %, Gast sieht {c['l'][du][0]} %"); ok(arb, 'Team arbeitet auf beiden Bildschirmen')
        ok(not F, f'keine Fehler {F[:3]}')
        r = h.evaluate("""()=>{const o=Rennspiel.spiel.online,t=Rennspiel.spiel.rennen.teilnehmer;o.ergebnisEmpfangen({t:'ergebnis',runden:2,zeilen:t.map((x,i)=>({platz:i+1,nr:x.nr,name:x.name,mensch:true,autoId:Rennspiel.spiel.fahrzeuge[x.nr].auto.id,zeit:120+i,beste:60,runden:2,lkw:{n:8,p:90-i*5,w:[100-i*3,90,80],ok:1,st:''}}))});return new Promise(r=>setTimeout(()=>{const e=document.querySelector('.on-ergebnis .lw-tafel');r(e?e.innerText.replace(/\\s+/g,' ').slice(0,420):null)},400))}"""); ok(bool(r) and 'Gesamt' in r, f'Ergebnistafel mit Treppchen: {r}'); b.close()
finally: srv.kill()
print('FEHLER: %d' % schlecht if schlecht else 'ALLES GUT'); sys.exit(1 if schlecht else 0)
