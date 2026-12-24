# 24.12.2026: Das getunte Fahrzeug sieht online jeder (Auto, Motorrad, LKW, Monster). Host baut um, Gast nicht; Fahrerwechsel in der Lobby; Unsinn vom Client wird am Server verworfen.
import os, sys, socket, subprocess, time
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); schlecht = 0; B = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
def ok(b, t, i=''):
    global schlecht
    print(('ok   ' if b else 'FEHL ') + t, i, flush=True); schlecht += 0 if b else 1
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen(['node', W + '/server/server.js', '--port', str(port), '--host', '127.0.0.1', '--motorrad'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(2.5)
LOBBY = "()=>{const u=Rennspiel.spiel.menue.onlineUi;return u&&u.lobby&&u.ansicht==='lobby'}"
TEILE = "()=>Rennspiel.spiel.fahrzeuge.slice(0,2).map(f=>{let k=0;f.mesh.traverse(o=>{if(o.name==='pimpTeil')k++});return [f.auto.id,!!f.pimp,k,f.pimp&&f.pimp.l?Object.keys(f.pimp.l).length:0]})"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for n in (sys.argv[2].split(',') if len(sys.argv) > 2 else ('Autorennen', 'Motorrad', 'LKW', 'Monster')):
            F = []; U = 'http://127.0.0.1:%d/%s.html' % (port, n)
            def seite(u):
                q = b.new_context(viewport={'width': 640, 'height': 400}).new_page(); q.on('pageerror', lambda e: F.append(str(e)[:200])); q.on('console', lambda m: F.append(m.text[:200]) if m.type == 'error' and 'favicon' not in m.text and '404' not in m.text else 0)
                q.add_init_script("try{localStorage.setItem('rennspiel.grafik','normal')}catch(e){}"); q.goto(u, timeout=120000); q.wait_for_function('()=>window.Rennspiel&&Rennspiel.spiel', timeout=90000); q.wait_for_timeout(900); return q
            h = seite(U); h.evaluate("()=>{const R=Rennspiel,P=R.Pimp,e=R.spiel.einstellungen,g=window.MONSTER?'dach':window.MOTORRAD||window.LKW?'auspuff':'heck';P.setzen(e.fahrer[0],e.autoIds[0],'frei',{lack:P.TEILE.lack[1].id,[g]:P.TEILE[g][1].id})}")
            h.keyboard.press('KeyO'); h.wait_for_timeout(500)
            if not h.locator('[data-a="erstellen"]').count():
                k = h.locator('[data-a="online"]').first; k.click(); h.wait_for_timeout(400)
                if not h.locator('[data-a="erstellen"]').count(): h.keyboard.press('Enter'); h.wait_for_timeout(500)
            h.click('[data-a="erstellen"]'); h.wait_for_function(LOBBY, timeout=15000); code = h.evaluate("()=>Rennspiel.spiel.menue.onlineUi.lobby.code")
            g = seite(U + '?raum=' + code); g.wait_for_timeout(600)
            if not g.evaluate(LOBBY): g.keyboard.press('Enter')
            g.wait_for_function(LOBBY, timeout=20000)
            # Unsinn: zu lang, falsche Zeichen, falsche Art – darf weder Server noch Host stören
            g.evaluate("()=>{const v=Rennspiel.spiel.menue.onlineUi.verb;v.senden({t:'wahl',look:{lack:'<b>x</b>',heck:'a'.repeat(300),__proto__x:1,nr:-5}});v.senden({t:'wahl',look:'quatsch'});v.senden({t:'wahl',look:[1,2]})}"); g.click('[data-a="bereit"]'); h.wait_for_timeout(600); h.click('[data-a="start"]')
            for q in (h, g): q.wait_for_function("()=>Rennspiel.spiel.zustand==='online'&&Rennspiel.spiel.rennen&&Rennspiel.spiel.rennen.gasErlaubt", timeout=90000)
            a, c = h.evaluate(TEILE), g.evaluate(TEILE); z = 1 if n == 'Monster' else 0      # Monster Show: der eigene Truck steht auf jedem Bildschirm vorn
            ok(a[0][1] and c[z][1] and a[0][2] == c[z][2] and not a[1][1] and not c[1 - z][1], f'{n}: Host sieht sein getuntes Fahrzeug, der Gast sieht es auch', [a, c]); g.wait_for_timeout(1500); g.screenshot(path=f'{B}/ol_{n}.png'); ok(not F, f'{n}: keine Fehler', F[:3]); h.context.close(); g.context.close()
        b.close()
finally: srv.kill()
print('FEHLER: %d' % schlecht if schlecht else 'ALLES GUT'); sys.exit(1 if schlecht else 0)
