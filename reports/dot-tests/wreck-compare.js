const BASE = process.env.TOKYO_BASE || '/tmp/tokyo-base', DOT = process.env.TOKYO_DOT || process.cwd();
const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require(DOT + '/game/three.min.js');
const V3=(...a)=>new THREE.Vector3(...a),Q=()=>new THREE.Quaternion();
function load(path){
 const s=fs.readFileSync(path,'utf8'),section=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
 const events=[],Wr={B:[],J:[],t:0,t0:undefined,hard:false,air:false,on:true,broken:0};
 let seed=777;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
 const code=section('  const t0 = V3(),','  const PART =')+
 section('  const joint =','  Wr.make =')+
 section('  const push =','  const snap =')+
 section('  const spill =','  /* ---------- contact ---------- */')+
 section('  const lateral =','  /* a barrel')+
 section('  const sub =','  Wr.follow =').split('  Wr.')[0]; // sub has no Wr. at line start after its end except next declaration
 const subCode=section('  const sub =','  Wr.step =').split(/\n  Wr\.[^\n]+ =/)[0]; 
 const actual=code.slice(0,code.indexOf('  const sub ='))+subCode;
 const helpers=`const hitR={n:V3(0,1,0),pen:0.2,wet:false,sd:0,wall:0};
 const Ct={on:true}, Vs={nb:false}, GY=4, TAU=globalThis.Math.PI*2, VT={f:115,w:62,e:130,t:48,g:95}; 
 let hit=null; const point=(type,p,v,b,n)=>events.push([type,p.toArray(),v.toArray(),b.k,n?.toArray?.()]);
 const probe=(p,b)=>{if(!hit)return false;hitR.n.copy(hit.n);hitR.pen=hit.pen;hitR.wet=hit.wet;return true};
 const Dm={rub(){}}, Lo={gear:(b,p,v,n)=>point('gear',p,v,b,n)}, wind=()=>{};
 const snap=j=>{j.on=false;Wr.broken++};
 const pulp=(b,p,n,v)=>point('pulp',p,v,b,n), scar=(b,p,n,v)=>point('scar',p,v,b,n);
 const rn=()=>random()-.5, Math=Object.assign(Object.create(globalThis.Math),{random}); 
 Wr.ev=(k,p,v,b,x,n)=>events.push([k,p.toArray(),v.toArray(),b.k??'joint',typeof x==='number'?x:null,n?.toArray?.()]);
 Wr.shatter=(b,p,n,v)=>point('shatter',p,v,b,n);
 return {Wr,events,joint,sub,contact,setHit:h=>{hit=h}};`;
 return new Function('THREE','V3','Wr','events','random',actual+'\n'+helpers)(THREE,V3,Wr,events,random);
}
function body(k,i){return {k,on:true,rest:0,cr:0,L:6,z0:0,x:[2,2,3],c:V3(0,0,i),p:V3(i*.08,20+i*.01,i),q:Q().setFromAxisAngle(V3(0,1,0),i*.03),v:V3(i*.4,0,-i*.6),w:V3(.01*i,-.09*i,.11*i),m:3000,im:1/3000,ii:1/4000,pts:[V3(0,0,i)],cl:0,hull:k[0]==='f',u:{uK0:{value:new THREE.Vector4()},uK1:{value:new THREE.Vector4()},uC2:{value:new THREE.Vector4()}},lv:V3(),a:V3(),gp:0,fl:0,tear:0,fuel0:1,leak:0};}
const old=load(BASE + '/game/wreck.js'),neo=load(DOT + '/game/wreck.js');
function setup(o){
 const {Wr}=o; Wr.B=['f1','finU','tL1','w1','e1'].map(body);
 for(let i=0;i<4;i++){
  o.joint(Wr.B[i],Wr.B[i+1],[0,0,i+.5],i===3?80:12000,i===3?50:6000,{span:i===0?1:0});
  const j=Wr.J[i];j.la=V3();j.aa=V3();j.ph=null;j.wr=1;j.st=0;j.hold=0;
 }
}
const vector=v=>v?.toArray();
function snapshot(o){
 return {t:o.Wr.t,broken:o.Wr.broken,body:o.Wr.B.map(b=>[b.k,vector(b.v),vector(b.w),vector(b.p),vector(b.q),vector(b.a),vector(b.lv),b.gp,b.tear,b.cr,b.fl,b.fr,b.fd,b.hit,b.wet,b.leak,vector(b.lp),vector(b.u.uK0.value),vector(b.u.uK1.value),vector(b.u.uC2.value)]),
 joint:o.Wr.J.map(j=>[j.on,j.d,j.sf,j.sm,j.dvl,j.dwl,j.st,j.ph,vector(j.q0),vector(j.la),vector(j.aa),vector(j.x),vector(j.e)]),events:o.events.slice()};
}
let bent=0,broken=0;setup(old);setup(neo);const stepCounts=[15,6,4];let substeps=0;
for(let frame=0;frame<180;frame++){
 const n=stepCounts[Math.min(2,Math.floor(frame/60))];
 if(frame===2||frame===80){for(const o of [old,neo]){o.Wr.B[1].p.x+=.3;o.Wr.B[3].p.x+=1.5;}}
 for(let i=0;i<n;i++){old.sub(1/60/n);neo.sub(1/60/n);assert.deepStrictEqual(snapshot(old),snapshot(neo));substeps++;}
 bent=Math.max(bent,old.Wr.J.filter(j=>j.q0.angleTo(Q())>1e-9).length);broken=old.Wr.broken;
}
assert.ok(bent>0&&broken>0);
let contactCases=0;
for(let i=0;i<128;i++){
 const a=body(i%4===0?'f1':i%4===1?'e1':'w1',0),b=body(a.k,0);
 for(const x of [a,b]){x.p.set(12,5,7);x.v.set(i%17-8,-(i%33),-(i%28));x.w.set(.01,.03,.02);x.hull=i%3===0;x.wing=i%3===1;x.relic=i%7===0;x.gear=i%8===0?1:undefined;x.m=3000;x.im=1/x.m;x.F=8;}
 const hit={n:i%3===0?V3(0,0,1):V3(0,1,0),pen:0.6,wet:i%5===0};
 for(const [o,x] of [[old,a],[neo,b]]){o.Wr.B=[x];o.Wr.J=[];o.events.length=0;o.setHit(hit);o.contact(x,V3(.2,-.3,1),1/900);}
 assert.deepStrictEqual(snapshot(old),snapshot(neo));contactCases++;
}
console.log(JSON.stringify({frames:180,fixedSubsteps:stepCounts,substeps,bentJoints:bent,brokenJoints:broken,contactCases,pass:true}));
