import sys,asyncio,http.server,threading
from playwright.async_api import async_playwright
D='/home/claude/tk/mh/view/'
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=D,**k)
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);pt=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
async def go(page,W,H,out,js):
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
        pg=await b.new_page(viewport={'width':W,'height':H});pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:600]));pg.on('console',lambda m:print(m.text[:600]) if m.type=='error' else None)
        await pg.goto(f'http://127.0.0.1:{pt}/{page}');print(await pg.evaluate(js));await pg.screenshot(path=out,timeout=200000);await b.close()
asyncio.run(go(sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5]))
