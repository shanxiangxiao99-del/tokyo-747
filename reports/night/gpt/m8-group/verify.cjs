const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const s=fs.readFileSync(process.argv[2]||'game/bldg.js','utf8')
assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0'+s).digest('hex'),'43ae5d3b9acce51cd4fb8922a80be77d2f1d5513')
function part(a,b){let i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j)}
const run=Function('r','cap','fine','y',`
const Bd={fine,L:[],hid:[],lamps(){}},GY=4,City={forget(){},mark(){}},Rf={drop(){}},near9=()=>[r],supN=()=>1,enter=()=>{},clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),t0={set(x,y,z){Object.assign(this,{x,y,z})}};
let issued=0,miss=0,draws=0;
const Math=Object.create(globalThis.Math);Math.random=()=>{draws++;return .34};
const MAXP=56000,ST=new Uint8Array(MAXP),crkQueued=new Uint8Array(MAXP);
`+part('const FR =','const roomLeft =')+`
if(Number.isFinite(cap)){
 ST.fill(1); fn=0; ra=rb2=RQ.length-3;
 for(let i=0;i<cap;i++){
   if(i%2===0){ST[i]=0;FR[fn++]=i}
   else{ST[i]=3;RQ[rb2]=i;rb2=(rb2+1)%RQ.length}
 }
}
const piece=()=>{const id=slot();if(id<0)miss++;else{ST[id]=1;issued++}return id};
`+part('const FH =','/* flat grids')+part('const mid =','const mCell =')+part('const hide =','/* ---------- taking')+part('Bd.smash =','const near9 =')+`
Bd.smash([0,0,0,0,0,0,0,r,0],{y});
return {issued,miss,draws,hidden:Bd.hid.map(h=>h[1]),rows:Bd.L.map(b=>[b.k,b.left,b.on?.k??-1]),raw:Bd.L.reduce((a,b)=>a+b.id.length,0)}
`)
function group(n,w,shift){
 const r={n,A:[],B:[],Y:[]}
 for(let i=0;i<n;i++){
 r.A.push(i===1?shift:0,0,w,w)
 r.B.push(12,i===1?.25:0,.5,1)
 r.Y.push(4+12*Math.max(0,i-1))
 }return r
}
// Only scratch snapshots are ever mutated. Capacity is a supplied count.
function attempt(src,cap,fine,y){
 const plan=run(structuredClone(src),Infinity,fine,y)
 assert.equal(plan.miss,0);if(plan.issued>cap)return {accepted:false,plan}
 const state=structuredClone(src),result=run(state,cap,fine,y)
 assert.deepEqual(result,plan)
 return {accepted:true,plan,result,state}
}
let cases=0,over=0,partial=0,empty=0,example
for(const fine of [false,true])for(const n of [3,5,10,13])for(const w of [12,25,44])for(const shift of [0,w*.4])for(const y of [6,40,101]){
 const src=group(n,w,shift),before=structuredClone(src),full=run(structuredClone(src),Infinity,fine,y)
 if(full.raw>full.issued)over++
 for(const cap of [0,1,full.issued-1,full.issued,full.issued+1]){
  const base=run(structuredClone(src),cap,fine,y),candidate=attempt(src,cap,fine,y)
  assert.deepEqual(src,before);assert.equal(candidate.accepted,base.miss===0)
  assert.equal(base.miss+base.issued,full.issued)
  if(candidate.accepted)assert.deepEqual(base,candidate.result)
  if(base.miss&&base.issued)partial++
  if(base.rows.some(([k,c],i)=>!c&&full.rows[i][1]>0))empty++
  if(!example&&cap===full.issued-1&&shift>0)example={cap,full,base,accepted:candidate.accepted}
  cases++
 }
}
console.log(JSON.stringify({node:process.version,groups:cases/5,cases,over,partial,empty,example},null,2))
