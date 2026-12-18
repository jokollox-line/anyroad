"""Run in malta-highway with playwright and three@0.169.0 installed."""
import http.server, os, threading, json
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
os.chdir(root)
three=Path(os.environ.get('THREE_DIR','node_modules/three')).resolve()
with http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':960,'height':600})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://cdn.jsdelivr.net/npm/three@0.169.0/**',lambda r:r.fulfill(
        path=three/r.request.url.split('0.169.0/')[1],content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'}))
    page.goto(f'http://127.0.0.1:{server.server_port}/?qa=1',wait_until='domcontentloaded')
    page.locator('[data-new="0"]').click()
    page.locator('[data-main="0"]').click()
    page.wait_for_function("window.__maltaQA?.().world==='geo' && window.__maltaQA().frames>30",timeout=180000)
    q=page.evaluate('window.__maltaQA()')
    count=sum(p['id'].startswith('osm:') for p in q['geoPOIs'])
    print(count,q['worldPlan'],q['frameSummary'],q['draws'],q['triangles'])
    assert count>=50 and q['worldPlan']['mapped']>0 and q['worldPlan']['landmarks']>0
    assert q['assets']['failed']==0 and q['assets']['available']==len(json.loads((root/'assets/config/assets.json').read_text())['assets'])
    page.click('#phoneToggle')
    page.click('#geoFind')
    page.fill('#findPlace','Lidl')
    page.locator('#matches button').first.click()
    assert page.evaluate('window.__maltaQA().routeDistance')>0
    assert not errors,errors
    browser.close()
    server.shutdown()
