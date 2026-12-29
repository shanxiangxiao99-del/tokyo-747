import sys,time,threading,functools,http.server,json,collections
from playwright.sync_api import sync_playwright
D,port,q,scene=sys.argv[1],int(sys.argv[2]),sys.argv[3],sys.argv[4]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(H,directory=D));threading.Thread(target=s.serve_forever,daemon=True).start()
SC={'draw':"S.pos.set(-3000,26,-3300);Hr.pit=0;KD('Shift');KD('w');for(let i=0;i<300;i++){S.pos.y=26;Hr.pit=0;Hr.hp=100;if(i%130===0)Hr.yaw+=1.3;LAB.tick(1)};KU('Shift');KU('w')",'sprint':"S.pos.set(-3000,26,-3300);Hr.pit=0;KD('Shift');KD('w');for(let i=0;i<N;i++){S.pos.y=26;Hr.pit=0;Hr.hp=100;Hr.dead=0;if(i%130===0)Hr.yaw+=1.3;LAB.tick(1)};KU('Shift');KU('w')",
 'fuse':"S.pos.set(-1700,58,-2500);Hr.cd={};KD('q');LAB.tick(2);KU('q');LAB.tick(40);KD('r');LAB.tick(2);KU('r');for(let i=0;i<N;i++)LAB.tick(1)",
 'dom':"Hr.ult2=100;S.pos.set(3000,58,-1700);LAB.tick(5);KD('v');LAB.tick(2);KU('v');for(let i=0;i<N;i++)LAB.tick(1)"}
def rep(p,n):
    nodes={x['id']:x for x in p['nodes']};dt=p['timeDeltas'];selfs=collections.Counter()
    for i,d in zip(p['samples'],dt):selfs[i]+=d
    f=collections.Counter()
    for i,t in selfs.items():
        c=nodes[i]['callFrame'];f[(c['functionName'] or '(anon)',c['url'].split('/')[-1],c['lineNumber']+1)]+=t
    tot=sum(f.values())
    print('total ms/step %.2f'%(tot/1000/n))
    for (a,b,c),t in f.most_common(60):print('%7.3f %s %s:%d'%(t/1000/n,a,b,c))
def heap(h,n):
    f=collections.Counter()
    def w(x):
        c=x['callFrame'];f[(c['functionName'] or '(anon)',c['url'].split('/')[-1],c['lineNumber']+1)]+=x['selfSize']
        for k in x['children']:w(k)
    w(h['head']);tot=sum(f.values());print('ALLOC kB/step %.0f'%(tot/1024/n))
    for (a,b,c),t in f.most_common(45):print('%8.1f %s %s:%d'%(t/1024/n,a,b,c))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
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
    c=g.context.new_cdp_session(g);N=int(sys.argv[5]) if len(sys.argv)>5 else 400
    c.send('Profiler.enable');c.send('Profiler.setSamplingInterval',{'interval':500});c.send('Profiler.start')
    g.evaluate("()=>{const N=%d;%s}"%(N,SC[scene]))
    if scene=='draw':
        c.send('Profiler.stop');c.send('Profiler.start');fr0=g.evaluate('Fx.fn=0,1');n=g.evaluate("()=>{let n=0;const T=window.__TK_TEST||0;for(let i=0;i<40;i++){LAB.tick(1);G.test.render(0.016);n++}return n}");rep(c.send('Profiler.stop')['profile'],n);b.close();sys.exit()
    rep(c.send('Profiler.stop')['profile'],N)
    c.send('HeapProfiler.enable');c.send('HeapProfiler.startSampling',{'samplingInterval':16384,'includeObjectsCollectedByMajorGC':True,'includeObjectsCollectedByMinorGC':True})
    g.evaluate("()=>{const N=%d;%s}"%(N//2,SC[scene]))
    heap(c.send('HeapProfiler.stopSampling')['profile'],N//2)
    b.close()
