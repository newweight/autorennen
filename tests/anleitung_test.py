# Anleitung (23.12.2026) in allen vier Spielen: Knopf im Menü und in der Pause, alle Kapitel, Tasten ausprobieren, Ansichten wie im Spiel, Strecke übernehmen, Quiz, Bilder da, kein Überlauf auf Handy/iPad, Spiel darunter reagiert nicht.
import os, sys
from playwright.sync_api import sync_playwright
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BILD = sys.argv[1] if len(sys.argv) > 1 else None; schlecht = 0
def ok(b, t):
    global schlecht
    if not b: schlecht += 1
    print(('ok   ' if b else 'FEHL ') + t, flush=True)
QUER = "()=>{const i=document.querySelector('.an-inhalt'),r=[...document.querySelectorAll('#an-fenster .an-kopf button,#an-fenster .an-inhalt button,#an-fenster .an-karte')].filter(e=>{const b=e.getBoundingClientRect();return b.right>innerWidth+1||b.left<-1});return [i.scrollWidth<=i.clientWidth+1,r.length]}"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    for n, wahl in (('Autorennen', 'wald'), ('Motorrad', 'mond'), ('Monster', 'dino'), ('LKW', 'alpen')):
        q = b.new_context(viewport={'width': 1280, 'height': 720}).new_page(); F = []; q.set_default_timeout(60000); q.on('pageerror', lambda e: F.append(str(e)[:200])); q.on('requestfailed', lambda r: F.append('fehlt ' + r.url[-60:]) if 'anleitung' in r.url else 0)
        q.goto('file://' + W + '/' + n + '.html'); q.wait_for_function("()=>window.Rennspiel&&Rennspiel.spiel"); q.wait_for_timeout(1500); q.evaluate("()=>{Rennspiel.Grafik.waehlen('normal')}")
        k = q.locator('#menue [data-anleitung]'); r = k.bounding_box(); ok(k.count() == 1 and r and r['y'] + r['height'] <= 721 and r['x'] + r['width'] <= 1281, f'{n}: Knopf im Menü sichtbar'); ok(q.evaluate("()=>document.querySelector('[data-anleitung]').classList.contains('an-ruf')"), f'{n}: leuchtet beim ersten Mal')
        if BILD: q.screenshot(path=f'{BILD}/an_{n}_menue.png')
        q.evaluate("()=>document.querySelector('#menue [data-anleitung]').click()"); ok(q.evaluate("()=>Rennspiel.Anleitung.offen"), f'{n}: öffnet')
        vor = q.evaluate("()=>JSON.stringify([Rennspiel.spiel.menue.schritt,Rennspiel.spiel.einstellungen])")
        KR = ('krass',) if n in ('Motorrad', 'Monster') else (); ok(q.locator('[data-an="blatt:krass"]').count() == len(KR), f'{n}: Kapitel „Krasse Tasten“ / „Stunt-Tasten“ ' + ('da' if KR else 'fehlt zu Recht'))
        for bl in ('ziel', 'tasten') + KR + ('sicht', 'strasse', 'strecken', 'einst', 'quiz'):
            q.click(f'[data-an="blatt:{bl}"]'); q.wait_for_timeout(120)
            if bl in ('strasse', 'einst', 'strecken', 'krass'):
                m = q.locator('.an-liste button').count(); leer = 0
                for i in range(m):
                    q.keyboard.press('ArrowDown'); q.wait_for_timeout(10); t = q.evaluate("()=>document.querySelector('.an-blatt').innerText"); leer += len(t) < 30 or 'undefined' in t
                q.wait_for_function("()=>[...document.querySelectorAll('.an-bild')].every(x=>x.complete&&x.naturalWidth>100)", timeout=9000); ok(m > 4 and not leer and q.locator('.an-liste button.gesehen').count() == m, f'{n}/{bl}: {m} Einträge, alle mit Text')
            if bl == 'krass':
                q.keyboard.press('4'); t = q.inner_text('.an-blatt'); ok(('Riese' in t and 'kostet 35' in t if n == 'Monster' else 'Superman' in t and 'kostet' not in t) and 'links 4, rechts 9' in t, f'{n}: Taste 4 zeigt die richtige Funktion und die Tasten zu zweit')
            if bl == 'tasten':
                for code in q.evaluate("()=>window.ANLEITUNG_TEXTE[window.MONSTER?'monster':window.LKW?'lkw':window.MOTORRAD?'motorrad':'autorennen'].tasten.eins.map(k=>k[0][0])"): q.keyboard.press(code)
                ok('kennst alle Tasten' in q.inner_text('.an-inhalt'), f'{n}: jede Taste leuchtet auf (auch Esc schließt dabei nicht)')
            if bl == 'sicht':
                s = []
                for i in range(4): s.append(q.evaluate("()=>document.querySelector('.an-bild').src.split('_').pop()")); q.keyboard.press('c')
                ok(s == [x + '.jpg' for x in q.evaluate("()=>Rennspiel.config.kamera.modi")], f'{n}: C zeigt die Ansichten in der Reihenfolge des Spiels {s}')
            z = q.evaluate(QUER); ok(z[0] and z[1] == 0, f'{n}/{bl}: nichts ragt heraus {z}')
            if BILD: q.wait_for_timeout(150); q.screenshot(path=f'{BILD}/an_{n}_{bl}.png')
        ok(vor == q.evaluate("()=>JSON.stringify([Rennspiel.spiel.menue.schritt,Rennspiel.spiel.einstellungen])"), f'{n}: Menü darunter bleibt unverändert')
        while q.locator('.an-frage').count() and q.locator('[data-an^="antwort"]').count():
            i = q.evaluate("()=>{const T=window.ANLEITUNG_TEXTE[window.MONSTER?'monster':window.LKW?'lkw':window.MOTORRAD?'motorrad':'autorennen'].quiz,f=document.querySelector('.an-frage').textContent;return T.find(x=>x[0]===f)[2]}"); q.click(f'[data-an="antwort:{i}"]'); q.keyboard.press('Enter'); q.wait_for_timeout(40)
        ok('Alles richtig' in q.inner_text('.an-quiz'), f'{n}: Quiz bis zum Ende')
        for w, hh in ((390, 844), (844, 390), (1024, 768)):
            q.set_viewport_size({'width': w, 'height': hh}); s = []
            for bl in ('ziel', 'tasten') + KR + ('sicht', 'strasse', 'strecken', 'einst'): q.click(f'[data-an="blatt:{bl}"]'); q.wait_for_timeout(60); z = q.evaluate(QUER); s += [] if z[0] and z[1] == 0 else [bl, z]
            ok(not s, f'{n}: passt auf {w}×{hh} {s}')
            if BILD: q.screenshot(path=f'{BILD}/an_{n}_{w}.png')
        q.set_viewport_size({'width': 1280, 'height': 720}); q.click('[data-an="blatt:strecken"]'); q.evaluate("id=>{const n=Rennspiel.trackCatalog.filter(t=>window.ANLEITUNG_TEXTE[window.MONSTER?'monster':window.LKW?'lkw':window.MOTORRAD?'motorrad':'autorennen'].strecken[t.id]).findIndex(t=>t.id===id);document.querySelector(`[data-an=\"wahl:${n}\"]`).click();document.querySelector('[data-an^=\"fahren\"]').click()}", wahl); q.wait_for_timeout(600)
        ok(q.evaluate("()=>window.MONSTER?Rennspiel.Monster.wahl:Rennspiel.spiel.einstellungen.streckeId") == wahl and not q.evaluate("()=>Rennspiel.Anleitung.offen"), f'{n}: „Diese Strecke nehmen“ stellt {wahl} ein'); ok(not q.locator('.an-ruf').count(), f'{n}: Knopf leuchtet danach nicht mehr')
        if n == 'LKW': ok(not q.locator('.m-welt:visible').count(), 'LKW: keine sinnlose Zeile „Welt“ mehr')
        q.keyboard.press('Shift+?'); q.wait_for_timeout(100); ok(q.evaluate("()=>Rennspiel.Anleitung.offen"), f'{n}: Taste ? öffnet'); q.click('[data-an="blatt:ziel"]'); q.keyboard.press('Escape'); ok(not q.evaluate("()=>Rennspiel.Anleitung.offen"), f'{n}: Esc schließt')
        q.evaluate("()=>{const S=Rennspiel.spiel;S.rennenStarten(Object.assign({},S.einstellungen,{modus:'solo'}))}"); q.wait_for_timeout(1500); q.evaluate("()=>Rennspiel.spiel.pauseSetzen(true)"); q.wait_for_timeout(300); q.click('#pause [data-anleitung]'); q.click('[data-an="blatt:strecken"]'); ok(q.evaluate("()=>Rennspiel.Anleitung.offen") and not q.locator('[data-an^="fahren"]').count(), f'{n}: auch in der Pause (dort ohne Streckenwechsel)'); q.keyboard.press('Escape'); ok(q.evaluate("()=>Rennspiel.spiel.pausiert&&!Rennspiel.Anleitung.offen"), f'{n}: danach weiter Pause')
        ok(not F, f'{n}: keine Fehler {F[:3]}'); q.context.close()
    b.close()
print('FEHLER: %d' % schlecht if schlecht else 'ALLES GUT'); sys.exit(1 if schlecht else 0)
