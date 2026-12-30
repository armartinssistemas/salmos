import sys, subprocess, re
from pathlib import Path
raiz = Path(__file__).resolve().parents[2]
sys.path.insert(0,str(raiz/'docs'/'.tools'))
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

som = subprocess.check_output([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-f','lavfi','-i','sine=duration=8','-f','mp3','-'])
site = 'https://teste.invalid/salmos/'
def servir(route):
    url = route.request.url
    if url.startswith(site):
        nome = url.split('?')[0].split('/')[-1] or 'index.html'
        texto = (raiz/'pages'/nome).read_text(encoding='utf-8-sig')
        if nome == 'salmos.js':
            texto = re.sub('const audioBaseUrl = .*?;',f'const audioBaseUrl = "{base}";',texto)
        route.fulfill(body=texto,content_type='text/html; charset=utf-8' if nome.endswith('html') else 'application/javascript; charset=utf-8')
    else:
        pedidos.append(url)
        if '002.mp3' in url:
            return route.fulfill(status=404)
        inicio = int(route.request.headers.get('range','bytes=0-').split('=')[1].split('-')[0])
        route.fulfill(status=206,body=som[inicio:],content_type='audio/mpeg',
                      headers={'Accept-Ranges':'bytes','Content-Length':str(len(som)-inicio),
                               'Content-Range':f'bytes {inicio}-{len(som)-1}/{len(som)}'})
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    for largura,altura in [(320,568),(844,390),(1280,800)]:
        base = f'https://host{largura}.invalid/audios/'
        page = browser.new_page(viewport=dict(width=largura,height=altura),is_mobile=largura<1000)
        page.set_default_timeout(6000)
        pedidos = []
        page.route('**/*',servir)
        page.goto(site)
        assert page.evaluate('indiceDoDia(new Date(2026,0,1))===0 && indiceDoDia(new Date(2024,2,1))===60 && indiceDoDia(new Date(2026,4,31))===0')
        assert page.evaluate('salmos.length===150 && salmos.every((s,i)=>s.id==="salmo-"+String(i+1).padStart(3,"0") && s.arquivo==="salmo"+String(s.gravacao).padStart(3,"0")+".mp3")')
        for s in page.evaluate('salmos.filter(s=>s.numero!==s.gravacao).slice(-1)'):
            page.goto(site+'?id='+s['id'])
            assert page.inner_text('h1') == 'Salmo '+str(s['gravacao'])
            assert page.evaluate('audio.src') == base+s['arquivo']
            assert page.input_value('select') == s['id']
            assert str(s['numero']) in page.inner_text('#substituicao')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.goto(site+'?id=erro')
        assert 'inválido' in page.inner_text('p')
        page.select_option('select','salmo-023')
        page.wait_for_url('**/?id=salmo-023')
        assert page.inner_text('h1')=='Salmo 23' and not pedidos
        assert page.is_hidden('#substituicao')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.locator('audio').evaluate('a=>a.play()')
        page.wait_for_function('audio.currentTime>0')
        page.evaluate('audio.pause(); audio.currentTime=3')
        page.wait_for_function('audio.paused && audio.currentTime>=2.9')
        page.evaluate('audio.currentTime=1')
        page.wait_for_function('Math.abs(audio.currentTime-1)<0.1 && !audio.seeking')
        assert pedidos[0]==base+'salmo023.mp3'
        page.goto(site+'?id=salmo-002')
        page.evaluate('audio.play().catch(()=>{})')
        page.wait_for_selector('button:visible')
        print(largura,'OK')
        page.close()
    browser.close()
