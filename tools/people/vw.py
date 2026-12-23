"""look at meshes: vw.shot('name', meshes, views)"""
import sys,json,os,asyncio,http.server,threading,numpy as np
D='/home/claude/tk/mh/view/'
def put(name,L):
    B=bytearray();J=[]
    def a(x,t):
        while len(B)%4:B.append(0)
        o=len(B);B.extend(np.ascontiguousarray(x,dtype=t).tobytes());return o
    for m,k in L:
        d=dict(nv=len(m.p),ni=m.I.size,p=a(m.p,'f4'),n=a(m.n,'f4'),uv=a(np.c_[m.uv[:,0],m.uv[:,1]],'f4'),i=a(m.I,'u4'))
        if hasattr(m,'c') and not k.get('nocol'):d['c']=a(m.c,'f4')
        d.update(k);J.append(d)
    open(D+name+'.bin','wb').write(B);json.dump(J,open(D+name+'.json','w'))
def shots(jobs):
    """jobs: (name, W, H, views, options, out)"""
    from playwright.async_api import async_playwright
    class Q(http.server.SimpleHTTPRequestHandler):
        def __init__(s,*a,**k):super().__init__(*a,directory=D,**k)
        def log_message(s,*a):pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);pt=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
    async def go():
        async with async_playwright() as p:
            b=await p.chromium.launch(args=['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
            for n,W,H,v,o,out in jobs:
                pg=await b.new_page(viewport={'width':W,'height':H});pg.on('pageerror',lambda e:print('ERR',e));pg.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None)
                await pg.goto(f'http://127.0.0.1:{pt}/index.html');r=await pg.evaluate('([a,b,c,d,e])=>show(a,b,c,d,e)',[n,W,H,v,o]);print(n,'tris',int(r));await pg.screenshot(path=out,timeout=200000);await pg.close()
            await b.close()
    asyncio.run(go());srv.shutdown()
def link(p):
    """make a file of the assets visible to the page"""
    n='t_'+os.path.basename(p)
    if not os.path.exists(D+n):os.symlink(p,D+n)
    return n
