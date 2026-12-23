# Große Monster-Arena online im echten Browser: Lieferungen, Hubschrauber, Aufgaben und platte Autos sind auf beiden Bildschirmen gleich.
import os, sys, socket, subprocess, time
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0
def ok(b, t):
    global schlecht
    print(('ok   ' if b else 'FEHL ') + t, flush=True); schlecht += 0 if b else 1
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen(['node', W + '/server/server.js', '--port', str(port), '--host', '127.0.0.1', '--motorrad'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(2.5); U = 'http://127.0.0.1:%d/Monster.html' % port
Z = "()=>{const S=Rennspiel.spiel,M=Rennspiel.Monster,w=M.show;if(!w||!w.lief)return null;const da={};w.autos.forEach(a=>{if(a.lager&&!a.weg&&a.typ!=='transport')da[a.nr]=[Math.round(a.x*10)/10,Math.round(a.z*10)/10,a.fall]});return {da,lkw:w.lief.lkw.some(q=>q.ph>0),heli:w.lief.heli.some(q=>q.nr>=0),typ:w.auf.i,auf:M.aufgabenText(w,S.online.du||0),raster:w.autos.map(a=>a.weg?2:a.platt?1:0).join('')}}"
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
        N = {'gas': 1, 'bremse': 0, 'lenkung': .3}; h.evaluate(STEUER, N); g.evaluate(STEUER, {'gas': .8, 'bremse': 0, 'lenkung': -.3})
        neu = heli = lkw = gleich = auf = 0; ab = []; n = 0; t0 = time.time()
        while time.time() - t0 < 70:
            h.wait_for_timeout(1000); a, c = h.evaluate(Z), g.evaluate(Z)
            if not a or not c: continue
            n += 1; da = [i for i in a['da'] if i in c['da']]; neu = max(neu, len(da)); heli += a['heli'] and c['heli']; lkw += a['lkw'] and c['lkw']; auf += bool(a['auf']) and bool(c['auf']); gleich += a['typ'] == c['typ']
            ab += [max(abs(a['da'][i][0] - c['da'][i][0]), abs(a['da'][i][1] - c['da'][i][1])) for i in da if a['da'][i][2] <= 0 and c['da'][i][2] <= 0]
        ok(neu >= 8, f'gelieferte Autos stehen auf beiden Bildschirmen: {neu}'); ok(bool(ab) and max(ab) < .3, f'an derselben Stelle (größte Abweichung {max(ab or [99])} m)'); ok(lkw > 3 and heli > 3, f'Transporter {lkw}× und Hubschrauber {heli}× bei beiden unterwegs (von {n})'); ok(auf > n * .5 and gleich > n * .8, f'Aufgabe bei beiden sichtbar {auf}×, gleiche Aufgabe {gleich}× (von {n})'); ok(a['raster'] == c['raster'] or sum(x != y for x, y in zip(a['raster'], c['raster'])) <= 2, 'platt/weg gleich'); h.screenshot(path='/tmp/mo_h.png')
        ok(not F, f'keine Fehler {F[:3]}')
        b.close()
finally: srv.kill()
print('FEHLER: %d' % schlecht if schlecht else 'ALLES GUT'); sys.exit(1 if schlecht else 0)
