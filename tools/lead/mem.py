import sys,time,threading,functools,http.server,json,collections
from playwright.sync_api import sync_playwright
D,port,q=sys.argv[1],int(sys.argv[2]),sys.argv[3]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(H,directory=D));threading.Thread(target=s.serve_forever,daemon=True).start()
def top(h,n=30):
    f=collections.Counter()
    def w(x):
        c=x['callFrame'];f[(c['functionName'] or '(anon)',c['url'].split('/')[-1],c['lineNumber']+1)]+=x['selfSize']
        for k in x['children']:w(k)
    sys.setrecursionlimit(20000);w(h['head']);print('  live sampled MB %.0f'%(sum(f.values())/1e6))
    for (a,b,c),t in f.most_common(n):print('  %8.2f %s %s:%d'%(t/1e6,a,b,c),flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--js-flags=--max-old-space-size=6000'])
    g=b.new_page(viewport={"width":480,"height":270});g.on('pageerror',lambda e:print('PAGEERR',str(e)[:300],flush=True))
    g.goto(f'http://127.0.0.1:{port}/game/index.html?lab=1&q={q}&profile=0',timeout=300000)
    t=time.time()
    while time.time()-t<600:
        time.sleep(3)
        try:
            if g.evaluate("document.title.includes('LAB READY')"):break
        except Exception:pass
    print('ready',int(time.time()-t),flush=True)
    g.evaluate(open('/tmp/jet.js').read())
    c=g.context.new_cdp_session(g);c.send('Performance.enable');c.send('HeapProfiler.enable')
    def mem(n):
        c.send('HeapProfiler.collectGarbage');m={x['name']:x['value'] for x in c.send('Performance.getMetrics')['metrics']};u=c.send('Runtime.getHeapUsage')
        print(n,'heap MB %.0f'%(m['JSHeapUsedSize']/1e6),{k:round(v/1e6) for k,v in u.items()},flush=True)
    mem('start')
    c.send('HeapProfiler.startSampling',{'samplingInterval':65536})
    for i,(x,z) in enumerate([(-1700,-2500),(5200,-3300),(-9500,9500)]):
        g.evaluate("async([x,z])=>{Hr.hp=100;S.pos.set(x,58,z);LAB.tick(20);Hr.cd={};KD('q');LAB.tick(2);KU('q');LAB.tick(40);KD('r');LAB.tick(2);KU('r');for(let i=0;i<700;i++){Hr.hp=100;Hr.dead=0;LAB.tick(1);if(i%100===0)await new Promise(r=>setTimeout(r,0))}}",[x,z])
        mem('nuke %d'%(i+1))
    top(c.send('HeapProfiler.getSamplingProfile')['profile'])
    b.close()
