const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const DOT=process.env.NIGHT_DOT||process.cwd(),THREE=require(path.join(DOT,'game/three.min.js'));
const BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',s=fs.readFileSync(path.join(DOT,'game/shore.js'),'utf8');
function source(root){const s=fs.readFileSync(path.join(root,'game/shore.js'),'utf8'),a=s.indexOf('  So.bank ='),b=s.indexOf("    const VC = 'varying",a);assert.ok(a>=0&&b>a);return s.slice(a,b)+'return {g,RK};};';}
const old=source(BASE),neo=source(DOT);
assert.notEqual(old,neo);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,hashI=(i,j,k)=>{let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(k|0,974634777);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const Bc={k:(x,y)=>Math.sin(x/143)>.8?.5:0};
const So={w:(x,y)=>Math.sin(x/126)*.5+.5};
const a=s.indexOf("  const LT ="),b=s.indexOf("  So.w =",a);assert.ok(a>=0&&b>a);const makeN2=new Function("hashI","mix",s.slice(a,b)+"return n2;");
const fn=src=>r=>new Function('THREE','So','Bc','n2','hashI','mix','clamp',src+'return So.bank;')(THREE,{...So},Bc,makeN2(hashI,mix),hashI,mix,clamp)(r);
let p=fn(old),q=fn(neo);
const rings=(n,m)=>Array.from({length:m},(_,j)=>Array.from({length:n},(_,i)=>({x:Math.cos(i/n*Math.PI*2)*(200+j*80)+j*20,y:Math.sin(i/n*Math.PI*2)*(170+j*60)})));
let bytes=0,verts=0,rocks=0;
for(const r of [[],[[]],rings(1,1),rings(3,4),rings(13,7),rings(512,6),rings(10000,5)]){const a=p(r),b=q(r);if(!a||!b){assert.equal(a,b);continue}for(const k of Object.keys(a.g.attributes)){const x=a.g.attributes[k],y=b.g.attributes[k];assert.equal(x.itemSize,y.itemSize);assert.ok(Buffer.from(x.array.buffer).equals(Buffer.from(y.array.buffer)));bytes+=x.array.byteLength;}assert.equal(a.g.index.array.constructor,b.g.index.array.constructor);assert.ok(Buffer.from(a.g.index.array.buffer).equals(Buffer.from(b.g.index.array.buffer)));bytes+=a.g.index.array.byteLength;assert.deepEqual(a.RK,b.RK);verts+=a.g.attributes.position.count;rocks+=a.RK.length/4;}
const cases=[rings(512,6),rings(10000,5)],run=f=>{let t=performance.now();for(const r of cases)f(r);return performance.now()-t};run(p);run(q);let oldMs=[],newMs=[];for(let i=0;i<6;i++){let a=i%2?run(q):run(p),b=i%2?run(p):run(q);oldMs.push(i%2?b:a);newMs.push(i%2?a:b);}console.log(JSON.stringify({bytes,verts,rocks,identical:true,oldMs,newMs,pass:true}));;
