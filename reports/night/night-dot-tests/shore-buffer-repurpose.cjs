const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{performance}=require('perf_hooks'),{execFileSync}=require('node:child_process');
const DOT=process.env.NIGHT_DOT||process.cwd(),BASE=process.env.NIGHT_BASE||'/tmp/night-base-2439',THREE=require(path.join(DOT,'game/three.min.js'));
const HX=-25076,HS=49152,MN=6144,st=HS/MN;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const hashI=(i,j,k=0)=>{let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(k|0,974634777);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
function source(s){const a=s.indexOf('  const C = 64'),b=s.indexOf('  So.bank =',a);assert.ok(a>=0&&b>a);return s.slice(a,b);}
const old=source(fs.readFileSync(path.join(BASE,'game/shore.js'),'utf8')),neo=source(fs.readFileSync(path.join(DOT,'game/shore.js'),'utf8')),prev=source(execFileSync('git',['-C',DOT,'show','cf8c4eb1f70649e5abbe0761e53c08d92ac77933:game/shore.js'],{encoding:'utf8'}));
function fixture(){const mask=new Uint8Array(MN*MN);for(let j=0;j<MN;j++){const coast=MN/2+Math.floor(44*Math.sin(j/130)+18*Math.cos(j/55));for(let i=coast;i<MN;i++)mask[j*MN+i]=i<coast+16?1:((i+j)%77<8?2:1);}
  const ring=[-300,-21000,13000,-21000,13000,21000,400,21000,80,11500,-60,0,100,-11500];
  return {mask,d:{land:[[ring]],rivers:{},rail:[],roads:[]}};}
const data=fixture();
function run(src){const mask=data.mask.slice(),d=structuredClone(data.d),So={},Pl={ROWS:[],RB:[]},Vs={P0:{towerbridge:[17000,17000,0,0,200],orb:[18000,18000,0,0,200]},A:[16000,16000],B:[17000,16000],LK:[[19000,19100],[17000,17100]]},Bc={W:112,k:(x,z)=>Math.abs(x)<900&&Math.abs(z)<3500?.8:0},G={u:{tBk:{value:null}}},City={cls:(x,z)=>{const i=clamp(((x-HX)/st)|0,0,MN-1),j=clamp(((z-HX)/st)|0,0,MN-1);return mask[j*MN+i];}};
  let distanceArrays=0,reusedDistanceBytes=0;const trackedFloat32=new Proxy(Float32Array,{construct(target,args){const ar=Reflect.construct(target,args);if(ar.length===(MN>>1)**2){if(args[0] instanceof ArrayBuffer) reusedDistanceBytes+=ar.byteLength;else distanceArrays+=ar.byteLength;}return ar;}}); 
  new Function('Float32Array','HS' ,'HX','So','Pl','Vs','Bc','G','City','THREE','clamp','mix','ss','hashI','LL',src)(trackedFloat32,HS,HX,So,Pl,Vs,Bc,G,City,THREE,clamp,mix,ss,hashI,()=>[0,0]);
  const start=performance.now();So.make(d,mask,MN);const ms=performance.now()-start;
  const texture=G.u.tBk.value.image.data,points=[];
  for(let i=0;i<20000;i++){const x=HX+((i*991)%MN+.5)*st,z=HX+((i*503)%MN+.5)*st;points.push(So.w(x,z),So.w(x,z,1),So.sd(x,z))}
  So.free();return {mask,texture,points,d,dock:So.dock,distanceArrays,reusedDistanceBytes,ms};}
function verify(a,b){assert.ok(Buffer.from(a.mask.buffer).equals(Buffer.from(b.mask.buffer)));assert.ok(Buffer.from(a.texture.buffer).equals(Buffer.from(b.texture.buffer)));assert.deepEqual(a.points,b.points);assert.deepEqual(a.d,b.d);assert.deepEqual(a.dock,b.dock);}
const a=run(old),b=run(neo),p=run(prev);verify(a,b);verify(p,b);
let prevMs=[],newMs=[];
for(let i=0;i<3;i++){let x=i%2?run(neo):run(prev),y=i%2?run(prev):run(neo);verify(a,x);verify(a,y);prevMs.push((i%2?y:x).ms);newMs.push((i%2?x:y).ms);}
console.log(JSON.stringify({size:MN,maskBytes:a.mask.byteLength,textureBytes:a.texture.byteLength,shoreSampleValues:a.points.length,outlineNumbers:a.d.land.reduce((n,g)=>n+g.reduce((n,r)=>n+r.length,0),0),identical:true,oldDistanceBytes:p.distanceArrays,newDistanceBytes:b.distanceArrays,reusedDistanceBytes:b.reusedDistanceBytes,baselineMs:a.ms,latestFirstMs:b.ms,prevMs,newMs,pass:true}));
