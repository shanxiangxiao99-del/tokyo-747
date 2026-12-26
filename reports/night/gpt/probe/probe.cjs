const assert=require('node:assert/strict'),fs=require('node:fs')
function build(path){
 const s=fs.readFileSync(path,'utf8')
 return Function('Bd','City','GY',s.slice(s.indexOf('const mine ='),s.indexOf('const span ='))+s.slice(s.indexOf('let pT ='),s.indexOf('const force ='))+';return (...args)=>{const k=probe(...args);return k===2?[k,pT.id,pC,pY]:[k]}')
}
const old=build('original'),fix=build('game/fall.js')
const F={N:4},g={L:[{F,a:1,b:3}]},B={F,id:1,nx:2,nz:2,y0:10,ys:[0,3,6,9,12]}
const rooms=[null,...[3,4,7,11,12].map(c=>({B,c})),{B:{...B,id:2,F:{N:4}},c:4},{B:{...B,id:3,F:null},c:4}]
let total=0,changed=0
for(const first of rooms)for(const second of rooms)for(const y of [-1,15,700])for(const look of [0,1])for(const mode of ['none','limit','px','ok','failed']){
 function run(factory){
  let calls=0,smashes=0
  const b=Array(8).fill(1),T={}
  const City={hit:()=>mode==='none'?null:{b},px:mode==='px'?b[7]:null}
  const Bd={where:()=>calls++?second:first,L:[],I:{LIM:mode==='limit'?0:1},smash:()=>{smashes++;return mode==='failed'?null:T}}
  return [factory(Bd,City,0)(g,0,y,0,look),calls,smashes,T.chk]
 }
 const own=w=>w?.B===B&&[4,7,11].includes(w.c)
 const retry=y>=0&&y<700&&look&&(!first||own(first))&&['ok','failed'].includes(mode)
 const w=retry?second:first
 const want=y<0?[1]:!w||own(w)?[0]:[2,w.B.id,w.c,13+3*Math.floor(w.c/4)]
 const a=run(old),b=run(fix)
 assert.deepEqual(b[0],want)
 assert.deepEqual(a.slice(1),b.slice(1))
 if(retry&&own(second)){assert.equal(a[0][0],2);changed++}
 else assert.deepEqual(a,b)
 total++
}
console.log({total,changed,unchanged:total-changed})
